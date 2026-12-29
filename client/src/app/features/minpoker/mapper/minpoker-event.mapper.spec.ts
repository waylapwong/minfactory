import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum';
import { MinPokerBettingStreet } from '../models/enums/minpoker-betting-street.enum';
import { MinPokerMatchUpdatedEvent } from '../models/events/minpoker-match-updated.event';
import { MinPokerEventMapper } from './minpoker-event.mapper';

describe('MinPokerEventMapper', () => {
  describe('toDomain()', () => {
    it('should map event fields to domain', () => {
      const event: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        bettingStreet: MinPokerBettingStreet.Flop,
        bannedParticipants: [],
        board: ['2c', '3d', '4h'],
        isOwner: false,
        matchId: 'match-1',
        name: 'Evening Table',
        observers: [
          { id: 'obs-1', name: 'Observer 1', connected: true },
          { id: 'obs-2', name: 'Observer 2', connected: false },
        ],
        ownParticipantId: 'obs-1',
        players: [],
        pot: 25,
        smallBlind: 10,
        status: MinPokerGameStatus.Waiting,
        tableSize: 6,
      };

      const domain = MinPokerEventMapper.toDomain(event);

      expect(domain.bigBlind).toBe(20);
      expect(domain.id).toBe('match-1');
      expect(domain.name).toBe('Evening Table');
      expect(domain.observerIds).toEqual(['obs-1', 'obs-2']);
      expect(domain.smallBlind).toBe(10);
      expect(domain.tableSize).toBe(6);
      expect(domain.bettingStreet).toBe(MinPokerBettingStreet.Flop);
      expect(domain.board).toEqual(['2c', '3d', '4h']);
      expect(domain.pot).toBe(25);
    });

    it('should create a players array of tableSize length filled with null', () => {
      const event: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        bannedParticipants: [],
        isOwner: false,
        matchId: 'match-1',
        name: 'Table',
        observers: [],
        ownParticipantId: null,
        players: [],
        smallBlind: 10,
        status: MinPokerGameStatus.Waiting,
        tableSize: 4,
      };

      const domain = MinPokerEventMapper.toDomain(event);

      expect(domain.players.length).toBe(4);
      expect(domain.players.every((p) => p === null)).toBe(true);
    });

    it('should place players at the correct seat index', () => {
      const event: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        bannedParticipants: [],
        isOwner: false,
        matchId: 'match-1',
        name: 'Table',
        observers: [],
        ownParticipantId: null,
        players: [
          { id: 'p1', name: 'Alice', seat: 0, stack: 200, connected: true },
          { id: 'p2', name: 'Bob', seat: 3, stack: 150, connected: false },
        ],
        smallBlind: 10,
        status: MinPokerGameStatus.Waiting,
        tableSize: 6,
      };

      const domain = MinPokerEventMapper.toDomain(event);

      expect(domain.players[0]).toEqual(expect.objectContaining({ id: 'p1', name: 'Alice', seat: 0, stack: 200 }));
      expect(domain.players[1]).toBeNull();
      expect(domain.players[2]).toBeNull();
      expect(domain.players[3]).toEqual(expect.objectContaining({ id: 'p2', name: 'Bob', seat: 3, stack: 150 }));
      expect(domain.players[4]).toBeNull();
      expect(domain.players[5]).toBeNull();
    });

    it('should create a copy of observerIds array', () => {
      const observers = [{ id: 'obs-1', name: 'Observer 1', connected: true }];
      const event: MinPokerMatchUpdatedEvent = {
        bigBlind: 0,
        bannedParticipants: [],
        isOwner: false,
        matchId: '',
        name: '',
        observers,
        ownParticipantId: null,
        players: [],
        smallBlind: 0,
        status: MinPokerGameStatus.Waiting,
        tableSize: 2,
      };

      const domain = MinPokerEventMapper.toDomain(event);
      observers.push({ id: 'obs-2', name: 'Observer 2', connected: false });

      expect(domain.observerIds).toEqual(['obs-1']);
    });

    it('maps runout state and revealed hands without sharing card arrays', () => {
      const cards: string[] = ['Ah', 'Ks'];
      const event: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        bettingStreet: MinPokerBettingStreet.Runout,
        bannedParticipants: [],
        handId: 'hand-1',
        isOwner: false,
        matchId: 'match-1',
        name: 'Table',
        observers: [],
        ownParticipantId: null,
        players: [],
        revealedHands: [{ participantId: 'player-1', name: 'Alice', cards }],
        runoutRemainingMs: 700,
        smallBlind: 10,
        status: MinPokerGameStatus.Active,
        tableSize: 2,
        turnId: 5,
      };

      const domain = MinPokerEventMapper.toDomain(event);
      cards.push('Qc');

      expect(domain.bettingStreet).toBe(MinPokerBettingStreet.Runout);
      expect(domain.handId).toBe('hand-1');
      expect(domain.turnId).toBe(5);
      expect(domain.runoutRemainingMs).toBe(700);
      expect(domain.revealedHands).toEqual([{ participantId: 'player-1', name: 'Alice', cards: ['Ah', 'Ks'] }]);
    });
  });
});
