import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthorizationService } from '@nestjs/authorization';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { AUTHORIZATION_SERVICE_MOCK } from '../mocks/authorization.service.mock.js';
import { MINPOKER_GAME_REPOSITORY_MOCK } from '../mocks/minpoker-game.repository.mock.js';
import { MINPOKER_MATCH_REPOSITORY_MOCK } from '../mocks/minpoker-match.repository.mock.js';
import { MINPOKER_PARTICIPATION_REPOSITORY_MOCK } from '../mocks/minpoker-participation.repository.mock.js';
import { MINPOKER_DECK_REPOSITORY_MOCK } from '../mocks/minpoker-deck.repository.mock.js';
import { MINPOKER_ROOM_SYSTEM_MOCK } from '../mocks/minpoker-room.system.mock.js';
import { MinPokerCreateGameDto } from '../models/dtos/minpoker-create-game.dto.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerPlayer } from '../models/domains/minpoker-player.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from '../repositories/minpoker-match.repository.js';
import { MinPokerParticipationRepository } from '../repositories/minpoker-participation.repository.js';
import { MinPokerDeckRepository } from '../repositories/minpoker-deck.repository.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';
import { MinPokerGameOperationLock } from '../systems/minpoker-game-operation-lock.js';
import { MinPokerGamePolicy } from '../policies/minpoker-game.policy.js';
import { MinPokerGameService } from './minpoker-game.service.js';

