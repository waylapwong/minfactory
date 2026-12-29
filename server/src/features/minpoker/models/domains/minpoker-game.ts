import { GameRuleException } from '../../../../shared/exceptions/game-rule.exception.js';
import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';
import { MinPokerConfirmedState } from './minpoker-confirmed-state.js';
import { MinPokerDeck } from './minpoker-deck.js';
import { MinPokerPlayer } from './minpoker-player.js';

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
  public createdAt: Date = new Date();
  public creatorId: string = '';
  public dealerDraw: Array<{
    participantId: string;
    seat: number;
    card: string;
    round: number;
    isDealer: boolean;
  }> = [];
  public dealerSeat: number | null = null;
  public handId: string | null = null;
  public handNumber: number = 0;
  public id: string = crypto.randomUUID();
  public name: string = '';
  public observers: Map<string, MinPokerPlayer> = new Map<string, MinPokerPlayer>();
  public players: Array<MinPokerPlayer | null> = Array.from({ length: 6 }, () => null);
  public smallBlind: number = 5;
  public smallBlindSeat: number | null = null;
  public status: MinPokerGameStatus = MinPokerGameStatus.Waiting;
  public tableSize: number = 6;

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
      seatedPlayer.id = crypto.randomUUID();
      seatedPlayer.name = '';
      seatedPlayer.principalKey = '';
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
      player.hand = [];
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
    this.activeTimeMs = this.confirmedState?.activeTimeMs ?? 0;
    this.activeSinceMs = nowMs;
    this.blindLevel = this.confirmedState?.blindLevel ?? 1;
    this.blindLevelRemainingMs = 600000;
    this.blindLevelStartedAtMs = nowMs;
    this.status = MinPokerGameStatus.Active;
  }

  public getPlayerCount(): number {
    return this.players.filter((player: MinPokerPlayer | null) => player !== null).length;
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
    this.status = MinPokerGameStatus.Paused;
  }

  public removeObserver(observerId: string): void {
    this.observers.delete(observerId);
  }

  public removePlayer(playerId: string): void {
    const seat: number = this.players.findIndex((player: MinPokerPlayer | null) => player?.id === playerId);
    if (seat !== -1) {
      this.players[seat] = null;
      return;
    }

    this.removeObserver(playerId);
  }

  public resume(nowMs: number = Date.now()): void {
    this.assertIsPaused();
    this.activeSinceMs = nowMs;
    this.blindLevelStartedAtMs = nowMs;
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
    player.allIn = player.stack === 0;
  }
}
