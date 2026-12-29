import { GameRuleException } from '../../../../shared/exceptions/game-rule.exception.js';
import { MinPokerBetAction } from '../enums/minpoker-bet-action.enum.js';
import { MinPokerBettingStreet } from '../enums/minpoker-betting-street.enum.js';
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

const createStartedGame = (playerCount: number): { deck: MinPokerDeck; game: MinPokerGame } => {
  const game = createSeatedGame(Array.from({ length: playerCount }, (_: unknown, seat: number) => seat));
  const dealerCards: string[] = ['As', 'Kd', 'Qh', 'Jc', 'Ts', '9d'];
  const deck: MinPokerDeck = new MinPokerDeck();
  game.start(new MinPokerDeck(dealerCards.slice(0, playerCount)), deck, 1000);
  return { deck, game };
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

    it('does not remove a seated player while a hand is active', () => {
      const { game } = createStartedGame(2);
      const potBeforeExit: number = game.getPot();

      expect(() => game.removePlayer('player-1')).toThrow('active hand flow');

      expect(game.players[0]?.id).toBe('player-1');
      expect(game.getPot()).toBe(potBeforeExit);
    });
  });

  describe('requestPlayerExit()', () => {
    it('folds a non-all-in player and keeps their committed chips in the pot', () => {
      const { deck, game } = createStartedGame(2);
      const leavingPlayer: MinPokerPlayer = game.players[game.currentTurnSeat!]!;
      const remainingPlayer: MinPokerPlayer = game.players.find(
        (player): player is MinPokerPlayer => player !== null && player.id !== leavingPlayer.id,
      )!;
      const leavingStack: number = leavingPlayer.stack;
      const remainingStack: number = remainingPlayer.stack;
      const committedChips: number = game.getPot();

      const handCompleted: boolean = game.requestPlayerExit(leavingPlayer.id, deck, 'voluntary');

      expect(handCompleted).toBe(true);
      expect(leavingPlayer.folded).toBe(true);
      expect(leavingPlayer.exitReason).toBe('voluntary_pending');
      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Complete);
      expect(remainingPlayer.stack).toBe(remainingStack + committedChips);
      expect(leavingPlayer.stack).toBe(leavingStack);
      expect(game.players[leavingPlayer.seat]).toBeNull();
      expect(game.departedPlayers).toContain(leavingPlayer);
    });

    it('preserves an all-in player’s eligibility until the hand completes', () => {
      const { deck, game } = createStartedGame(2);
      const player: MinPokerPlayer = game.players[game.currentTurnSeat!]!;
      player.allIn = true;
      player.stack = 0;

      const handCompleted: boolean = game.requestPlayerExit(player.id, deck, 'voluntary');

      expect(handCompleted).toBe(false);
      expect(player.folded).toBe(false);
      expect(player.exitReason).toBe('voluntary_pending');
      expect(game.bettingStreet).not.toBe(MinPokerBettingStreet.Complete);
      expect(game.players[player.seat]).toBeNull();
      expect(game.departedPlayers).toContain(player);
    });

    it('awards the pot to a departed all-in player who remains eligible', () => {
      const { deck, game } = createStartedGame(2);
      const allInPlayer: MinPokerPlayer = game.players[0]!;
      const remainingPlayer: MinPokerPlayer = game.players[1]!;
      allInPlayer.allIn = true;
      allInPlayer.bet = 100;
      allInPlayer.handContribution = 100;
      allInPlayer.stack = 0;
      remainingPlayer.bet = 100;
      remainingPlayer.handContribution = 100;
      remainingPlayer.stack = 900;
      game.currentBet = 100;
      game.currentTurnSeat = remainingPlayer.seat;

      game.requestPlayerExit(allInPlayer.id, deck, 'voluntary');
      game.act(remainingPlayer.id, game.handId!, game.turnId, MinPokerBetAction.Fold, 0, deck);

      expect(game.handWinnerId).toBe(allInPlayer.id);
      expect(allInPlayer.stack).toBe(200);
      expect(game.getPot()).toBe(0);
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

      expect(domain.players[1]).toEqual(
        expect.objectContaining({ allIn: true, bet: 0, handContribution: 3, stack: 0 }),
      );
      expect(domain.players[4]).toEqual(
        expect.objectContaining({ allIn: true, bet: 0, handContribution: 7, stack: 0 }),
      );
      expect(domain.bettingStreet).toBe(MinPokerBettingStreet.Runout);
      expect(domain.currentTurnSeat).toBeNull();
      expect(domain.revealedHands).toHaveLength(2);
    });

    it('preserves the remaining runout delay while the tournament is paused', () => {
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

      domain.startRecoveredFirstHand(new MinPokerDeck(['2c', '3c', '4c', '5c']), 1000);
      domain.pause(1400);

      expect(domain.runoutRemainingMs).toBe(600);
      domain.resume(10000);
      expect(domain.getRunoutRemainingMs(10100)).toBe(500);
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

  describe('act()', () => {
    it('advances preflop calls and checks to the flop using the same round rules', () => {
      const { deck, game } = createStartedGame(3);

      expect(game.currentTurnSeat).toBe(0);
      expect(game.getActionOptions('player-1').legalActions).toContain(MinPokerBetAction.Raise);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-3', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Flop);
      expect(game.board).toEqual(['8s', '9s', 'Ts']);
      expect(deck.getCardCount()).toBe(43);
      expect(game.currentTurnSeat).toBe(1);
      expect(game.currentBet).toBe(0);
      expect(game.getPot()).toBe(30);
      expect(game.players.slice(0, 3).map((player) => player?.bet)).toEqual([0, 0, 0]);
      expect(game.players.slice(0, 3).map((player) => player?.handContribution)).toEqual([10, 10, 10]);
      expect(game.getActionOptions('player-2').legalActions).toContain(MinPokerBetAction.Bet);
    });

    it('advances the flop to the turn with the next card and preserves hand contributions', () => {
      const { deck, game } = createStartedGame(3);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-3', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      const flop: string[] = [...game.board];
      const nextDeckCard: string | undefined = deck.clone().deal(1)[0];
      const handId: string = game.handId!;

      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-3', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Turn);
      expect(game.board).toHaveLength(4);
      expect(game.board.slice(0, 3)).toEqual(flop);
      expect(game.board[3]).toBe(nextDeckCard);
      expect(new Set(game.board).size).toBe(4);
      expect(deck.getCardCount()).toBe(42);
      expect(game.handId).toBe(handId);
      expect(game.getPot()).toBe(30);
      expect(game.players.slice(0, 3).map((player) => player?.handContribution)).toEqual([10, 10, 10]);
      expect(game.players.slice(0, 3).map((player) => player?.bet)).toEqual([0, 0, 0]);
      expect(game.currentBet).toBe(0);
      expect(game.currentTurnSeat).toBe(1);
      expect(game.getActionOptions('player-2').legalActions).toContain(MinPokerBetAction.Check);
    });

    it('deals the river after the turn round and settles the hand after the river round', () => {
      const game = createSeatedGame([0, 1]);
      const deck: MinPokerDeck = new MinPokerDeck();
      game.start(new MinPokerDeck(['As', 'Kd']), deck, 1000);
      const handId: string = game.handId!;

      game.act('player-1', handId, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-2', handId, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-2', handId, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-1', handId, game.turnId, MinPokerBetAction.Check, 0, deck);

      const turnBoard: string[] = [...game.board];
      const riverCard: string | undefined = deck.clone().deal(1)[0];
      game.act('player-2', handId, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-1', handId, game.turnId, MinPokerBetAction.Check, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.River);
      expect(game.board).toEqual([...turnBoard, riverCard]);
      expect(new Set(game.board).size).toBe(5);
      expect(deck.getCardCount()).toBe(43);
      expect(game.currentTurnSeat).toBe(1);
      expect(game.getPot()).toBe(20);
      expect(game.players.slice(0, 2).map((player) => player?.handContribution)).toEqual([10, 10]);
      expect(game.players.slice(0, 2).map((player) => player?.bet)).toEqual([0, 0]);

      game.act('player-2', handId, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-1', handId, game.turnId, MinPokerBetAction.Check, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Complete);
      expect(game.board).toHaveLength(5);
      expect(game.revealedHands).toHaveLength(2);
      expect(game.currentTurnSeat).toBeNull();
      expect(game.getPot()).toBe(0);
      expect(game.players.slice(0, 2).reduce((total, player) => total + (player?.stack ?? 0), 0)).toBe(2000);
      expect(game.getActionOptions('player-1').legalActions).toEqual([]);
    });

    it('settles a river fold without revealing additional cards or opponent hands', () => {
      const { deck, game } = createStartedGame(2);
      const board: string[] = ['2c', '3d', '4h', '5s', '6c'];
      game.bettingStreet = MinPokerBettingStreet.River;
      game.board = [...board];
      const remainingCards: number = deck.getCardCount();

      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Fold, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Complete);
      expect(game.handWinnerId).toBe('player-2');
      expect(game.board).toEqual(board);
      expect(game.revealedHands).toEqual([]);
      expect(deck.getCardCount()).toBe(remainingCards);
    });

    it('gives the heads-up big blind its option after the dealer calls preflop', () => {
      const game = createSeatedGame([1, 4]);
      const deck: MinPokerDeck = new MinPokerDeck();
      game.start(new MinPokerDeck(['As', 'Kd']), deck, 1000);

      expect(game.currentTurnSeat).toBe(1);
      expect(game.getActionOptions('player-1').legalActions).toContain(MinPokerBetAction.Call);

      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);

      expect(game.currentTurnSeat).toBe(4);
      expect(game.getActionOptions('player-2').legalActions).toContain(MinPokerBetAction.Check);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Flop);
      expect(game.board).toHaveLength(3);
      expect(game.currentTurnSeat).toBe(4);
    });

    it('starts heads-up postflop betting with the non-dealer on the turn', () => {
      const game = createSeatedGame([1, 4]);
      const deck: MinPokerDeck = new MinPokerDeck();
      game.start(new MinPokerDeck(['As', 'Kd']), deck, 1000);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Turn);
      expect(game.board).toHaveLength(4);
      expect(game.currentTurnSeat).toBe(4);
      expect(game.getActionOptions('player-2').legalActions).toContain(MinPokerBetAction.Check);
      expect(game.getActionOptions('player-1').legalActions).toEqual([]);
    });

    it('reveals eligible hands in timed all-in board stages before settling the hand', () => {
      const { deck, game } = createStartedGame(3);
      game.players[0]!.stack = 10;
      game.players[1]!.stack = 5;

      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-3', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Runout);
      expect(game.board).toHaveLength(0);
      expect(game.revealedHands).toHaveLength(3);
      expect(() => game.advanceRunout(deck, 1000)).toThrow('not ready');

      game.advanceRunout(deck, game.runoutStartedAtMs! + 1000);
      expect(game.board).toHaveLength(3);
      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Runout);

      game.advanceRunout(deck, game.runoutStartedAtMs! + 1000);
      expect(game.board).toHaveLength(4);
      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Runout);

      game.advanceRunout(deck, game.runoutStartedAtMs! + 1000);
      expect(game.board).toHaveLength(5);
      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Complete);
      expect(game.revealedHands).toHaveLength(3);
      expect(game.revealedHands.every((hand) => hand.cards.length === 2)).toBe(true);
    });

    it('rejects stale turns and checks while a call is open without moving chips', () => {
      const { deck, game } = createStartedGame(3);
      const player = game.players[0]!;

      expect(() => game.act('player-1', game.handId!, game.turnId + 1, MinPokerBetAction.Call, 0, deck)).toThrow(
        'stale hand or turn',
      );
      expect(() => game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck)).toThrow(
        'cannot check',
      );
      expect(player.stack).toBe(1000);
      expect(player.bet).toBe(0);
    });

    it('does not expose raise options when every opponent is all-in', () => {
      const { game } = createStartedGame(2);
      game.players[1]!.allIn = true;

      expect(game.getActionOptions('player-1').legalActions).toEqual([MinPokerBetAction.Fold, MinPokerBetAction.Call]);

      game.bettingStreet = MinPokerBettingStreet.Flop;
      game.currentBet = 0;
      game.players[0]!.bet = 0;
      game.players[1]!.bet = 0;

      expect(game.getActionOptions('player-1').legalActions).toEqual([MinPokerBetAction.Fold, MinPokerBetAction.Check]);
    });

    it('does not reopen raising after a single short all-in raise', () => {
      const { deck, game } = createStartedGame(3);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Raise, 100, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.players[2]!.stack = 140;
      game.act('player-3', game.handId!, game.turnId, MinPokerBetAction.Raise, 150, deck);

      expect(game.currentTurnSeat).toBe(0);
      expect(game.getActionOptions('player-1').legalActions).not.toContain(MinPokerBetAction.Raise);
    });

    it('allows a below-big-blind opening bet only when it is the player stack', () => {
      const { deck, game } = createStartedGame(3);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-3', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.players[1]!.stack = 5;

      expect(() => game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Bet, 4, deck)).toThrow(
        'at least one big blind',
      );
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Bet, 5, deck);

      expect(game.players[1]?.allIn).toBe(true);
      expect(game.players[1]?.bet).toBe(5);
    });

    it('allows a player who checked to raise a short opening all-in bet', () => {
      const { deck, game } = createStartedGame(3);
      game.bettingStreet = MinPokerBettingStreet.Flop;
      game.currentBet = 0;
      game.currentTurnSeat = 0;
      game.lastFullRaise = 10;
      for (const player of game.players) {
        if (player) {
          player.acted = false;
          player.allIn = false;
          player.bet = 0;
          player.folded = false;
          player.handContribution = 0;
          player.hasChecked = false;
          player.lastActedBet = 0;
        }
      }
      game.players[1]!.stack = 5;

      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Bet, 5, deck);
      game.act('player-3', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);

      expect(game.getActionOptions('player-1').legalActions).toContain(MinPokerBetAction.Raise);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Raise, 15, deck);
      expect(game.currentBet).toBe(15);
    });

    it('reopens raising after cumulative short all-ins reach a full raise', () => {
      const { deck, game } = createStartedGame(4);
      game.act('player-4', game.handId!, game.turnId, MinPokerBetAction.Raise, 100, deck);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.players[1]!.stack = 145;
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Raise, 150, deck);
      game.players[2]!.stack = 190;
      game.act('player-3', game.handId!, game.turnId, MinPokerBetAction.Raise, 200, deck);

      expect(game.currentTurnSeat).toBe(3);
      expect(game.getActionOptions('player-4').legalActions).toContain(MinPokerBetAction.Raise);
    });

    it('awards the pot to the last player who has not folded', () => {
      const { deck, game } = createStartedGame(3);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Fold, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Fold, 0, deck);

      expect(game.handWinnerId).toBe('player-3');
      expect(game.players[2]?.stack).toBe(1005);
      expect(game.getPot()).toBe(0);
      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Complete);
      expect(game.board).toHaveLength(0);
      expect(game.revealedHands).toHaveLength(0);
    });

    it('splits a tied showdown pot without creating or losing chips', () => {
      const { deck, game } = createStartedGame(2);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Call, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-2', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);
      game.act('player-1', game.handId!, game.turnId, MinPokerBetAction.Check, 0, deck);

      expect(game.bettingStreet).toBe(MinPokerBettingStreet.Complete);
      expect(game.getPot()).toBe(0);
      expect(game.players[0]?.stack).toBe(1000);
      expect(game.players[1]?.stack).toBe(1000);
    });

    it('settles main and side pots only among players eligible for each contribution level', () => {
      const game = createSeatedGame([0, 1, 2]);
      game.status = MinPokerGameStatus.Active;
      game.handId = 'hand-1';
      game.bettingStreet = MinPokerBettingStreet.River;
      game.dealerSeat = 2;
      game.currentTurnSeat = 0;
      game.turnId = 1;
      game.board = ['2c', '3d', '4h', '8s', '9c'];
      game.players[0]!.hand = ['As', 'Ah'];
      game.players[0]!.handContribution = 100;
      game.players[0]!.stack = 900;
      game.players[1]!.hand = ['Ks', 'Kh'];
      game.players[1]!.handContribution = 200;
      game.players[1]!.stack = 800;
      game.players[2]!.hand = ['Qs', 'Qh'];
      game.players[2]!.handContribution = 300;
      game.players[2]!.stack = 700;
      const deck = new MinPokerDeck();

      game.act('player-1', 'hand-1', 1, MinPokerBetAction.Check, 0, deck);
      game.act('player-2', 'hand-1', 2, MinPokerBetAction.Check, 0, deck);
      game.act('player-3', 'hand-1', 3, MinPokerBetAction.Check, 0, deck);

      expect(game.players[0]?.stack).toBe(1200);
      expect(game.players[1]?.stack).toBe(1000);
      expect(game.players[2]?.stack).toBe(800);
      expect(game.getPot()).toBe(0);
      expect(game.players.reduce((sum, player) => sum + (player?.stack ?? 0), 0)).toBe(3000);
    });
  });
});
