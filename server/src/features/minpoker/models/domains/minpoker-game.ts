import { GameRuleException } from '../../../../shared/exceptions/game-rule.exception.js';
import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';
import { MinPokerConfirmedState } from './minpoker-confirmed-state.js';
import { MinPokerDeck } from './minpoker-deck.js';
import { MinPokerPlayer } from './minpoker-player.js';
import { MinPokerBetAction } from '../enums/minpoker-bet-action.enum.js';
import { MinPokerBettingStreet } from '../enums/minpoker-betting-street.enum.js';

export class MinPokerGame {
  public activeSinceMs: number | null = null;
  public activeTimeMs: number = 0;
  public blindLevel: number = 1;
  public blindLevelRemainingMs: number = 600000;
  public blindLevelStartedAtMs: number | null = null;
  public bigBlind: number = 10;
  public bigBlindSeat: number | null = null;
  public board: string[] = [];
  public confirmedState: MinPokerConfirmedState | null = null;
  public confirmedStateVersion: number = 0;
  public currentBet: number = 0;
  public currentTurnSeat: number | null = null;
  public createdAt: Date = new Date();
  public creatorId: string = '';
  public dealerDraw: Array<{
    participantId: string;
    seat: number;
    card: string;
    round: number;
    isDealer: boolean;
  }> = [];
  public departedPlayers: MinPokerPlayer[] = [];
  public dealerSeat: number | null = null;
  public handId: string | null = null;
  public handNumber: number = 0;
  public handWinnerId: string | null = null;
  public revealedHands: Array<{ participantId: string; name: string; cards: string[] }> = [];
  public id: string = crypto.randomUUID();
  public name: string = '';
  public observers: Map<string, MinPokerPlayer> = new Map<string, MinPokerPlayer>();
  public players: Array<MinPokerPlayer | null> = Array.from({ length: 6 }, () => null);
  public smallBlind: number = 5;
  public smallBlindSeat: number | null = null;
  public status: MinPokerGameStatus = MinPokerGameStatus.Waiting;
  public tableSize: number = 6;
  public bettingStreet: MinPokerBettingStreet = MinPokerBettingStreet.Complete;
  public lastFullRaise: number = 10;
  public runoutRemainingMs: number = 0;
  public runoutStartedAtMs: number | null = null;
  public turnId: number = 0;

  constructor(init?: Partial<MinPokerGame>) {
    if (init) {
      Object.assign(this, init);
    }
  }

  public addObserver(observerId: string, name: string, principalKey: string = observerId): void {
    const seatedPlayer: MinPokerPlayer | null =
      this.players.find((player: MinPokerPlayer | null) => player?.id === observerId) ?? null;
    if (seatedPlayer) {
      if (seatedPlayer.name !== name) {
        throw new GameRuleException('A participant cannot change their name');
      }
      return;
    }

    const currentObserver: MinPokerPlayer | undefined = this.observers.get(observerId);
    if (currentObserver) {
      if (currentObserver.name !== name) {
        throw new GameRuleException('A participant cannot change their name');
      }
      return;
    }

    const normalizedName: string = name.toLowerCase();
    const hasDuplicateName: boolean = [
      ...this.players.filter((player): player is MinPokerPlayer => player !== null),
      ...this.observers.values(),
    ].some((participant: MinPokerPlayer) => participant.name.toLowerCase() === normalizedName);
    if (hasDuplicateName) {
      throw new GameRuleException('Participant name is already in use');
    }

    this.observers.set(observerId, new MinPokerPlayer({ id: observerId, name, principalKey }));
  }

  public anonymizeParticipant(playerId: string): boolean {
    const seatedPlayer: MinPokerPlayer | null =
      this.players.find((player: MinPokerPlayer | null) => player?.id === playerId) ?? null;
    if (seatedPlayer) {
      const anonymizedId: string = crypto.randomUUID();
      seatedPlayer.id = anonymizedId;
      seatedPlayer.name = '';
      seatedPlayer.principalKey = '';
      for (const hand of this.revealedHands) {
        if (hand.participantId === playerId) {
          hand.participantId = anonymizedId;
          hand.name = '';
        }
      }
      return true;
    }

    const observer: MinPokerPlayer | undefined = this.observers.get(playerId);
    if (!observer) {
      return false;
    }

    this.observers.delete(playerId);
    observer.id = crypto.randomUUID();
    observer.name = '';
    observer.principalKey = '';
    this.observers.set(observer.id, observer);
    return true;
  }

