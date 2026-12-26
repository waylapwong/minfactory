import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { MinRpsMove } from '../../../core/generated';
import { LoggerService } from '../../../core/logging/services/logger.service';
import { SocketAuthenticationService } from '../../../core/socket/services/socket-authentication.service';
import { SOCKET_ACK_TIMEOUT_MS, SocketCommandOutcome } from '../../../core/socket/socket-ack';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper';
import { MinRpsPayloadMapper } from '../mapper/minrps-payload.mapper';
import { MinRpsGame } from '../models/domains/minrps-game';
import { MinRpsMatchCommand } from '../models/enums/minrps-match-command.enum';
import { MinRpsMatchEvent } from '../models/enums/minrps-match-event.enum';
import { MinRpsMultiplayerConnectionState } from '../models/enums/minrps-multiplayer-connection-state.enum';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload';
import { MinRpsMultiplayerViewModel } from '../models/viewmodels/minrps-multiplayer.viewmodel';
import { MinRpsSocketRepository } from '../repositories/minrps-socket.repository';

@Injectable({
  providedIn: 'root',
})
export class MinRpsMultiplayerService {
  private readonly connectionStateState: WritableSignal<MinRpsMultiplayerConnectionState> = signal(
    MinRpsMultiplayerConnectionState.Idle,
  );
  private readonly connectionErrorState: WritableSignal<string | null> = signal(null);
  private readonly mutationPendingState: WritableSignal<boolean> = signal(false);
  private readonly syncRequiredState: WritableSignal<boolean> = signal(false);
  private readonly syncPendingState: WritableSignal<boolean> = signal(false);
  private readonly commandErrorState: WritableSignal<string | null> = signal(null);

  public readonly game: Signal<MinRpsMultiplayerViewModel> = computed(() =>
    MinRpsDomainMapper.domainToMultiplayerViewModel(this.cachedGame(), this.cachedPlayerId()),
  );
  public readonly playerId: Signal<string> = computed(() => this.cachedPlayerId());
  public readonly connectionState: Signal<MinRpsMultiplayerConnectionState> = this.connectionStateState.asReadonly();
  public readonly connectionError: Signal<string | null> = this.connectionErrorState.asReadonly();
  public readonly mutationPending: Signal<boolean> = this.mutationPendingState.asReadonly();
  public readonly syncRequired: Signal<boolean> = this.syncRequiredState.asReadonly();
  public readonly syncPending: Signal<boolean> = this.syncPendingState.asReadonly();
  public readonly commandError: Signal<string | null> = this.commandErrorState.asReadonly();

  private readonly cachedGame: WritableSignal<MinRpsGame> = signal(new MinRpsGame());
  private readonly cachedPlayerId: WritableSignal<string> = signal('');
  private readonly logger: LoggerService = new LoggerService('MinRpsMultiplayerService');
  private attemptVersion: number = 0;
  private connectionAbortController: AbortController | null = null;
  private connectionTimeout: ReturnType<typeof setTimeout> | null = null;
  private isSubscribed: boolean = false;
  private pendingSeat: 1 | 2 | null = null;
  private pendingSeatSnapshotReceived: boolean = false;

  constructor(
    private readonly socketRepository: MinRpsSocketRepository,
    private readonly socketAuthenticationService: SocketAuthenticationService,
  ) {}

  public async joinGame(): Promise<void> {
    this.attemptVersion++;
    const attempt: number = this.attemptVersion;
    this.stopSocket();
    this.cachedPlayerId.set('');
    this.clearMutationState();
    this.connectionErrorState.set(null);
    this.connectionStateState.set(MinRpsMultiplayerConnectionState.Connecting);
    this.subscribeToEvents();
    const connectionAbortController: AbortController = new AbortController();
    this.connectionAbortController = connectionAbortController;
    this.connectionTimeout = setTimeout(() => {
      this.failJoin(attempt, false, 'Die Verbindung konnte nicht innerhalb von 10 Sekunden hergestellt werden.');
    }, SOCKET_ACK_TIMEOUT_MS);

    await this.socketAuthenticationService.connect(this.socketRepository, false, connectionAbortController.signal);
  }

