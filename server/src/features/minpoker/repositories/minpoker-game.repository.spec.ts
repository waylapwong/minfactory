import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK } from '../mocks/minpoker-game.typeorm-repository.mock.js';
import { MinPokerConfirmedState } from '../models/domains/minpoker-confirmed-state.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerGameRepository } from './minpoker-game.repository.js';

describe('MinPokerGameRepository', () => {
  let repository: MinPokerGameRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinPokerGameRepository,
        {
          provide: getRepositoryToken(MinPokerGameEntity),
          useValue: MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK,
        },
      ],
    }).compile();

    repository = module.get<MinPokerGameRepository>(MinPokerGameRepository);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('save()', () => {
    it('should save entity and return it', async () => {
      const entity = new MinPokerGameEntity();
      entity.id = 'test-id';
      entity.name = 'Test Table';

      MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.save.mockResolvedValue(entity);

      const result = await repository.save(entity, 'test-request-id');

      expect(result).toBe(entity);
      expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.save).toHaveBeenCalledWith(entity);
    });

    describe('saveConfirmedState()', () => {
      it('atomically advances the checkpoint version when the expected version matches', async () => {
        MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update.mockResolvedValue({ affected: 1 });
        const state = new MinPokerConfirmedState({ completedHands: 5 });

        await expect(repository.saveConfirmedState('game-id', state, 2, 'request-id')).resolves.toBe(3);

        expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update).toHaveBeenCalledWith(
          { id: 'game-id', confirmedStateVersion: 2 },
          { confirmedState: state, confirmedStateVersion: 3 },
        );
      });

      describe('startTournament()', () => {
        it('atomically stores the initial state, blind values and active status', async () => {
          MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update.mockResolvedValue({ affected: 1 });
          const state = new MinPokerConfirmedState({ blindLevel: 1, completedHands: 0 });

          await expect(repository.startTournament('game-id', state, 0, 'request-id')).resolves.toBe(1);

          expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update).toHaveBeenCalledWith(
            { id: 'game-id', status: MinPokerGameStatus.Waiting, confirmedStateVersion: 0 },
            {
              bigBlind: 10,
              confirmedState: state,
              confirmedStateVersion: 1,
              smallBlind: 5,
              status: MinPokerGameStatus.Active,
            },
          );
        });

        it('rejects a stale start without partially updating the tournament', async () => {
          MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update.mockResolvedValue({ affected: 0 });

          await expect(
            repository.startTournament('game-id', new MinPokerConfirmedState(), 0, 'request-id'),
          ).rejects.toThrow('Tournament changed before it could be started');
        });
      });

      it('rejects a stale checkpoint instead of overwriting newer state', async () => {
        MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update.mockResolvedValue({ affected: 0 });

        await expect(
          repository.saveConfirmedState('game-id', new MinPokerConfirmedState(), 2, 'request-id'),
        ).rejects.toThrow('Confirmed tournament state changed before it could be saved');
      });
    });

    describe('updateStatus()', () => {
      it('updates status only if the expected persisted status still matches', async () => {
        MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update.mockResolvedValue({ affected: 1 });

        await repository.updateStatus(
          'game-id',
          MinPokerGameStatus.Active,
          MinPokerGameStatus.Waiting,
          'test-request-id',
        );

        expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update).toHaveBeenCalledWith(
          { id: 'game-id', status: MinPokerGameStatus.Waiting },
          { status: MinPokerGameStatus.Active },
        );
      });

      it('rejects a stale status transition', async () => {
        MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.update.mockResolvedValue({ affected: 0 });

        await expect(
          repository.updateStatus('game-id', MinPokerGameStatus.Active, MinPokerGameStatus.Waiting, 'test-request-id'),
        ).rejects.toThrow('Game status changed before the update could be saved');
      });
    });
  });

  describe('findAll()', () => {
    it('should return all entities ordered by createdAt DESC', async () => {
      const entities = [
        Object.assign(new MinPokerGameEntity(), { id: '1', name: 'Table 1' }),
        Object.assign(new MinPokerGameEntity(), { id: '2', name: 'Table 2' }),
      ];

      MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.find.mockResolvedValue(entities);

      const result = await repository.findAll('test-request-id');

      expect(result).toBe(entities);
      expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.find).toHaveBeenCalledWith({
        relations: ['creator'],
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('findOne()', () => {
    it('should return entity when found', async () => {
      const entity = new MinPokerGameEntity();
      entity.id = 'test-id';
      entity.name = 'Test Table';

      MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.findOne.mockResolvedValue(entity);

      const result = await repository.findOne('test-id', 'test-request-id');

      expect(result).toBe(entity);
      expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith({
        where: { id: 'test-id' },
        relations: ['creator'],
      });
    });

    it('should throw NotFoundException when entity not found', async () => {
      MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.findOne.mockResolvedValue(null);

      await expect(repository.findOne('non-existent-id', 'test-request-id')).rejects.toThrow(NotFoundException);
      await expect(repository.findOne('non-existent-id', 'test-request-id')).rejects.toThrow(
        'minPoker game with ID non-existent-id not found',
      );
    });
  });

  describe('findAllByCreator()', () => {
    it('should return all entities by creator ordered by createdAt DESC', async () => {
      const entities = [Object.assign(new MinPokerGameEntity(), { id: '1', name: 'My Table' })];

      MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.find.mockResolvedValue(entities);

      const result = await repository.findAllByCreator('creator-id', 'test-request-id');

      expect(result).toBe(entities);
      expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.find).toHaveBeenCalledWith({
        where: { creator: { id: 'creator-id' } },
        relations: ['creator'],
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('findAllPublic()', () => {
    it('should return all entities ordered by createdAt DESC', async () => {
      const entities = [Object.assign(new MinPokerGameEntity(), { id: '1', name: 'Public Table', isPublic: true })];

      MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.find.mockResolvedValue(entities);

      const result = await repository.findAllPublic('test-request-id');

      expect(result).toBe(entities);
      expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.find).toHaveBeenCalledWith({
        relations: ['creator'],
        order: { createdAt: 'DESC' },
      });
    });
  });

  describe('delete()', () => {
    it('should delete entity', async () => {
      MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.delete.mockResolvedValue({} as any);

      await repository.delete('test-id', 'test-request-id');

      expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.delete).toHaveBeenCalledWith({ id: 'test-id' });
    });

    it('should call delete even when entity does not exist', async () => {
      MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.delete.mockResolvedValue({} as any);

      await repository.delete('non-existent-id', 'test-request-id');

      expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.delete).toHaveBeenCalledWith({ id: 'non-existent-id' });
    });

    describe('deleteWaiting()', () => {
      it('deletes only when the persisted game remains waiting', async () => {
        MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.delete.mockResolvedValue({ affected: 1 });

        await repository.deleteWaiting('game-id', 'test-request-id');

        expect(MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.delete).toHaveBeenCalledWith({
          id: 'game-id',
          status: MinPokerGameStatus.Waiting,
        });
      });

      it('rejects when the persisted game is no longer waiting', async () => {
        MINPOKER_GAME_TYPEORM_REPOSITORY_MOCK.delete.mockResolvedValue({ affected: 0 });

        await expect(repository.deleteWaiting('game-id', 'test-request-id')).rejects.toThrow(ConflictException);
      });
    });
  });
});