  public canStartRound(): boolean {
    return this.getPlayerCount() >= 2;
  }

  public start(dealerDrawDeck: MinPokerDeck, handDeck: MinPokerDeck, nowMs: number = Date.now()): void {
    this.assertIsWaiting();
    this.assertCanStart();

    const seatedPlayers: MinPokerPlayer[] = this.players.filter((player): player is MinPokerPlayer => player !== null);
    const drawnPlayers: MinPokerPlayer[] = [...seatedPlayers];
    let round: number = 1;

    while (drawnPlayers.length > 1) {
      const drawnCards = drawnPlayers.map((player: MinPokerPlayer) => ({
        player,
        card: dealerDrawDeck.deal(1)[0],
      }));
      const highestRank: number = Math.max(...drawnCards.map(({ card }) => this.getCardRank(card)));
      const winners = drawnCards.filter(({ card }) => this.getCardRank(card) === highestRank);
      this.dealerDraw.push(
        ...drawnCards.map(({ player, card }) => ({
          participantId: player.id,
          seat: player.seat,
          card,
          round,
          isDealer: false,
        })),
      );
      drawnPlayers.splice(0, drawnPlayers.length, ...winners.map(({ player }) => player));
      round += 1;
    }

    const dealer: MinPokerPlayer = drawnPlayers[0];
    const dealerCard = [...this.dealerDraw]
      .reverse()
      .find((draw) => draw.participantId === dealer.id && draw.round === round - 1);
    if (!dealerCard) {
      throw new GameRuleException('Dealer draw did not produce a valid winner');
    }
    dealerCard.isDealer = true;

    this.dealerSeat = dealer.seat;
    for (const player of seatedPlayers) {
      player.stack = 1000;
    }

    this.dealFirstHand(handDeck, nowMs);
  }

  public startRecoveredFirstHand(handDeck: MinPokerDeck, nowMs: number = Date.now()): void {
    this.assertIsPaused();
    if (this.dealerSeat === null) {
      throw new GameRuleException('A recovered tournament is missing its confirmed dealer');
    }
    this.dealFirstHand(handDeck, nowMs);
  }

  public getActiveTimeMs(nowMs: number = Date.now()): number {
    if (this.activeSinceMs === null) {
      return this.activeTimeMs;
    }
    return this.activeTimeMs + Math.max(0, nowMs - this.activeSinceMs);
  }

  public getBlindLevelRemainingMs(nowMs: number = Date.now()): number {
    if (this.blindLevelStartedAtMs === null) {
      return this.blindLevelRemainingMs;
    }
    return Math.max(0, this.blindLevelRemainingMs - Math.max(0, nowMs - this.blindLevelStartedAtMs));
  }

  private dealFirstHand(handDeck: MinPokerDeck, nowMs: number): void {
    const seatedPlayers: MinPokerPlayer[] = this.players.filter((player): player is MinPokerPlayer => player !== null);
    if (this.dealerSeat === null || !this.players[this.dealerSeat]) {
      throw new GameRuleException('The first hand requires a seated dealer');
    }
    const dealerSeat: number = this.dealerSeat;
    const smallBlindSeat: number = seatedPlayers.length === 2 ? dealerSeat : this.getNextOccupiedSeat(dealerSeat);
    this.smallBlindSeat = smallBlindSeat;
    this.bigBlindSeat = this.getNextOccupiedSeat(smallBlindSeat);
    this.smallBlind = 5;
    this.bigBlind = 10;

    for (const player of seatedPlayers) {
      player.bet = 0;
      player.allIn = false;
      player.acted = false;
      player.hasChecked = false;
      player.folded = false;
      player.handContribution = 0;
      player.hasChecked = false;
      player.hand = [];
      player.lastActedBet = 0;
    }

    this.postBlind(this.smallBlindSeat, this.smallBlind);
    this.postBlind(this.bigBlindSeat, this.bigBlind);

    for (let cardIndex: number = 0; cardIndex < 2; cardIndex++) {
      for (const player of seatedPlayers) {
        player.hand.push(...handDeck.deal(1));
      }
    }

    this.board = [];
    this.handNumber = (this.confirmedState?.completedHands ?? 0) + 1;
    this.handId = crypto.randomUUID();
    this.handWinnerId = null;
    this.revealedHands = [];
    this.runoutRemainingMs = 0;
    this.runoutStartedAtMs = null;
    this.bettingStreet = MinPokerBettingStreet.Preflop;
    this.currentBet = Math.max(...seatedPlayers.map((player) => player.bet));
    this.lastFullRaise = this.bigBlind;
    this.currentTurnSeat = this.getNextActionableSeat(this.bigBlindSeat);
    this.turnId += 1;
    this.activeTimeMs = this.confirmedState?.activeTimeMs ?? 0;
    this.activeSinceMs = nowMs;
    this.blindLevel = this.confirmedState?.blindLevel ?? 1;
    this.blindLevelRemainingMs = 600000;
    this.blindLevelStartedAtMs = nowMs;
    this.status = MinPokerGameStatus.Active;
    if (this.getHandPlayers().filter((player) => !player.folded && !player.allIn).length === 0) {
      this.beginRunout(nowMs);
    }
  }