  public disconnect(): void {
    this.attemptVersion++;
    this.stopSocket();
    this.cachedPlayerId.set('');
    this.clearMutationState();
    this.connectionStateState.set(MinRpsMultiplayerConnectionState.Idle);
  }

  public playGame(playerMove: MinRpsMove): void {
    if (
      this.connectionState() !== MinRpsMultiplayerConnectionState.Joined ||
      this.mutationPending() ||
      this.syncRequired() ||
      this.syncPending()
    ) {
      return;
    }

    const command: MinRpsMatchPlayPayload = new MinRpsMatchPlayPayload();
    command.matchId = this.cachedGame().id;
    command.playerMove = playerMove;
    this.sendCommand(MinRpsMatchCommand.Play, command);
  }

  public async seatGame(seat: 1 | 2): Promise<void> {
    if (
      this.connectionState() !== MinRpsMultiplayerConnectionState.Joined ||
      this.mutationPending() ||
      this.syncRequired() ||
      this.syncPending()
    ) {
      return;
    }
    const command: MinRpsMatchSeatPayload = new MinRpsMatchSeatPayload();
    command.seat = seat;
    const attempt: number = this.attemptVersion;
    this.pendingSeat = seat;
    this.pendingSeatSnapshotReceived = false;
    this.mutationPendingState.set(true);
    this.commandErrorState.set(null);

    const outcome: SocketCommandOutcome = await this.socketRepository.sendCommand(MinRpsMatchCommand.Seat, command);
    if (attempt !== this.attemptVersion) {
      return;
    }

    if (outcome.status === 'success') {
      if (this.pendingSeatSnapshotReceived) {
        this.clearPendingMutation();
      } else {
        this.requireSync(
          'Der Spielerplatz konnte nicht eindeutig bestätigt werden. Bitte aktualisiere den Spielstand.',
        );
      }
      return;
    }

    if (outcome.status === 'rejected' && outcome.code === 'MINRPS_SEAT_OCCUPIED') {
      this.requireSync('Der Platz wurde inzwischen belegt. Aktualisiere den Spielstand, bevor du es erneut versuchst.');
      return;
    }

    const code: string = 'code' in outcome ? ` (${outcome.code})` : '';
    this.logger.warn(
      `Command ${MinRpsMatchCommand.Seat} ended with ${outcome.status}${code} [${outcome.correlationId}]`,
    );
    this.requireSync(
      'Die Platzwahl konnte nicht sicher bestätigt werden. Aktualisiere den Spielstand vor weiteren Aktionen.',
    );
  }

  public async syncGame(): Promise<void> {
    if (
      this.connectionState() !== MinRpsMultiplayerConnectionState.Joined ||
      this.syncPending() ||
      this.mutationPending()
    ) {
      return;
    }

    const attempt: number = this.attemptVersion;
    const matchId: string = this.cachedGame().id;
    const command: MinRpsMatchSyncPayload = new MinRpsMatchSyncPayload();
    this.syncPendingState.set(true);
    const outcome: SocketCommandOutcome = await this.socketRepository.sendCommand(MinRpsMatchCommand.Sync, command);
    if (attempt !== this.attemptVersion) {
      return;
    }
    this.syncPendingState.set(false);

    if (outcome.status !== 'success') {
      const code: string = 'code' in outcome ? ` (${outcome.code})` : '';
      const reason: string = 'reason' in outcome ? `: ${outcome.reason}` : '';
      this.logger.warn(`Command ${MinRpsMatchCommand.Sync} ended with ${outcome.status}${code}${reason}`);
      this.syncRequiredState.set(true);
      this.commandErrorState.set('Der Spielstand konnte nicht aktualisiert werden. Du kannst es erneut versuchen.');
      return;
    }

    if (!this.isMatchUpdatedPayload(outcome.data) || outcome.data.matchId.toLowerCase() !== matchId.toLowerCase()) {
      this.logger.error('The minRPS sync response did not contain a valid match snapshot.');
      this.syncRequiredState.set(true);
      this.commandErrorState.set('Der Spielstand konnte nicht überprüft werden. Du kannst es erneut versuchen.');
      return;
    }

    this.cachedGame.set(MinRpsPayloadMapper.matchUpdatedPayloadToDomain(outcome.data));
    this.syncRequiredState.set(false);
    this.commandErrorState.set(null);
  }

