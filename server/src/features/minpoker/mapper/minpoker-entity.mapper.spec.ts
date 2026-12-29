import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerConfirmedState } from '../models/domains/minpoker-confirmed-state.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinFactoryUserEntity } from '../../minfactory/models/entities/minfactory-user.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerEntityMapper } from './minpoker-entity.mapper.js';

describe('MinPokerEntityMapper', () => {
  describe('toDomain()', () => {
    it('should map entity to domain', () => {
      const entity = new MinPokerGameEntity();
      entity.id = 'e1';
      entity.name = 'Table 1';
      entity.createdAt = new Date('2025-02-02');
      entity.creator = new MinFactoryUserEntity();
      entity.creator.id = 'creator-id';
      entity.bigBlind = 20;
      entity.smallBlind = 10;
      entity.tableSize = 9;
      entity.status = MinPokerGameStatus.Paused;
      entity.confirmedStateVersion = 2;
      entity.confirmedState = new MinPokerConfirmedState({
        activeTimeMs: 120000,
        blindLevel: 3,
        completedHands: 4,
        dealerSeat: 2,
        players: [{ participantId: 'player-1', seat: 2, stack: 1200, placement: null, exitReason: null }],
        removedChips: 100,
      });

      const domain: MinPokerGame = MinPokerEntityMapper.toDomain(entity);

      expect(domain.id).toBe('e1');
      expect(domain.name).toBe('Table 1');
      expect(domain.createdAt).toEqual(new Date('2025-02-02'));
      expect(domain.creatorId).toBe('creator-id');
      expect(domain.bigBlind).toBe(20);
      expect(domain.smallBlind).toBe(10);
      expect(domain.tableSize).toBe(9);
      expect(domain.status).toBe(MinPokerGameStatus.Paused);
      expect(domain.confirmedState).toEqual(entity.confirmedState);
      expect(domain.confirmedState).toBeInstanceOf(MinPokerConfirmedState);
      expect(domain.confirmedStateVersion).toBe(2);
    });
  });
});