  public getPlayerCount(): number {
    return this.players.filter((player: MinPokerPlayer | null) => player !== null).length;
  }

  public getPot(): number {
    return this.getHandPlayers().reduce((pot: number, player: MinPokerPlayer) => pot + player.handContribution, 0);
  }

  public getCallAmount(playerId: string): number {
    const player: MinPokerPlayer = this.getPlayer(playerId);
    return Math.max(0, this.currentBet - player.bet);
  }

  public getRunoutRemainingMs(nowMs: number = Date.now()): number {
    if (this.runoutStartedAtMs === null) {
      return this.runoutRemainingMs;
    }
    return Math.max(0, this.runoutRemainingMs - Math.max(0, nowMs - this.runoutStartedAtMs));
  }

  public advanceRunout(deck: MinPokerDeck, nowMs: number = Date.now()): void {
    if (this.status !== MinPokerGameStatus.Active || this.bettingStreet !== MinPokerBettingStreet.Runout) {
      throw new GameRuleException('There is no active all-in runout');
    }
    if (this.getRunoutRemainingMs(nowMs) > 0) {
      throw new GameRuleException('The next runout stage is not ready');
    }

    this.runoutRemainingMs = 0;
    this.runoutStartedAtMs = null;
    if (this.board.length === 0) {
      this.board.push(...deck.deal(3));
    } else if (this.board.length === 3 || this.board.length === 4) {
      this.board.push(...deck.deal(1));
    } else {
      throw new GameRuleException('The all-in runout board is already complete');
    }
    this.turnId += 1;

    const boardLength: number = this.board.length;
    if (boardLength === 5) {
      this.resolveShowdown();
      return;
    }

    this.runoutRemainingMs = 1000;
    this.runoutStartedAtMs = nowMs;
  }

  public getActionOptions(playerId: string): {
    callAmount: number;
    legalActions: MinPokerBetAction[];
    maxBet: number;
    minBet: number;
    minRaiseTo: number;
  } {
    const player: MinPokerPlayer = this.getPlayer(playerId);
    const isCurrentTurn: boolean =
      this.status === MinPokerGameStatus.Active &&
      player.seat === this.currentTurnSeat &&
      this.bettingStreet !== MinPokerBettingStreet.Complete &&
      this.bettingStreet !== MinPokerBettingStreet.Showdown;
    const maxBet: number = player.bet + player.stack;
    const callAmount: number = Math.min(this.getCallAmount(playerId), player.stack);
    const legalActions: MinPokerBetAction[] = [];

    if (isCurrentTurn && !player.folded && !player.allIn) {
      legalActions.push(MinPokerBetAction.Fold);
      if (callAmount === 0) {
        legalActions.push(MinPokerBetAction.Check);
      } else {
        legalActions.push(MinPokerBetAction.Call);
      }

      if (this.currentBet === 0 && maxBet > 0 && this.hasOpponentAbleToAct(player)) {
        legalActions.push(MinPokerBetAction.Bet);
      } else if (
        this.currentBet > 0 &&
        maxBet > this.currentBet &&
        this.canRaise(player) &&
        this.hasOpponentAbleToAct(player)
      ) {
        legalActions.push(MinPokerBetAction.Raise);
      }
    }

    return {
      callAmount,
      legalActions,
      maxBet,
      minBet: Math.min(this.bigBlind, maxBet),
      minRaiseTo: this.currentBet + this.lastFullRaise,
    };
  }