  public setGameId(id: string): void {
    const newGame: MinRpsGame = new MinRpsGame(this.cachedGame());
    newGame.id = id;
    this.cachedGame.set(newGame);
    this.cachedPlayerId.set('');
    this.connectionStateState.set(MinRpsMultiplayerConnectionState.Idle);
    this.connectionErrorState.set(null);
    this.clearMutationState();
  }

  private readonly onSocketConnect = (): void => {
    if (this.connectionState() !== MinRpsMultiplayerConnectionState.Connecting) {
      return;
    }

    this.clearConnectionTimeout();
    this.connectionStateState.set(MinRpsMultiplayerConnectionState.Joining);
    void this.requestJoin(this.attemptVersion);
  };

  private readonly onSocketConnectError = (): void => {
    this.failJoin(this.attemptVersion, false, 'Die Verbindung ist fehlgeschlagen. Du kannst es erneut versuchen.');
  };

  private readonly onSocketDisconnect = (): void => {
    if (
      this.connectionState() === MinRpsMultiplayerConnectionState.Connecting ||
      this.connectionState() === MinRpsMultiplayerConnectionState.Joining ||
      this.connectionState() === MinRpsMultiplayerConnectionState.Joined
    ) {
      this.failJoin(this.attemptVersion, false, 'Die Verbindung zum Spiel wurde unterbrochen.');
    }
  };

  private readonly onMatchUpdatedEvent = (event: MinRpsMatchUpdatedPayload): void => {
    if (
      this.connectionState() !== MinRpsMultiplayerConnectionState.Joined ||
      !this.isMatchUpdatedPayload(event) ||
      event.matchId.toLowerCase() !== this.cachedGame().id.toLowerCase()
    ) {
      return;
    }
    if (this.pendingSeat !== null && this.ownsSeat(event, this.pendingSeat)) {
      this.pendingSeatSnapshotReceived = true;
    }
    this.cachedGame.set(MinRpsPayloadMapper.matchUpdatedPayloadToDomain(event));
  };

  private async requestJoin(attempt: number): Promise<void> {
    const command: MinRpsMatchJoinPayload = new MinRpsMatchJoinPayload();
    command.matchId = this.cachedGame().id;
    const outcome: SocketCommandOutcome = await this.socketRepository.sendCommand(MinRpsMatchCommand.Join, command);

    if (attempt !== this.attemptVersion) {
      return;
    }

    if (
      outcome.status === 'success' &&
      this.isMatchUpdatedPayload(outcome.data) &&
      outcome.data.matchId.toLowerCase() === command.matchId.toLowerCase()
    ) {
      const ownParticipantId: string = outcome.data.observers[0] || outcome.data.player1Id || outcome.data.player2Id;
      if (!ownParticipantId) {
        this.failJoin(attempt, false, 'Der Server hat keine gültige Spielteilnahme bestätigt.');
        return;
      }

      this.cachedPlayerId.set(ownParticipantId);
      this.cachedGame.set(MinRpsPayloadMapper.matchUpdatedPayloadToDomain(outcome.data));
      this.connectionErrorState.set(null);
      this.connectionStateState.set(MinRpsMultiplayerConnectionState.Joined);
      return;
    }

    if (outcome.status === 'unknown' && outcome.code === 'NOT_FOUND') {
      this.failJoin(attempt, true, 'Dieses Spiel existiert nicht mehr.');
      return;
    }

    const code: string = 'code' in outcome ? ` (${outcome.code})` : '';
    const reason: string = 'reason' in outcome ? `: ${outcome.reason}` : '';
    this.failJoin(attempt, false, `Der Beitritt ist fehlgeschlagen${code}${reason}. Du kannst es erneut versuchen.`);
  }

  private sendCommand(event: MinRpsMatchCommand, command: object): void {
    void this.socketRepository.sendCommand(event, command).then((outcome: SocketCommandOutcome) => {
      if (outcome.status !== 'success') {
        const code: string = 'code' in outcome ? ` (${outcome.code})` : '';
        const reason: string = 'reason' in outcome ? `: ${outcome.reason}` : '';
        this.logger.warn(`Command ${event} ended with ${outcome.status}${code}${reason} [${outcome.correlationId}]`);
      }
    });
  }

