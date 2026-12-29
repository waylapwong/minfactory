import { ConflictException } from '@nestjs/common';
import { MinPokerParticipationTransactionMock } from '../mocks/minpoker-participation.transaction.mock.js';
import { MinPokerParticipationEntity } from '../models/entities/minpoker-participation.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerParticipationRepository } from './minpoker-participation.repository.js';

describe('MinPokerParticipationRepository', () => {
  let transaction: MinPokerParticipationTransactionMock;
  let repository: MinPokerParticipationRepository;

  beforeEach(() => {
    transaction = new MinPokerParticipationTransactionMock();
    repository = new MinPokerParticipationRepository(
      transaction.dataSource,
      transaction.participationTypeOrmRepository,
      transaction.banTypeOrmRepository,
    );
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('add()', () => {
    it.each([MinPokerGameStatus.Active, MinPokerGameStatus.Paused])(
      'allows observer participation while the tournament is %s',
      async (status: MinPokerGameStatus) => {
        transaction.game.status = status;

        const participation = await repository.add('game-1', 'account:player-1', 'Alice', 'alice');

        expect(participation).toEqual(
          expect.objectContaining({
            gameId: 'game-1',
            name: 'Alice',
            normalizedName: 'alice',
            principalKey: 'account:player-1',
            seat: null,
          }),
        );
        expect(transaction.participationRepository.save).toHaveBeenCalledOnce();
      },
    );
  });

  describe('seat()', () => {
    it('does not allow a participant to take a seat after the tournament starts', async () => {
      transaction.game.status = MinPokerGameStatus.Active;

      await expect(repository.seat('game-1', 'participant-1', 0)).rejects.toBeInstanceOf(ConflictException);
      expect(transaction.participationRepository.save).not.toHaveBeenCalled();
    });

    it('returns an existing participant without recreating it during a running tournament', async () => {
      transaction.game.status = MinPokerGameStatus.Paused;
      const existing = Object.assign(new MinPokerParticipationEntity(), {
        gameId: 'game-1',
        name: 'Alice',
        normalizedName: 'alice',
        participantId: 'participant-1',
        principalKey: 'account:player-1',
        seat: 1,
      });
      transaction.participationRepository.findOne.mockResolvedValue(existing);

      const participation = await repository.add('game-1', 'account:player-1', 'Alice', 'alice');

      expect(participation).toBe(existing);
      expect(transaction.participationRepository.create).not.toHaveBeenCalled();
    });

    describe('delete()', () => {
      it.each([MinPokerGameStatus.Active, MinPokerGameStatus.Paused])(
        'deletes a participant while the tournament is %s',
        async (status: MinPokerGameStatus) => {
          transaction.game.status = status;
          const participation = Object.assign(new MinPokerParticipationEntity(), {
            gameId: 'game-1',
            participantId: 'participant-1',
          });
          transaction.participationRepository.findOne.mockResolvedValue(participation);

          await expect(repository.delete('game-1', 'participant-1')).resolves.toBe(participation);

          expect(transaction.participationRepository.remove).toHaveBeenCalledWith(participation);
        },
      );
    });

    describe('ban()', () => {
      it.each([MinPokerGameStatus.Active, MinPokerGameStatus.Paused])(
        'bans a participant while the tournament is %s',
        async (status: MinPokerGameStatus) => {
          transaction.game.status = status;
          const participation = Object.assign(new MinPokerParticipationEntity(), {
            gameId: 'game-1',
            name: 'Alice',
            participantId: 'participant-1',
            principalKey: 'account:player-1',
          });
          transaction.participationRepository.findOne.mockResolvedValue(participation);

          const ban = await repository.ban('game-1', 'participant-1');

          expect(ban).toEqual(expect.objectContaining({ gameId: 'game-1', participantId: 'participant-1' }));
          expect(transaction.participationRepository.remove).toHaveBeenCalledWith(participation);
        },
      );
    });
  });
});