  public act(
    playerId: string,
    handId: string,
    turnId: number,
    action: MinPokerBetAction,
    totalBet: number,
    deck: MinPokerDeck,
  ): void {
    if (
      this.status !== MinPokerGameStatus.Active ||
      this.bettingStreet === MinPokerBettingStreet.Complete ||
      this.bettingStreet === MinPokerBettingStreet.Runout
    ) {
      throw new GameRuleException('There is no active betting round');
    }
    if (handId !== this.handId || turnId !== this.turnId) {
      throw new GameRuleException('The poker action is for a stale hand or turn');
    }

    const player: MinPokerPlayer = this.getPlayer(playerId);
    if (player.seat !== this.currentTurnSeat || player.folded || player.allIn) {
      throw new GameRuleException('The participant is not entitled to act');
    }
    if (action !== MinPokerBetAction.Bet && action !== MinPokerBetAction.Raise && totalBet !== 0) {
      throw new GameRuleException('Only bet and raise actions can include a total bet amount');
    }

    const previousCurrentBet: number = this.currentBet;
    const maxBet: number = player.bet + player.stack;
    if (action === MinPokerBetAction.Fold) {
      player.hasChecked = false;
      player.folded = true;
      player.acted = true;
      player.lastActedBet = previousCurrentBet;
    } else if (action === MinPokerBetAction.Check) {
      if (this.getCallAmount(playerId) !== 0) {
        throw new GameRuleException('A player cannot check while facing a call');
      }
      player.hasChecked = true;
      player.acted = true;
      player.lastActedBet = previousCurrentBet;
    } else if (action === MinPokerBetAction.Call) {
      const callAmount: number = this.getCallAmount(playerId);
      if (callAmount === 0) {
        throw new GameRuleException('A player cannot call without an open bet');
      }
      const paidAmount: number = Math.min(callAmount, player.stack);
      this.commitChips(player, paidAmount);
      player.hasChecked = false;
      player.acted = true;
      player.lastActedBet = previousCurrentBet;
    } else {
      this.assertValidBetTarget(player, action, totalBet, maxBet);
      const raiseSize: number = totalBet - previousCurrentBet;
      this.commitChips(player, totalBet - player.bet);
      player.hasChecked = false;
      this.currentBet = totalBet;
      if (raiseSize >= this.lastFullRaise) {
        this.lastFullRaise = raiseSize;
      }
      player.acted = true;
      player.lastActedBet = this.currentBet;
    }

    this.turnId += 1;
    this.advanceBettingRound(deck);
  }

  private advanceBettingRound(deck: MinPokerDeck): void {
    const eligiblePlayers: MinPokerPlayer[] = this.getHandPlayers().filter((player) => !player.folded);
    if (eligiblePlayers.length === 1) {
      const winner: MinPokerPlayer = eligiblePlayers[0];
      winner.stack += this.getPot();
      this.resetHandContributions();
      this.handWinnerId = winner.id;
      this.bettingStreet = MinPokerBettingStreet.Complete;
      this.currentTurnSeat = null;
      return;
    }

    const playersAbleToAct: MinPokerPlayer[] = eligiblePlayers.filter((player) => !player.allIn);
    const bettingRoundComplete: boolean = playersAbleToAct.every(
      (player) => player.acted && player.bet === this.currentBet,
    );
    if (!bettingRoundComplete) {
      this.currentTurnSeat = this.getNextActionableSeat(this.currentTurnSeat);
      return;
    }

    if (this.bettingStreet === MinPokerBettingStreet.Runout) {
      return;
    }

    this.startNextStreet(deck);
  }

  private startNextStreet(deck: MinPokerDeck): void {
    if (this.bettingStreet === MinPokerBettingStreet.River) {
      this.resolveShowdown();
      return;
    }

    if (this.getHandPlayers().filter((player) => !player.folded && !player.allIn).length <= 1) {
      this.beginRunout();
      return;
    }

    if (this.bettingStreet === MinPokerBettingStreet.Preflop) {
      this.board.push(...deck.deal(3));
      this.bettingStreet = MinPokerBettingStreet.Flop;
    } else if (this.bettingStreet === MinPokerBettingStreet.Flop) {
      this.board.push(...deck.deal(1));
      this.bettingStreet = MinPokerBettingStreet.Turn;
    } else if (this.bettingStreet === MinPokerBettingStreet.Turn) {
      this.board.push(...deck.deal(1));
      this.bettingStreet = MinPokerBettingStreet.River;
    }

    this.currentBet = 0;
    this.lastFullRaise = this.bigBlind;
    for (const player of this.getHandPlayers()) {
      player.bet = 0;
      player.acted = false;
      player.hasChecked = false;
      player.lastActedBet = 0;
    }

    this.currentTurnSeat = this.getNextActionableSeat(this.dealerSeat);
  }