  private ownsSeat(payload: MinRpsMatchUpdatedPayload, seat: 1 | 2): boolean {
    const playerId: string = this.cachedPlayerId();
    return seat === 1 ? payload.player1Id === playerId : payload.player2Id === playerId;
  }

  private clearPendingMutation(): void {
    this.pendingSeat = null;
    this.pendingSeatSnapshotReceived = false;
    this.mutationPendingState.set(false);
  }

  private requireSync(message: string): void {
    this.clearPendingMutation();
    this.syncRequiredState.set(true);
    this.commandErrorState.set(message);
  }

  private clearMutationState(): void {
    this.clearPendingMutation();
    this.syncRequiredState.set(false);
    this.syncPendingState.set(false);
    this.commandErrorState.set(null);
  }

  private subscribeToEvents(): void {
    if (this.isSubscribed) {
      return;
    }
    this.socketRepository.ioSocket.on('connect', this.onSocketConnect);
    this.socketRepository.ioSocket.on('connect_error', this.onSocketConnectError);
    this.socketRepository.ioSocket.on('disconnect', this.onSocketDisconnect);
    this.socketRepository.ioSocket.on(MinRpsMatchEvent.Updated, this.onMatchUpdatedEvent);
    this.isSubscribed = true;
  }

  private unsubscribeFromEvents(): void {
    if (!this.isSubscribed) {
      return;
    }
    this.socketRepository.ioSocket.off('connect', this.onSocketConnect);
    this.socketRepository.ioSocket.off('connect_error', this.onSocketConnectError);
    this.socketRepository.ioSocket.off('disconnect', this.onSocketDisconnect);
    this.socketRepository.ioSocket.off(MinRpsMatchEvent.Updated, this.onMatchUpdatedEvent);
    this.isSubscribed = false;
  }

  private stopSocket(): void {
    this.clearConnectionTimeout();
    this.unsubscribeFromEvents();
    this.connectionAbortController?.abort();
    this.connectionAbortController = null;
    this.socketAuthenticationService.disconnect(this.socketRepository);
  }

  private failJoin(attempt: number, notFound: boolean, message: string): void {
    if (attempt !== this.attemptVersion) {
      return;
    }

    this.attemptVersion++;
    this.clearConnectionTimeout();
    this.connectionErrorState.set(message);
    this.connectionStateState.set(
      notFound ? MinRpsMultiplayerConnectionState.NotFound : MinRpsMultiplayerConnectionState.JoinError,
    );
    this.stopSocket();
  }

  private clearConnectionTimeout(): void {
    if (this.connectionTimeout !== null) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }
  }

  private isMatchUpdatedPayload(value: unknown): value is MinRpsMatchUpdatedPayload {
    return (
      typeof value === 'object' &&
      value !== null &&
      'matchId' in value &&
      typeof value.matchId === 'string' &&
      'observers' in value &&
      Array.isArray(value.observers) &&
      value.observers.every((observer: unknown) => typeof observer === 'string') &&
      'player1HasSelectedMove' in value &&
      typeof value.player1HasSelectedMove === 'boolean' &&
      'player1Id' in value &&
      typeof value.player1Id === 'string' &&
      'player1IsSeated' in value &&
      typeof value.player1IsSeated === 'boolean' &&
      'player1Move' in value &&
      typeof value.player1Move === 'string' &&
      'player1Name' in value &&
      typeof value.player1Name === 'string' &&
      'player2HasSelectedMove' in value &&
      typeof value.player2HasSelectedMove === 'boolean' &&
      'player2Id' in value &&
      typeof value.player2Id === 'string' &&
      'player2IsSeated' in value &&
      typeof value.player2IsSeated === 'boolean' &&
      'player2Move' in value &&
      typeof value.player2Move === 'string' &&
      'player2Name' in value &&
      typeof value.player2Name === 'string' &&
      'result' in value &&
      typeof value.result === 'string' &&
      'resultHistory' in value &&
      Array.isArray(value.resultHistory) &&
      value.resultHistory.every((result: unknown) => typeof result === 'string')
    );
  }
}
