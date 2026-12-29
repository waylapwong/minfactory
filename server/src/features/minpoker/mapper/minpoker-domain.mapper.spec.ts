import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerConfirmedState } from '../models/domains/minpoker-confirmed-state.js';
import { MinPokerPlayer } from '../models/domains/minpoker-player.js';
import { MinPokerGameDto } from '../models/dtos/minpoker-game.dto.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerHandDealtEvent } from '../models/events/minpoker-hand-dealt.event.js';
import { MinPokerUpdatedEvent } from '../models/events/minpoker-updated.event.js';
import { MinPokerDomainMapper } from './minpoker-domain.mapper.js';

describe('MinPokerDomainMapper', () => {
  describe('toDto()', () => {
    it('should map domain to DTO', () => {
      const domain = new MinPokerGame();
      domain.id = 'test-id';
      domain.name = 'Test Table';
      domain.createdAt = new Date('2025-01-01');
      domain.creatorId = 'creator-id';
      domain.status = MinPokerGameStatus.Paused;
      domain.bigBlind = 20;
      domain.smallBlind = 10;
      domain.tableSize = 9;
      domain.players = [new MinPokerPlayer({ id: 'p1', name: 'A' }), null, new MinPokerPlayer({ id: 'p2', name: 'B' })];
      domain.observers = new Map<string, MinPokerPlayer>([
        ['o1', new MinPokerPlayer({ id: 'o1' })],
        ['o2', new MinPokerPlayer({ id: 'o2' })],
      ]);

      const dto: MinPokerGameDto = MinPokerDomainMapper.toDto(domain);

      expect(dto.id).toBe('test-id');
      expect(dto.name).toBe('Test Table');
      expect(dto.createdAt).toEqual(new Date('2025-01-01'));
      expect(dto.bigBlind).toBe(20);
      expect(dto.smallBlind).toBe(10);
      expect(dto.tableSize).toBe(9);
      expect(dto.playerCount).toBe(2);
      expect(dto.observerCount).toBe(2);
      expect(dto.status).toBe(MinPokerGameStatus.Paused);
    });

    it('should use zero observers when observer map is missing', () => {
      const domain: MinPokerGame = new MinPokerGame();
      domain.observers = undefined as unknown as Map<string, MinPokerPlayer>;

      const dto: MinPokerGameDto = MinPokerDomainMapper.toDto(domain);

      expect(dto.observerCount).toBe(0);
    });
  });

  describe('toEntity()', () => {
    it('should map domain to entity', () => {
      const domain = new MinPokerGame();
      domain.id = 'test-id';
      domain.name = 'Test Table';
      domain.createdAt = new Date('2025-01-01');
      domain.status = MinPokerGameStatus.Waiting;
      domain.tableSize = 6;
      domain.bigBlind = 50;
      domain.smallBlind = 25;
      domain.creatorId = 'creator-id';
      domain.confirmedStateVersion = 3;
      domain.confirmedState = new MinPokerConfirmedState({ completedHands: 5 });

      const entity: MinPokerGameEntity = MinPokerDomainMapper.toEntity(domain);

      expect(entity.id).toBe('test-id');
      expect(entity.name).toBe('Test Table');
      expect(entity.createdAt).toEqual(new Date('2025-01-01'));
      expect(entity.bigBlind).toBe(50);
      expect(entity.smallBlind).toBe(25);
      expect(entity.tableSize).toBe(6);
      expect(entity.status).toBe(MinPokerGameStatus.Waiting);
      expect(entity.creator.id).toBe('creator-id');
      expect(entity.confirmedState).toEqual(domain.confirmedState);
      expect(entity.confirmedStateVersion).toBe(3);
    });

    it('should map generated entity fields and leave creator unset when creator id is missing', () => {
      const domain: MinPokerGame = new MinPokerGame({
        createdAt: new Date(0),
        creatorId: '',
        id: '',
        name: 'New Table',
      });

      const entity: MinPokerGameEntity = MinPokerDomainMapper.toEntity(domain);

      expect(entity.id).toBe('');
      expect(entity.createdAt).toEqual(new Date(0));
      expect(entity.creator).toBeUndefined();
      expect(entity.name).toBe('New Table');
    });
  });

  describe('toHandDealtEvent()', () => {
    it('should map dealt hand to event copy', () => {
      const hand: string[] = ['AS', 'KH'];

      const event: MinPokerHandDealtEvent = MinPokerDomainMapper.toHandDealtEvent(hand);

      expect(event.hand).toEqual(['AS', 'KH']);
      expect(event.hand).not.toBe(hand);
    });
  });

  describe('toUpdatedEvent()', () => {
    it('should map domain to updated event', () => {
      const domain: MinPokerGame = new MinPokerGame({
        bigBlind: 20,
        id: 'match-id',
        name: 'Updated Table',
        observers: new Map<string, MinPokerPlayer>([
          ['o1', new MinPokerPlayer({ id: 'o1', name: 'Observer 1', principalKey: 'account:o1' })],
          ['o2', new MinPokerPlayer({ id: 'o2', name: 'Observer 2', principalKey: 'account:o2' })],
        ]),
        players: [
          new MinPokerPlayer({ id: 'p1', name: 'A', principalKey: 'account:p1', seat: 0, stack: 180 }),
          null,
          new MinPokerPlayer({ id: 'p2', name: 'B', seat: 2, stack: 220 }),
        ],
        smallBlind: 10,
        tableSize: 3,
      });

      const event: MinPokerUpdatedEvent = MinPokerDomainMapper.toUpdatedEvent(
        domain,
        new Set(['account:o2', 'account:p1']),
      );

      expect(event).toEqual({
        activeTimeMs: 0,
        bettingStreet: 'complete',
        bigBlind: 20,
        bannedParticipants: [],
        bigBlindSeat: null,
        blindLevel: 1,
        blindLevelRemainingMs: 600000,
        board: [],
        callAmount: 0,
        currentBet: 0,
        currentTurnSeat: null,
        dealerDraw: [],
        dealerSeat: null,
        hand: [],
        handId: null,
        handWinnerId: null,
        revealedHands: [],
        isOwner: false,
        legalActions: [],
        lastFullRaise: 10,
        matchId: 'match-id',
        maxBet: 0,
        minBet: 0,
        minRaiseTo: 10,
        name: 'Updated Table',
        ownParticipantId: null,
        observers: [
          { id: 'o1', name: 'Observer 1', connected: false },
          { id: 'o2', name: 'Observer 2', connected: true },
        ],
        players: [
          {
            id: 'p1',
            name: 'A',
            seat: 0,
            stack: 180,
            connected: true,
            bet: 0,
            allIn: false,
            folded: false,
            handContribution: 0,
          },
          {
            id: 'p2',
            name: 'B',
            seat: 2,
            stack: 220,
            connected: false,
            bet: 0,
            allIn: false,
            folded: false,
            handContribution: 0,
          },
        ],
        pot: 0,
        smallBlind: 10,
        smallBlindSeat: null,
        status: 'waiting',
        tableSize: 3,
        turnId: 0,
        runoutRemainingMs: 0,
        serverTimeMs: expect.any(Number),
      });
    });
  });
});