  private beginRunout(nowMs: number = Date.now()): void {
    this.bettingStreet = MinPokerBettingStreet.Runout;
    this.currentTurnSeat = null;
    this.currentBet = 0;
    for (const player of this.getHandPlayers()) {
      player.bet = 0;
      player.acted = false;
      player.hasChecked = false;
      player.lastActedBet = 0;
    }
    this.runoutRemainingMs = 1000;
    this.runoutStartedAtMs = nowMs;
    this.revealedHands = this.getHandPlayers()
      .filter((player) => !player.folded)
      .map((player) => ({ participantId: player.id, name: player.name, cards: [...player.hand] }));
  }

  private assertValidBetTarget(
    player: MinPokerPlayer,
    action: MinPokerBetAction,
    totalBet: number,
    maxBet: number,
  ): void {
    if (!Number.isInteger(totalBet) || totalBet <= 0 || totalBet > maxBet) {
      throw new GameRuleException('The bet must be a positive whole-chip amount within the player stack');
    }
    if (action === MinPokerBetAction.Bet) {
      if (this.currentBet !== 0) {
        throw new GameRuleException('A bet can only open an unraised betting round');
      }
      if (totalBet < this.bigBlind && totalBet !== maxBet) {
        throw new GameRuleException('An opening bet must be at least one big blind unless it is all-in');
      }
      return;
    }

    if (action !== MinPokerBetAction.Raise || totalBet <= this.currentBet) {
      throw new GameRuleException('A raise must increase the current bet');
    }
    if (!this.hasOpponentAbleToAct(player)) {
      throw new GameRuleException('A player cannot raise when no opponent can respond');
    }
    if (!this.canRaise(player)) {
      throw new GameRuleException('The player does not have the right to raise');
    }
    const raiseSize: number = totalBet - this.currentBet;
    if (raiseSize < this.lastFullRaise && totalBet !== maxBet) {
      throw new GameRuleException('A raise below the minimum is allowed only as an all-in');
    }
  }

  private canRaise(player: MinPokerPlayer): boolean {
    return player.hasChecked || !player.acted || this.currentBet - player.lastActedBet >= this.lastFullRaise;
  }

  private hasOpponentAbleToAct(player: MinPokerPlayer): boolean {
    return this.players.some(
      (otherPlayer) =>
        otherPlayer !== null && otherPlayer.id !== player.id && !otherPlayer.folded && !otherPlayer.allIn,
    );
  }

  private commitChips(player: MinPokerPlayer, amount: number): void {
    player.stack -= amount;
    player.bet += amount;
    player.handContribution += amount;
    player.allIn = player.stack === 0;
    this.currentBet = Math.max(this.currentBet, player.bet);
  }

  private resetHandContributions(): void {
    for (const player of this.getHandPlayers()) {
      player.bet = 0;
      player.handContribution = 0;
      player.allIn = false;
      player.acted = false;
      player.hasChecked = false;
      player.lastActedBet = 0;
    }
  }

  private resolveShowdown(): void {
    this.bettingStreet = MinPokerBettingStreet.Showdown;
    this.currentTurnSeat = null;
    const players: MinPokerPlayer[] = this.getHandPlayers();
    const contributionLevels: number[] = [...new Set(players.map((player) => player.handContribution))]
      .filter((amount) => amount > 0)
      .sort((left, right) => left - right);
    const scores: Map<string, number[]> = new Map(
      players
        .filter((player) => !player.folded)
        .map((player) => [player.id, this.getBestHandScore([...player.hand, ...this.board])]),
    );
    this.revealedHands = players
      .filter((player) => !player.folded)
      .map((player) => ({ participantId: player.id, name: player.name, cards: [...player.hand] }));
    let previousLevel: number = 0;
    const winnerIds: Set<string> = new Set<string>();

    for (const level of contributionLevels) {
      const contributors: MinPokerPlayer[] = players.filter((player) => player.handContribution >= level);
      const eligible: MinPokerPlayer[] = contributors.filter((player) => !player.folded);
      const potAmount: number = (level - previousLevel) * contributors.length;
      previousLevel = level;

      if (eligible.length === 0) {
        this.distributeChips(contributors, potAmount);
        continue;
      }

      let winners: MinPokerPlayer[] = [eligible[0]];
      for (const player of eligible.slice(1)) {
        const comparison: number = this.compareScores(scores.get(player.id)!, scores.get(winners[0].id)!);
        if (comparison > 0) {
          winners = [player];
        } else if (comparison === 0) {
          winners.push(player);
        }
      }
      this.distributeChips(winners, potAmount);
      for (const winner of winners) {
        winnerIds.add(winner.id);
      }
    }

    this.handWinnerId = winnerIds.size === 1 ? [...winnerIds][0] : null;
    for (const player of players) {
      player.bet = 0;
      player.handContribution = 0;
      player.allIn = false;
      player.acted = false;
      player.hasChecked = false;
      player.lastActedBet = 0;
    }
    this.bettingStreet = MinPokerBettingStreet.Complete;
  }