describe('MinPokerGameService', () => {
  let service: MinPokerGameService;
  let gameOperationLock: MinPokerGameOperationLock;

  beforeEach(async () => {
    AUTHORIZATION_SERVICE_MOCK.authorize.mockResolvedValue(undefined);
    MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinPokerGameService,
        { provide: MinPokerGameRepository, useValue: MINPOKER_GAME_REPOSITORY_MOCK },
        { provide: AuthorizationService, useValue: AUTHORIZATION_SERVICE_MOCK },
        { provide: MinPokerMatchRepository, useValue: MINPOKER_MATCH_REPOSITORY_MOCK },
        { provide: MinPokerParticipationRepository, useValue: MINPOKER_PARTICIPATION_REPOSITORY_MOCK },
        { provide: MinPokerDeckRepository, useValue: MINPOKER_DECK_REPOSITORY_MOCK },
        MinPokerGameOperationLock,
        { provide: MinPokerRoomSystem, useValue: MINPOKER_ROOM_SYSTEM_MOCK },
      ],
    }).compile();
    service = module.get<MinPokerGameService>(MinPokerGameService);
    gameOperationLock = module.get<MinPokerGameOperationLock>(MinPokerGameOperationLock);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createGame()', () => {
    it('should create and return a game dto', async () => {
      const createDto = new MinPokerCreateGameDto();
      createDto.name = '  Test Poker Table  ';
      const user = Object.assign(new MinFactoryUser(), { id: 'creator-1', role: UserRole.User });

      const savedEntity = new MinPokerGameEntity();
      savedEntity.id = 'poker-id';
      savedEntity.name = 'Test Poker Table';
      savedEntity.status = MinPokerGameStatus.Waiting;
      savedEntity.createdAt = new Date();
      savedEntity.bigBlind = 2;
      savedEntity.smallBlind = 1;
      savedEntity.tableSize = 6;
      savedEntity.creator = { id: 'creator-1' } as any;

      MINPOKER_GAME_REPOSITORY_MOCK.save.mockResolvedValue(savedEntity);

      const result = await service.createGame(createDto, user, 'test-request-id');

      expect(result).toBeDefined();
      expect(result.name).toBe('Test Poker Table');
      expect(result.id).toBe('poker-id');
      expect(result.status).toBe(MinPokerGameStatus.Waiting);
      expect(AUTHORIZATION_SERVICE_MOCK.authorize).not.toHaveBeenCalled();
      expect(MINPOKER_GAME_REPOSITORY_MOCK.save).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Test Poker Table',
          status: MinPokerGameStatus.Waiting,
          creator: expect.objectContaining({ id: 'creator-1' }),
        }),
        'test-request-id',
      );
    });
  });

  describe('getPublicGames()', () => {
    it('returns only waiting games and includes live counts', async () => {
      const waiting = Object.assign(new MinPokerGameEntity(), {
        id: 'waiting-id',
        name: 'Waiting Table',
        createdAt: new Date(),
        creator: { id: 'creator-1' },
        status: MinPokerGameStatus.Waiting,
      });
      const active = Object.assign(new MinPokerGameEntity(), {
        id: 'active-id',
        name: 'Active Table',
        createdAt: new Date(),
        creator: { id: 'creator-1' },
        status: MinPokerGameStatus.Active,
      });
      const liveWaiting = new MinPokerGame({
        id: 'waiting-id',
        observers: new Map([['observer-1', new MinPokerPlayer({ id: 'observer-1' })]]),
        players: [null, null, null, null, null, null],
      });
      MINPOKER_GAME_REPOSITORY_MOCK.findAllPublic.mockResolvedValue([waiting, active]);
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockImplementation((id: string) =>
        id === 'waiting-id' ? liveWaiting : null,
      );

      const result = await service.getPublicGames('test-request-id');

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({ id: 'waiting-id', observerCount: 1, status: MinPokerGameStatus.Waiting });
    });
  });

  describe('getOwnGames()', () => {
    it('returns only games owned by the requested user', async () => {
      const entities = [
        Object.assign(new MinPokerGameEntity(), {
          id: '1',
          name: 'Table 1',
          createdAt: new Date(),
          creator: { id: 'creator-1' },
          status: MinPokerGameStatus.Waiting,
        }),
      ];
      MINPOKER_GAME_REPOSITORY_MOCK.findAllByCreator.mockResolvedValue(entities);

      const result = await service.getOwnGames('creator-1', 'test-request-id');

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Table 1');
      expect(MINPOKER_GAME_REPOSITORY_MOCK.findAllByCreator).toHaveBeenCalledWith('creator-1', 'test-request-id');
    });
  });

  describe('deleteGame()', () => {
    it('should delete a game by id when user is the creator', async () => {
      const user = Object.assign(new MinFactoryUser(), { id: 'creator-1', role: UserRole.User });
      const gameEntity = Object.assign(new MinPokerGameEntity(), {
        id: 'game-id',
        name: 'Test Table',
        status: MinPokerGameStatus.Waiting,
        creator: user,
      });

      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(gameEntity);
      MINPOKER_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);

      await service.deleteGame('game-id', user, 'test-request-id');

      expect(MINPOKER_GAME_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('game-id', 'test-request-id');
      expect(AUTHORIZATION_SERVICE_MOCK.authorize).toHaveBeenCalledWith(
        MinPokerGamePolicy,
        'delete',
        user,
        'creator-1',
      );
      expect(MINPOKER_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('game-id', 'test-request-id');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('game-id');
      expect(MINPOKER_DECK_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('game-id');
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removeRoom).toHaveBeenCalledWith('game-id');
    });

    it.each([MinPokerGameStatus.Active, MinPokerGameStatus.Paused])(
      'deletes a creator-owned %s game',
      async (status: MinPokerGameStatus) => {
        const user = Object.assign(new MinFactoryUser(), { id: 'creator-1', role: UserRole.User });
        const gameEntity = Object.assign(new MinPokerGameEntity(), {
          id: 'game-id',
          name: 'Test Table',
          status,
          creator: user,
        });
        MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(gameEntity);
        MINPOKER_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);
        MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(new MinPokerGame({ status }));

        await service.deleteGame('game-id', user, 'test-request-id');

        expect(MINPOKER_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('game-id', 'test-request-id');
        expect(MINPOKER_MATCH_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('game-id');
        expect(MINPOKER_DECK_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('game-id');
        expect(MINPOKER_ROOM_SYSTEM_MOCK.removeRoom).toHaveBeenCalledWith('game-id');
      },
    );

    it('waits for an in-progress game operation before deleting', async () => {
      const user = Object.assign(new MinFactoryUser(), { id: 'creator-1', role: UserRole.User });
      const gameEntity = Object.assign(new MinPokerGameEntity(), {
        id: 'game-id',
        name: 'Test Table',
        status: MinPokerGameStatus.Active,
        creator: user,
      });
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(gameEntity);
      MINPOKER_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);
      let releaseCurrentOperation: () => void = () => undefined;
      const currentOperationGate: Promise<void> = new Promise<void>((resolve) => {
        releaseCurrentOperation = resolve;
      });
      const currentOperationStarted: ReturnType<typeof vi.fn> = vi.fn();
      const currentOperation: Promise<void> = gameOperationLock.runExclusive('game-id', async () => {
        currentOperationStarted();
        await currentOperationGate;
      });
      await vi.waitFor(() => expect(currentOperationStarted).toHaveBeenCalledOnce());

      const deletion: Promise<void> = service.deleteGame('game-id', user, 'test-request-id');
      await Promise.resolve();
      expect(MINPOKER_GAME_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();

      releaseCurrentOperation();
      await Promise.all([currentOperation, deletion]);
      expect(MINPOKER_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('game-id', 'test-request-id');
    });

    it('should throw ForbiddenException when user is not the creator', async () => {
      const user = Object.assign(new MinFactoryUser(), { id: 'user-2', role: UserRole.User });
      const creatorEntity = { id: 'creator-1' };
      const gameEntity = Object.assign(new MinPokerGameEntity(), {
        id: 'game-id',
        name: 'Test Table',
        creator: creatorEntity,
      });

      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(gameEntity);
      AUTHORIZATION_SERVICE_MOCK.authorize.mockRejectedValue(new Error('Forbidden'));

      await expect(service.deleteGame('game-id', user, 'test-request-id')).rejects.toThrow('Forbidden');

      expect(MINPOKER_GAME_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('game-id', 'test-request-id');
      expect(AUTHORIZATION_SERVICE_MOCK.authorize).toHaveBeenCalledWith(
        MinPokerGamePolicy,
        'delete',
        user,
        'creator-1',
      );
      expect(MINPOKER_GAME_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
    });

    it('should deny an Admin from deleting another user’s game', async () => {
      const admin = Object.assign(new MinFactoryUser(), { id: 'admin-1', role: UserRole.Admin });
      const creatorEntity = { id: 'creator-1' };
      const gameEntity = Object.assign(new MinPokerGameEntity(), {
        id: 'game-id',
        name: 'Test Table',
        creator: creatorEntity,
      });

      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(gameEntity);
      AUTHORIZATION_SERVICE_MOCK.authorize.mockRejectedValue(new Error('Forbidden'));

      await expect(service.deleteGame('game-id', admin, 'test-request-id')).rejects.toThrow('Forbidden');

      expect(MINPOKER_GAME_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('game-id', 'test-request-id');
      expect(AUTHORIZATION_SERVICE_MOCK.authorize).toHaveBeenCalledWith(
        MinPokerGamePolicy,
        'delete',
        admin,
        'creator-1',
      );
      expect(MINPOKER_GAME_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
    });
  });
});
