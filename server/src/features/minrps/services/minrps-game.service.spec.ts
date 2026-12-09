import { Test, TestingModule } from '@nestjs/testing';
import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsPlayer } from '../models/domains/minrps-player.js';
import { MinRpsCreateGameDto } from '../models/dtos/minrps-create-game.dto.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository.js';
import { MINRPS_GAME_REPOSITORY_MOCK } from '../mocks/minrps-game.repository.mock.js';
import { MinRpsMatchRepository } from '../repositories/minrps-match.repository.js';
import { MINRPS_MATCH_REPOSITORY_MOCK } from '../mocks/minrps-match.repository.mock.js';
import { MinRpsGameService } from './minrps-game.service.js';
import { MinRpsGameNotFoundException } from '../errors/exceptions/minrps-game-not-found.exceptions.js';
import { MinRpsGameSaveFailedException } from '../errors/exceptions/minrps-game-save-failed.exceptions.js';
import { MinRpsNameConflictException } from '../errors/exceptions/minrps-name-conflict.exceptions.js';
import { MinRpsGameNotEmptyException } from '../errors/exceptions/minrps-game-not-empty.exception.js';
import { QueryFailedError } from 'typeorm';
import { MinRpsGameOperationLock } from '../systems/minrps-game-operation-lock.js';