  private distributeChips(winners: MinPokerPlayer[], amount: number): void {
    if (winners.length === 0) {
      throw new GameRuleException('A pot cannot be settled without an eligible participant');
    }

    const sortedWinners: MinPokerPlayer[] = [...winners].sort(
      (left, right) =>
        ((left.seat - (this.dealerSeat ?? 0) + this.tableSize - 1) % this.tableSize) -
        ((right.seat - (this.dealerSeat ?? 0) + this.tableSize - 1) % this.tableSize),
    );
    const share: number = Math.floor(amount / sortedWinners.length);
    let remainder: number = amount % sortedWinners.length;
    for (const player of sortedWinners) {
      player.stack += share;
      if (remainder > 0) {
        player.stack += 1;
        remainder -= 1;
      }
    }
  }

  private getBestHandScore(cards: string[]): number[] {
    if (cards.length < 5) {
      throw new GameRuleException('A showdown requires five community and private cards');
    }

    let bestScore: number[] = [];
    const selected: string[] = [];
    const evaluateCombinations = (startIndex: number): void => {
      if (selected.length === 5) {
        const score: number[] = this.getFiveCardScore(selected);
        if (bestScore.length === 0 || this.compareScores(score, bestScore) > 0) {
          bestScore = score;
        }
        return;
      }

      for (let index: number = startIndex; index <= cards.length - (5 - selected.length); index++) {
        selected.push(cards[index]);
        evaluateCombinations(index + 1);
        selected.pop();
      }
    };
    evaluateCombinations(0);
    return bestScore;
  }

  private getFiveCardScore(cards: string[]): number[] {
    const ranks: number[] = cards.map((card) => this.getCardRank(card) + 2).sort((left, right) => right - left);
    const rankCounts: Map<number, number> = new Map<number, number>();
    for (const rank of ranks) {
      rankCounts.set(rank, (rankCounts.get(rank) ?? 0) + 1);
    }
    const groups: Array<[number, number]> = [...rankCounts.entries()].sort(
      ([leftRank, leftCount], [rightRank, rightCount]) => rightCount - leftCount || rightRank - leftRank,
    );
    const flush: boolean = cards.every((card) => card[1] === cards[0][1]);
    const uniqueRanks: number[] = [...new Set(ranks)];
    if (uniqueRanks.includes(14)) {
      uniqueRanks.push(1);
    }
    let straightHigh: number = 0;
    for (let index: number = 0; index <= uniqueRanks.length - 5; index++) {
      if (uniqueRanks[index] - uniqueRanks[index + 4] === 4) {
        straightHigh = uniqueRanks[index];
        break;
      }
    }

    if (flush && straightHigh > 0) {
      return [8, straightHigh];
    }
    if (groups[0][1] === 4) {
      return [7, groups[0][0], groups[1][0]];
    }
    if (groups[0][1] === 3 && groups[1][1] >= 2) {
      return [6, groups[0][0], groups[1][0]];
    }
    if (flush) {
      return [5, ...ranks];
    }
    if (straightHigh > 0) {
      return [4, straightHigh];
    }
    if (groups[0][1] === 3) {
      return [
        3,
        groups[0][0],
        ...groups
          .slice(1)
          .map(([rank]) => rank)
          .sort((left, right) => right - left),
      ];
    }
    if (groups[0][1] === 2 && groups[1][1] === 2) {
      const pairRanks: number[] = groups
        .slice(0, 2)
        .map(([rank]) => rank)
        .sort((left, right) => right - left);
      return [2, ...pairRanks, groups[2][0]];
    }
    if (groups[0][1] === 2) {
      return [
        1,
        groups[0][0],
        ...groups
          .slice(1)
          .map(([rank]) => rank)
          .sort((left, right) => right - left),
      ];
    }
    return [0, ...ranks];
  }

