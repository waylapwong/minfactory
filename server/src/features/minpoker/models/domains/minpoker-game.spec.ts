import { GameRuleException } from '../../../../shared/exceptions/game-rule.exception.js';
import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';
import { MinPokerConfirmedState } from './minpoker-confirmed-state.js';
import { MinPokerDeck } from './minpoker-deck.js';
import { MinPokerGame } from './minpoker-game.js';
import { MinPokerPlayer } from './minpoker-player.js';

const createSeatedGame = (seats: number[]): MinPokerGame => {
  const game = new MinPokerGame();
  seats.forEach((seat: number, index: number) => {
    game.seatPlayer(new MinPokerPlayer({ id: `player-${index + 1}`, name: `Player ${index + 1}` }), seat);
  });
  return game;
};

describe('MinPokerGame', () => {
  afterEach(() => vi.clearAllMocks());

  describe('constructor', () => {
    it('should have default values', () => {
      const domain = new MinPokerGame();

      expect(domain.bigBlind).toBe(10);
      expect(domain.smallBlind).toBe(5);
      expect(domain.tableSize).toBe(6);
      expect(domain.players).toBeInstanceOf(Array);
      expect(domain.observers).toBeInstanceOf(Map);
    });

    it('should assign partial values via constructor', () => {
      const domain = new MinPokerGame({ id: 'id-1', name: 'Table A' });

      expect(domain.id).toBe('id-1');
      expect(domain.name).toBe('Table A');
    });
  });

  describe('addObserver()', () => {
    it('should add observer only once', () => {
      const domain = new MinPokerGame();

      domain.addObserver('observer-1', 'Observer');
      domain.addObserver('observer-1', 'Observer');

      expect(domain.observers.size).toBe(1);
      expect(domain.isObserver('observer-1')).toBe(true);
    });

    it('should not add observer when they are already a seated player', () => {
      const domain = new MinPokerGame();
      domain.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);

      domain.addObserver('player-1', 'Alice');

      expect(domain.observers.size).toBe(0);
    });

    it('should reject case-insensitive duplicate participant names', () => {
      const domain = new MinPokerGame();
      domain.addObserver('observer-1', 'Alice');

      expect(() => domain.addObserver('observer-2', 'aLiCe')).toThrow('Participant name is already in use');
    });

    it('should reject changing a participant name after joining', () => {
      const domain = new MinPokerGame();
      domain.addObserver('observer-1', 'Alice');

      expect(() => domain.addObserver('observer-1', 'Bob')).toThrow('A participant cannot change their name');
    });
  });

  describe('seatPlayer()', () => {
    it('should seat observer on free seat and remove from observers', () => {
      const domain = new MinPokerGame();
      const player = new MinPokerPlayer({ id: 'player-1', name: 'Alice' });

      domain.addObserver('player-1', 'Alice');
      domain.seatPlayer(player, 2);

      expect(domain.players[2]).toEqual(expect.objectContaining({ id: 'player-1', seat: 2 }));
      expect(domain.isObserver('player-1')).toBe(false);
    });

    it('should throw GameRuleException when seat index is invalid', () => {
      const domain = new MinPokerGame();
      const player = new MinPokerPlayer({ id: 'player-1', name: 'Alice' });

      expect(() => domain.seatPlayer(player, -1)).toThrow(GameRuleException);
      expect(() => domain.seatPlayer(player, domain.tableSize)).toThrow(GameRuleException);
    });

    it('should throw GameRuleException when seat is occupied by another player', () => {
      const domain = new MinPokerGame();
      domain.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);

      expect(() => domain.seatPlayer(new MinPokerPlayer({ id: 'player-2', name: 'Bob' }), 0)).toThrow(
        GameRuleException,
      );
    });

    it('should reject a seated player attempting to change seats', () => {
      const domain = new MinPokerGame();
      const player = new MinPokerPlayer({ id: 'player-1', name: 'Alice' });
      domain.seatPlayer(player, 0);

      expect(() => domain.seatPlayer(player, 2)).toThrow('A seated player cannot change seats');

      expect(domain.players[0]).toEqual(expect.objectContaining({ id: 'player-1', seat: 0 }));
      expect(domain.players[2]).toBeNull();
    });
  });

  describe('removePlayer()', () => {
    it('should remove player from seat by player id', () => {
      const domain = new MinPokerGame();

      domain.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);
      domain.removePlayer('player-1');

      expect(domain.players[0]).toBeNull();
    });

    it('should remove observer when player id is not a seated player', () => {
      const domain = new MinPokerGame();
      domain.addObserver('observer-1', 'Observer');

      domain.removePlayer('observer-1');

      expect(domain.isObserver('observer-1')).toBe(false);
    });
  });

  describe('hasParticipants()', () => {
    it('should return false when no players and no observers', () => {
      const domain = new MinPokerGame();

      expect(domain.hasParticipants()).toBe(false);
    });

    it('should return true when only observers are present', () => {
      const domain = new MinPokerGame();
      domain.addObserver('observer-1', 'Observer');

      expect(domain.hasParticipants()).toBe(true);
    });

    it('should return true when only seated players are present', () => {
      const domain = new MinPokerGame();
      domain.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);

      expect(domain.hasParticipants()).toBe(true);
    });
  });

  describe('canStartRound()', () => {
    it('should return false when no players are seated', () => {
      const domain = new MinPokerGame();

      expect(domain.canStartRound()).toBe(false);
    });

    it('should return false when only one player is seated', () => {
      const domain = new MinPokerGame();
      domain.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);

      expect(domain.canStartRound()).toBe(false);
    });

    it('should return true when two or more players are seated', () => {
      const domain = new MinPokerGame();
      domain.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);
      domain.seatPlayer(new MinPokerPlayer({ id: 'player-2', name: 'Bob' }), 1);

      expect(domain.canStartRound()).toBe(true);
    });
  });

  describe('start()', () => {
    it('should resolve a tied dealer draw and deal an initial hand with blinds', () => {
      const domain = createSeatedGame([0, 2, 5]);
      const dealerDrawDeck = new MinPokerDeck(['Ah', 'As', 'Kc', 'Qs', 'Qh', 'Js', 'Tc']);
      const handDeck = new MinPokerDeck(['2c', '3c', '4c', '5c', '6c', '7c']);

      domain.start(dealerDrawDeck, handDeck);

      expect(domain.status).toBe(MinPokerGameStatus.Active);
      expect(domain.dealerSeat).toBe(0);
      expect(domain.dealerDraw).toHaveLength(7);
      expect(domain.dealerDraw.filter((draw) => draw.isDealer)).toEqual([
        expect.objectContaining({ participantId: 'player-1', seat: 0, card: 'Js', round: 3 }),
      ]);
      expect(domain.smallBlindSeat).toBe(2);
      expect(domain.bigBlindSeat).toBe(5);
      expect(domain.smallBlind).toBe(5);
      expect(domain.bigBlind).toBe(10);
      expect(domain.players.map((player) => player?.stack)).toEqual([1000, undefined, 995, undefined, undefined, 990]);
      expect(domain.players[2]?.bet).toBe(5);
      expect(domain.players[5]?.bet).toBe(10);
      expect(domain.players[0]?.hand).toHaveLength(2);
      expect(domain.players[2]?.hand).toHaveLength(2);
      expect(domain.players[5]?.hand).toHaveLength(2);
      const handCards: string[] = domain.players.flatMap((player) => player?.hand ?? []);
      expect(new Set(handCards).size).toBe(6);
      expect(handDeck.getCardCount()).toBe(0);
    });

    it('should use the dealer as small blind heads-up and the other player as big blind', () => {
      const domain = createSeatedGame([1, 4]);
      const dealerDrawDeck = new MinPokerDeck(['As', 'Kh']);
      const handDeck = new MinPokerDeck(['2c', '3c', '4c', '5c']);

      domain.start(dealerDrawDeck, handDeck);

      expect(domain.dealerSeat).toBe(1);
      expect(domain.smallBlindSeat).toBe(1);
      expect(domain.bigBlindSeat).toBe(4);
    });

    it('should post short stacks all-in up to their remaining chips', () => {
      const domain = new MinPokerGame({
        confirmedState: new MinPokerConfirmedState({ dealerSeat: 1 }),
        dealerSeat: 1,
        players: [
          null,
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', seat: 1, stack: 3 }),
          null,
          null,
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', seat: 4, stack: 7 }),
          null,
        ],
        status: MinPokerGameStatus.Paused,
      });

      domain.startRecoveredFirstHand(new MinPokerDeck(['2c', '3c', '4c', '5c']));

      expect(domain.players[1]).toEqual(expect.objectContaining({ allIn: true, bet: 3, stack: 0 }));
      expect(domain.players[4]).toEqual(expect.objectContaining({ allIn: true, bet: 7, stack: 0 }));
    });

    it('should reject a second start without mutating the existing hand', () => {
      const domain = createSeatedGame([0, 1]);
      domain.start(new MinPokerDeck(['As', 'Kh']), new MinPokerDeck(['2c', '3c', '4c', '5c']));
      const handId: string | null = domain.handId;
      const playerHand: string[] = [...(domain.players[0]?.hand ?? [])];

      expect(() => domain.start(new MinPokerDeck(['As']), new MinPokerDeck(['2c', '3c', '4c', '5c']))).toThrow(
        GameRuleException,
      );
      expect(domain.handId).toBe(handId);
      expect(domain.players[0]?.hand).toEqual(playerHand);
    });

    it('should freeze and resume active and level time', () => {
      const domain = createSeatedGame([0, 1]);
      domain.start(new MinPokerDeck(['As', 'Kh']), new MinPokerDeck(['2c', '3c', '4c', '5c']), 1000);

      expect(domain.getActiveTimeMs(3000)).toBe(2000);
      expect(domain.getBlindLevelRemainingMs(3000)).toBe(598000);

      domain.pause(3000);
      expect(domain.getActiveTimeMs(9000)).toBe(2000);
      expect(domain.getBlindLevelRemainingMs(9000)).toBe(598000);

      domain.resume(10000);
      expect(domain.getActiveTimeMs(11000)).toBe(3000);
      expect(domain.getBlindLevelRemainingMs(11000)).toBe(597000);
    });

    it('should deal a fresh first hand from the confirmed dealer after recovery', () => {
      const domain = new MinPokerGame({
        confirmedState: new MinPokerConfirmedState({
          activeTimeMs: 12000,
          blindLevel: 1,
          completedHands: 0,
          dealerSeat: 4,
        }),
        dealerSeat: 4,
        players: [
          null,
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', seat: 1, stack: 1000 }),
          null,
          null,
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', seat: 4, stack: 1000 }),
          null,
        ],
        status: MinPokerGameStatus.Paused,
      });

      domain.startRecoveredFirstHand(new MinPokerDeck(['2c', '3c', '4c', '5c']), 20000);

      expect(domain.status).toBe(MinPokerGameStatus.Active);
      expect(domain.dealerSeat).toBe(4);
      expect(domain.players[1]?.hand).toHaveLength(2);
      expect(domain.players[4]?.hand).toHaveLength(2);
      expect(domain.getActiveTimeMs(22000)).toBe(14000);
    });
  });

  describe('pause()', () => {
    it('should set status to Paused when game is Active', () => {
      const domain = new MinPokerGame({ status: MinPokerGameStatus.Active });

      domain.pause();

      expect(domain.status).toBe(MinPokerGameStatus.Paused);
    });

    it('should throw when game is Waiting', () => {
      const domain = new MinPokerGame();

      expect(() => domain.pause()).toThrow(GameRuleException);
    });

    it('should throw when game is already Paused', () => {
      const domain = new MinPokerGame({ status: MinPokerGameStatus.Paused });

      expect(() => domain.pause()).toThrow(GameRuleException);
    });
  });

  describe('resume()', () => {
    it('should set status to Active when game is Paused', () => {
      const domain = new MinPokerGame({ status: MinPokerGameStatus.Paused });

      domain.resume();

      expect(domain.status).toBe(MinPokerGameStatus.Active);
    });

    it('should throw when game is Waiting', () => {
      const domain = new MinPokerGame();

      expect(() => domain.resume()).toThrow(GameRuleException);
    });

    it('should throw when game is Active', () => {
      const domain = new MinPokerGame({ status: MinPokerGameStatus.Active });

      expect(() => domain.resume()).toThrow(GameRuleException);
    });
  });
});