describe('MinRpsGameService', () => {
  let service: MinRpsGameService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinRpsGameService,
        MinRpsGameOperationLock,
        {
          provide: MinRpsGameRepository,
          useValue: MINRPS_GAME_REPOSITORY_MOCK,
        },
        {
          provide: MinRpsMatchRepository,
          useValue: MINRPS_MATCH_REPOSITORY_MOCK,
        },
      ],
    }).compile();

    service = module.get<MinRpsGameService>(MinRpsGameService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createGame', () => {
    it('should create and return a game', async () => {
      const createDto = new MinRpsCreateGameDto();
      createDto.name = 'Test Game';

      const savedEntity = new MinRpsGameEntity();
      savedEntity.id = 'test-id';
      savedEntity.name = 'Test Game';
      savedEntity.createdAt = new Date();

      MINRPS_GAME_REPOSITORY_MOCK.save.mockResolvedValue(savedEntity);

      const result = await service.createGame(createDto, 'test-request-id');

      expect(result).toBeDefined();
      expect(result.name).toBe('Test Game');
      expect(result.id).toBe('test-id');
      expect(MINRPS_GAME_REPOSITORY_MOCK.save).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Test Game' }),
        'test-request-id',
      );
    });

    it('should throw when save fails', async () => {
      const createDto = new MinRpsCreateGameDto();
      createDto.name = 'Test Game';

      MINRPS_GAME_REPOSITORY_MOCK.save.mockRejectedValue(new Error('db error'));

      await expect(service.createGame(createDto, 'test-request-id')).rejects.toThrow(MinRpsGameSaveFailedException);
      expect(MINRPS_GAME_REPOSITORY_MOCK.save).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Test Game' }),
        'test-request-id',
      );
    });

    it('should translate a duplicate minRPS name constraint into a name conflict', async () => {
      const createDto = new MinRpsCreateGameDto();
      createDto.name = 'Test Game';

      const duplicateError = new QueryFailedError('INSERT INTO minrps_games', [], {
        code: 'ER_DUP_ENTRY',
        errno: 1062,
        sqlMessage: "Duplicate entry 'Test Game' for key 'uq_minrps_games_name'",
      });
      MINRPS_GAME_REPOSITORY_MOCK.save.mockRejectedValue(duplicateError);

      await expect(service.createGame(createDto, 'test-request-id')).rejects.toBeInstanceOf(
        MinRpsNameConflictException,
      );
    });

    it('should not translate a duplicate primary key into a name conflict', async () => {
      const createDto = new MinRpsCreateGameDto();
      createDto.name = 'Test Game';

      const duplicateError = new QueryFailedError('INSERT INTO minrps_games', [], {
        code: 'ER_DUP_ENTRY',
        errno: 1062,
        sqlMessage: "Duplicate entry 'test-id' for key 'PRIMARY'",
      });
      MINRPS_GAME_REPOSITORY_MOCK.save.mockRejectedValue(duplicateError);

      await expect(service.createGame(createDto, 'test-request-id')).rejects.toThrow(MinRpsGameSaveFailedException);
    });
  });

  describe('deleteGame', () => {
    it('should delete a game by id', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(new MinRpsGameEntity());
      MINRPS_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(true);
      MINRPS_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);

      await service.deleteGame('test-id', 'test-request-id');

      expect(MINRPS_GAME_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('test-id', 'test-request-id');
      expect(MINRPS_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('test-id', 'test-request-id');
      expect(MINRPS_MATCH_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('test-id');
    });

    it('should throw when game does not exist', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(null);
      MINRPS_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(false);

      await expect(service.deleteGame('missing-id', 'test-request-id')).rejects.toThrow(MinRpsGameNotFoundException);
      expect(MINRPS_GAME_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
    });

    it('should report not found when the game disappears before the database delete completes', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(new MinRpsGameEntity());
      MINRPS_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(false);
      MINRPS_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);

      await expect(service.deleteGame('test-id', 'test-request-id')).rejects.toThrow(MinRpsGameNotFoundException);
      expect(MINRPS_MATCH_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
    });

    it('should reject deletion when a player or observer is still present', async () => {
      const match = new MinRpsGame();
      match.addObserver('observer-1');
      MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(new MinRpsGameEntity());
      MINRPS_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const error: unknown = await service.deleteGame('test-id', 'test-request-id').catch((reason: unknown) => reason);

      expect(error).toBeInstanceOf(MinRpsGameNotEmptyException);
      if (error instanceof MinRpsGameNotEmptyException) {
        expect(error.getStatus()).toBe(409);
        expect(error.getResponse()).toMatchObject({
          errorCode: 'MINRPS.GAME.NOT_EMPTY',
          requestId: 'test-request-id',
          statusCode: 409,
        });
      }
      expect(MINRPS_GAME_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
      expect(MINRPS_MATCH_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
    });
  });

  describe('getAllGames', () => {
    it('should return all games', async () => {
      const entities = [
        Object.assign(new MinRpsGameEntity(), {
          id: '1',
          name: 'Game 1',
          createdAt: new Date(),
        }),
        Object.assign(new MinRpsGameEntity(), {
          id: '2',
          name: 'Game 2',
          createdAt: new Date(),
        }),
      ];

      MINRPS_GAME_REPOSITORY_MOCK.findAll.mockResolvedValue(entities);
      MINRPS_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);

      const result = await service.getAllGames('test-request-id');

      expect(result).toHaveLength(2);
      expect(result[0].name).toBe('Game 1');
      expect(result[1].name).toBe('Game 2');
      expect(MINRPS_GAME_REPOSITORY_MOCK.findAll).toHaveBeenCalled();
    });

    it('should map observer and player counts from match repository state', async () => {
      const entity = Object.assign(new MinRpsGameEntity(), {
        id: '1',
        name: 'Game 1',
        createdAt: new Date(),
      });

      const match = new MinRpsGame();
      match.id = '1';
      match.addObserver('observer-1');
      match.addObserver('observer-2');
      match.player1 = Object.assign(new MinRpsPlayer(), { id: 'player-1' });
      match.player2 = new MinRpsPlayer();

      MINRPS_GAME_REPOSITORY_MOCK.findAll.mockResolvedValue([entity]);
      MINRPS_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const result = await service.getAllGames('test-request-id');

      expect(result).toHaveLength(1);
      expect(result[0].observerCount).toBe(2);
      expect(result[0].playerCount).toBe(1);
      expect(MINRPS_MATCH_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('1');
    });

    it('should return empty array when no games exist', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.findAll.mockResolvedValue([]);

      const result = await service.getAllGames('test-request-id');

      expect(result).toEqual([]);
    });
  });

  describe('getGame', () => {
    it('should return a game by id', async () => {
      const entity = new MinRpsGameEntity();
      entity.id = 'test-id';
      entity.name = 'Test Game';
      entity.createdAt = new Date();

      MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(entity);
      MINRPS_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);

      const result = await service.getGame('test-id', 'test-request-id');

      expect(result).toBeDefined();
      expect(result.id).toBe('test-id');
      expect(result.name).toBe('Test Game');
      expect(MINRPS_GAME_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('test-id', 'test-request-id');
    });

    it('should throw when game does not exist', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(null);

      await expect(service.getGame('test-id', 'test-request-id')).rejects.toThrow(MinRpsGameNotFoundException);
    });

    it('should map observer and player counts from match repository in getGame', async () => {
      const entity = new MinRpsGameEntity();
      entity.id = 'test-id';
      entity.name = 'Test Game';
      entity.createdAt = new Date();

      const match = new MinRpsGame();
      match.id = 'test-id';
      match.addObserver('observer-1');
      match.player1 = Object.assign(new MinRpsPlayer(), { id: 'player-1' });
      match.player2 = Object.assign(new MinRpsPlayer(), { id: 'player-2' });

      MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(entity);
      MINRPS_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const result = await service.getGame('test-id', 'test-request-id');

      expect(result.observerCount).toBe(1);
      expect(result.playerCount).toBe(2);
      expect(MINRPS_MATCH_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('test-id');
    });
  });
});