  private compareScores(left: number[], right: number[]): number {
    for (let index: number = 0; index < Math.max(left.length, right.length); index++) {
      const difference: number = (left[index] ?? 0) - (right[index] ?? 0);
      if (difference !== 0) {
        return difference;
      }
    }
    return 0;
  }

  private getHandPlayers(): MinPokerPlayer[] {
    return [...this.players.filter((player): player is MinPokerPlayer => player !== null), ...this.departedPlayers];
  }

  private getPlayer(playerId: string): MinPokerPlayer {
    const player: MinPokerPlayer | null = this.players.find((seatPlayer) => seatPlayer?.id === playerId) ?? null;
    if (!player) {
      throw new GameRuleException('The participant is not seated in this game');
    }
    return player;
  }

  private getNextActionableSeat(seat: number | null): number | null {
    if (seat === null) {
      return null;
    }
    for (let offset: number = 1; offset <= this.tableSize; offset++) {
      const nextSeat: number = (seat + offset) % this.tableSize;
      const player: MinPokerPlayer | null = this.players[nextSeat];
      if (player && !player.folded && !player.allIn) {
        return nextSeat;
      }
    }
    return null;
  }

  public hasParticipants(): boolean {
    return this.getPlayerCount() > 0 || this.observers.size > 0;
  }

  public isActive(): boolean {
    return this.status === MinPokerGameStatus.Active;
  }

  public isObserver(observerId: string): boolean {
    return this.observers.has(observerId);
  }

  public findParticipantByPrincipalKey(principalKey: string): MinPokerPlayer | null {
    const seatedPlayer: MinPokerPlayer | null =
      this.players.find((player: MinPokerPlayer | null) => player?.principalKey === principalKey) ?? null;
    if (seatedPlayer) {
      return seatedPlayer;
    }

    const departedPlayer: MinPokerPlayer | undefined = this.departedPlayers.find(
      (player: MinPokerPlayer) => player.principalKey === principalKey,
    );
    if (departedPlayer) {
      return departedPlayer;
    }

    return (
      [...this.observers.values()].find((observer: MinPokerPlayer) => observer.principalKey === principalKey) ?? null
    );
  }

  public isPlayer(playerId: string): boolean {
    return this.players.some((player: MinPokerPlayer | null) => player?.id === playerId);
  }

  public pause(nowMs: number = Date.now()): void {
    this.assertIsActive();
    this.activeTimeMs = this.getActiveTimeMs(nowMs);
    this.blindLevelRemainingMs = this.getBlindLevelRemainingMs(nowMs);
    this.activeSinceMs = null;
    this.blindLevelStartedAtMs = null;
    if (this.bettingStreet === MinPokerBettingStreet.Runout) {
      this.runoutRemainingMs = this.getRunoutRemainingMs(nowMs);
      this.runoutStartedAtMs = null;
    }
    this.status = MinPokerGameStatus.Paused;
  }

  public removeObserver(observerId: string): void {
    this.observers.delete(observerId);
  }

  public requestPlayerExit(playerId: string, deck: MinPokerDeck, exitReason: 'voluntary' | 'removed'): boolean {
    const seatedPlayer: MinPokerPlayer | null = this.players.find((candidate) => candidate?.id === playerId) ?? null;
    const player: MinPokerPlayer =
      seatedPlayer ?? this.departedPlayers.find((candidate) => candidate.id === playerId) ?? this.getPlayer(playerId);
    player.exitReason = `${exitReason}_pending`;

    if (!seatedPlayer) {
      return false;
    }

    const seat: number = player.seat;
    this.players[seat] = null;
    this.departedPlayers.push(player);

    if (player.allIn) {
      return false;
    }

    player.folded = true;
    player.acted = true;
    player.lastActedBet = this.currentBet;

    if (this.status === MinPokerGameStatus.Paused) {
      if (this.currentTurnSeat === seat) {
        this.turnId += 1;
        this.currentTurnSeat = this.getNextActionableSeat(seat);
      }
      return false;
    }

    const eligiblePlayers: MinPokerPlayer[] = this.getHandPlayers().filter((candidate) => !candidate.folded);
    const playersAbleToAct: MinPokerPlayer[] = eligiblePlayers.filter((candidate) => !candidate.allIn);
    const bettingRoundComplete: boolean = playersAbleToAct.every(
      (candidate) => candidate.acted && candidate.bet === this.currentBet,
    );
    if (eligiblePlayers.length === 1 || this.currentTurnSeat === seat || bettingRoundComplete) {
      this.turnId += 1;
      this.advanceBettingRound(deck);
    }

    return this.bettingStreet === MinPokerBettingStreet.Complete;
  }

