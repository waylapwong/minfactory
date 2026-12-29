import { GameRuleException } from '../../../../shared/exceptions/game-rule.exception.js';
import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';
import { MinPokerConfirmedState } from './minpoker-confirmed-state.js';
import { MinPokerDeck } from './minpoker-deck.js';
import { MinPokerPlayer } from './minpoker-player.js';

export class MinPokerGame {
  public bigBlind: number = 2;
  public confirmedState: MinPokerConfirmedState | null = null;
  public confirmedStateVersion: number = 0;
  public createdAt: Date = new Date();
  public creatorId: string = '';
  public id: string = crypto.randomUUID();
  public name: string = '';
  public observers: Map<string, MinPokerPlayer> = new Map<string, MinPokerPlayer>();
  public players: Array<MinPokerPlayer | null> = Array.from({ length: 6 }, () => null);
  public smallBlind: number = 1;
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

  public dealHands(deck: MinPokerDeck): void {
    const seatedPlayers: MinPokerPlayer[] = this.players.filter((player): player is MinPokerPlayer => player !== null);
    for (const player of seatedPlayers) {
      player.hand = deck.deal(2);
    }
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

  public pause(): void {
    this.assertIsActive();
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

  public resume(): void {
    this.assertIsPaused();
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

  public start(): void {
    this.assertIsWaiting();
    this.assertCanStart();
    this.status = MinPokerGameStatus.Active;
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
}