  public removePlayer(playerId: string): void {
    const seat: number = this.players.findIndex((player: MinPokerPlayer | null) => player?.id === playerId);
    if (seat !== -1) {
      if (
        this.players[seat] &&
        this.bettingStreet !== MinPokerBettingStreet.Complete &&
        (this.status === MinPokerGameStatus.Active || this.status === MinPokerGameStatus.Paused)
      ) {
        throw new GameRuleException('A seated participant must exit through the active hand flow');
      }
      this.players[seat] = null;
      return;
    }

    const departedIndex: number = this.departedPlayers.findIndex((player) => player.id === playerId);
    if (departedIndex !== -1) {
      if (
        this.bettingStreet !== MinPokerBettingStreet.Complete &&
        (this.status === MinPokerGameStatus.Active || this.status === MinPokerGameStatus.Paused)
      ) {
        throw new GameRuleException('A participant cannot leave the hand before it is settled');
      }
      this.departedPlayers.splice(departedIndex, 1);
      return;
    }

    this.removeObserver(playerId);
  }

  public resume(nowMs: number = Date.now()): void {
    this.assertIsPaused();
    this.activeSinceMs = nowMs;
    this.blindLevelStartedAtMs = nowMs;
    if (this.bettingStreet === MinPokerBettingStreet.Runout) {
      this.runoutStartedAtMs = nowMs;
    }
    this.status = MinPokerGameStatus.Active;
  }

  public seatPlayer(player: MinPokerPlayer, seat: number): void {
    this.assertSeatExists(seat);

    const occupyingPlayer: MinPokerPlayer | null = this.players[seat];
    if (occupyingPlayer && occupyingPlayer.id !== player.id) {
      throw new GameRuleException(`Seat ${seat} is already occupied`);
    }

    const currentSeat: number = this.players.findIndex(
      (existingPlayer: MinPokerPlayer | null) => existingPlayer?.id === player.id,
    );
    if (currentSeat !== -1) {
      if (currentSeat !== seat) {
        throw new GameRuleException('A seated player cannot change seats');
      }

      return;
    }

    const observer: MinPokerPlayer | undefined = this.observers.get(player.id);
    if (observer && observer.name !== player.name) {
      throw new GameRuleException('A participant cannot change their name');
    }
    const seatedPlayer: MinPokerPlayer = observer ?? player;
    seatedPlayer.seat = seat;
    this.players[seat] = seatedPlayer;
    this.removeObserver(player.id);
  }

  private assertCanStart(): void {
    if (!this.canStartRound()) {
      throw new GameRuleException('At least 2 players are required to start the game');
    }
  }

  private assertIsActive(): void {
    if (this.status !== MinPokerGameStatus.Active) {
      throw new GameRuleException(`Cannot pause a game that is not active (current status: ${this.status})`);
    }
  }

  private assertIsPaused(): void {
    if (this.status !== MinPokerGameStatus.Paused) {
      throw new GameRuleException(`Cannot resume a game that is not paused (current status: ${this.status})`);
    }
  }

  private assertIsWaiting(): void {
    if (this.status !== MinPokerGameStatus.Waiting) {
      throw new GameRuleException(`Cannot start a game that is not waiting (current status: ${this.status})`);
    }
  }

  private assertSeatExists(seat: number): void {
    if (!Number.isInteger(seat) || seat < 0 || seat >= this.tableSize) {
      throw new GameRuleException(`Seat ${seat} is invalid`);
    }
  }

  private getCardRank(card: string): number {
    const rank: number = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'].indexOf(card[0]);
    if (rank === -1) {
      throw new GameRuleException(`Invalid card: ${card}`);
    }
    return rank;
  }

  private getNextOccupiedSeat(seat: number): number {
    for (let offset: number = 1; offset <= this.tableSize; offset++) {
      const nextSeat: number = (seat + offset) % this.tableSize;
      if (this.players[nextSeat]) {
        return nextSeat;
      }
    }
    throw new GameRuleException('No occupied seat found');
  }

  private postBlind(seat: number, amount: number): void {
    const player: MinPokerPlayer | null = this.players[seat];
    if (!player) {
      throw new GameRuleException(`No player is seated at blind position ${seat}`);
    }
    const paidAmount: number = Math.min(player.stack, amount);
    player.stack -= paidAmount;
    player.bet = paidAmount;
    player.handContribution += paidAmount;
    player.allIn = player.stack === 0;
  }
}
