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
import { MinRpsMatchReleasePayload } from '../models/payloads/minrps-match-release.payload';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload';
import { MinRpsMultiplayerViewModel } from '../models/viewmodels/minrps-multiplayer.viewmodel';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum';
import { MinRpsSocketRepository } from '../repositories/minrps-socket.repository';

interface MinRpsParticipantChange {
  type: 'player-joined' | 'player-left';
}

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
  private readonly selectedMoveState: WritableSignal<MinRpsMove> = signal(MinRpsMove.None);
  private readonly participantChangeState: WritableSignal<MinRpsParticipantChange | null> = signal(null);

  public readonly game: Signal<MinRpsMultiplayerViewModel> = computed(() =>
    MinRpsDomainMapper.domainToMultiplayerViewModel(this.cachedGame(), this.cachedPlayerId()),
  );
  public readonly participantChange: Signal<MinRpsParticipantChange | null> = this.participantChangeState.asReadonly();
  public readonly playerId: Signal<string> = computed(() => this.cachedPlayerId());
  public readonly connectionState: Signal<MinRpsMultiplayerConnectionState> = this.connectionStateState.asReadonly();
  public readonly connectionError: Signal<string | null> = this.connectionErrorState.asReadonly();
  public readonly mutationPending: Signal<boolean> = this.mutationPendingState.asReadonly();
  public readonly syncRequired: Signal<boolean> = this.syncRequiredState.asReadonly();
  public readonly syncPending: Signal<boolean> = this.syncPendingState.asReadonly();
  public readonly commandError: Signal<string | null> = this.commandErrorState.asReadonly();
  public readonly selectedMove: Signal<MinRpsMove> = this.selectedMoveState.asReadonly();

  private readonly cachedGame: WritableSignal<MinRpsGame> = signal(new MinRpsGame());
  private readonly cachedPlayerId: WritableSignal<string> = signal('');
  private readonly logger: LoggerService = new LoggerService('MinRpsMultiplayerService');
  private attemptVersion: number = 0;
  private connectionAbortController: AbortController | null = null;
  private connectionTimeout: ReturnType<typeof setTimeout> | null = null;
  private isSubscribed: boolean = false;
  private pendingSeat: 1 | 2 | null = null;
  private pendingSeatSnapshotReceived: boolean = false;
  private hasAcceptedSnapshot: boolean = false;

  constructor(
    private readonly socketRepository: MinRpsSocketRepository,
    private readonly socketAuthenticationService: SocketAuthenticationService,
  ) {}

  public async joinGame(): Promise<void> {
    this.attemptVersion++;
    const attempt: number = this.attemptVersion;
    this.stopSocket();
    this.hasAcceptedSnapshot = false;
    this.participantChangeState.set(null);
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
    this.hasAcceptedSnapshot = false;
    this.participantChangeState.set(null);
    this.cachedPlayerId.set('');
    this.clearMutationState();
    this.connectionStateState.set(MinRpsMultiplayerConnectionState.Idle);
  }

  public async playGame(playerMove: MinRpsMove = this.selectedMove()): Promise<void> {
    const game: MinRpsGame = this.cachedGame();
    const playerId: string = this.cachedPlayerId();
    const isPlayer: boolean = game.player1.id === playerId || game.player2.id === playerId;
    const hasSubmittedMove: boolean =
      game.player1.id === playerId ? game.player1.hasSelectedMove : game.player2.hasSelectedMove;
    if (
      this.connectionState() !== MinRpsMultiplayerConnectionState.Joined ||
      game.phase !== MinRpsMatchPhase.Playing ||
      !isPlayer ||
      hasSubmittedMove ||
      playerMove === MinRpsMove.None ||
      this.mutationPending() ||
      this.syncRequired() ||
      this.syncPending() ||
      game.encounterId === '' ||
      game.roundNumber < 1
    ) {
      return;
    }

    const command: MinRpsMatchPlayPayload = new MinRpsMatchPlayPayload();
    command.matchId = game.id;
    command.playerMove = playerMove;
    command.encounterId = game.encounterId;
    command.roundNumber = game.roundNumber;
    this.selectedMoveState.set(playerMove);
    const attempt: number = this.attemptVersion;
    this.mutationPendingState.set(true);
    this.commandErrorState.set(null);
    const outcome: SocketCommandOutcome = await this.socketRepository.sendCommand(MinRpsMatchCommand.Play, command);
    if (attempt !== this.attemptVersion || !this.mutationPending()) {
      return;
    }

    if (
      outcome.status === 'success' &&
      this.isMatchUpdatedPayload(outcome.data) &&
      outcome.data.matchId.toLowerCase() === command.matchId.toLowerCase() &&
      outcome.data.encounterId === command.encounterId &&
      outcome.data.roundNumber === command.roundNumber
    ) {
      const current: MinRpsGame = this.cachedGame();
      if (current.encounterId === command.encounterId && current.roundNumber === command.roundNumber) {
        this.acceptSnapshot(outcome.data);
      }
      this.mutationPendingState.set(false);
      return;
    }

    const code: string = 'code' in outcome ? ` (${outcome.code})` : '';
    this.logger.warn(`Command ${MinRpsMatchCommand.Play} ended with ${outcome.status}${code}`);
    this.requireSync(
      outcome.status === 'rejected'
        ? 'Der Spielzug wurde abgelehnt. Aktualisiere den Spielstand, bevor du es erneut versuchst.'
        : 'Der Ausgang des Spielzugs ist unklar. Aktualisiere den Spielstand, bevor du es erneut versuchst.',
    );
  }

  public selectMove(playerMove: MinRpsMove): void {
    const game = this.cachedGame();
    const isPlayer: boolean = game.player1.id === this.cachedPlayerId() || game.player2.id === this.cachedPlayerId();
    if (
      this.connectionState() === MinRpsMultiplayerConnectionState.Joined &&
      game.phase === MinRpsMatchPhase.Playing &&
      isPlayer &&
      playerMove !== MinRpsMove.None &&
      !this.mutationPending() &&
      !this.syncRequired() &&
      !this.syncPending()
    ) {
      this.selectedMoveState.set(playerMove);
    }
  }

  public async releaseSeat(): Promise<void> {
    const game: MinRpsGame = this.cachedGame();
    const playerId: string = this.cachedPlayerId();
    if (
      this.connectionState() !== MinRpsMultiplayerConnectionState.Joined ||
      (game.player1.id !== playerId && game.player2.id !== playerId) ||
      this.mutationPending() ||
      this.syncRequired() ||
      this.syncPending()
    ) {
      return;
    }

    const attempt: number = this.attemptVersion;
    const command: MinRpsMatchReleasePayload = new MinRpsMatchReleasePayload();
    this.mutationPendingState.set(true);
    this.commandErrorState.set(null);
    const outcome: SocketCommandOutcome = await this.socketRepository.sendCommand(MinRpsMatchCommand.Release, command);
    if (attempt !== this.attemptVersion) {
      return;
    }
    if (
      outcome.status === 'success' &&
      this.isMatchUpdatedPayload(outcome.data) &&
      outcome.data.matchId.toLowerCase() === this.cachedGame().id.toLowerCase()
    ) {
      this.acceptSnapshot(outcome.data);
      this.mutationPendingState.set(false);
      return;
    }

    const code: string = 'code' in outcome ? ` (${outcome.code})` : '';
    this.logger.warn(`Command ${MinRpsMatchCommand.Release} ended with ${outcome.status}${code}`);
    this.requireSync(
      outcome.status === 'rejected'
        ? 'Die Freigabe des Spielerplatzes wurde abgelehnt. Aktualisiere den Spielstand.'
        : 'Der Ausgang der Platzfreigabe ist unklar. Aktualisiere den Spielstand.',
    );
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
      if (
        this.isMatchUpdatedPayload(outcome.data) &&
        outcome.data.matchId.toLowerCase() === this.cachedGame().id.toLowerCase() &&
        this.pendingSeat !== null &&
        this.ownsSeat(outcome.data, this.pendingSeat)
      ) {
        this.acceptSnapshot(outcome.data);
        this.clearPendingMutation();
      } else if (this.pendingSeatSnapshotReceived) {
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
      outcome.status === 'rejected'
        ? 'Die Platzwahl wurde abgelehnt. Aktualisiere den Spielstand vor weiteren Aktionen.'
        : 'Die Platzwahl konnte nicht sicher bestätigt werden. Aktualisiere den Spielstand vor weiteren Aktionen.',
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

    this.acceptSnapshot(outcome.data);
    this.syncRequiredState.set(false);
    this.commandErrorState.set(null);
  }

  public setGameId(id: string): void {
    this.attemptVersion++;
    this.hasAcceptedSnapshot = false;
    this.participantChangeState.set(null);
    const newGame: MinRpsGame = new MinRpsGame(this.cachedGame());
    newGame.id = id;
    this.cachedGame.set(newGame);
    this.cachedPlayerId.set('');
    this.selectedMoveState.set(MinRpsMove.None);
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
    this.acceptSnapshot(event);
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
      this.cachedPlayerId.set('self');
      this.acceptSnapshot(outcome.data);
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

  private acceptSnapshot(payload: MinRpsMatchUpdatedPayload): void {
    const previous: MinRpsGame = this.cachedGame();
    const next: MinRpsGame = MinRpsPayloadMapper.matchUpdatedPayloadToDomain(payload);

    const wasPlayer: boolean =
      previous.player1.id === this.cachedPlayerId() || previous.player2.id === this.cachedPlayerId();
    const isPlayer: boolean = next.player1.id === this.cachedPlayerId() || next.player2.id === this.cachedPlayerId();
    if (this.hasAcceptedSnapshot && wasPlayer && isPlayer) {
      const previousPlayerCount: number = Number(previous.player1.isSeated) + Number(previous.player2.isSeated);
      const nextPlayerCount: number = Number(next.player1.isSeated) + Number(next.player2.isSeated);
      if (previousPlayerCount === 1 && nextPlayerCount === 2) {
        this.participantChangeState.set({ type: 'player-joined' });
      } else if (previousPlayerCount === 2 && nextPlayerCount === 1) {
        this.participantChangeState.set({ type: 'player-left' });
      }
    }
    if (
      previous.encounterId !== next.encounterId ||
      previous.roundNumber !== next.roundNumber ||
      next.phase === MinRpsMatchPhase.Result ||
      (wasPlayer && !isPlayer)
    ) {
      this.selectedMoveState.set(MinRpsMove.None);
    }
    this.hasAcceptedSnapshot = true;
    this.cachedGame.set(next);
  }

  private ownsSeat(payload: MinRpsMatchUpdatedPayload, seat: 1 | 2): boolean {
    return payload.ownSeat === seat;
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
    this.selectedMoveState.set(MinRpsMove.None);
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
    this.cachedPlayerId.set('');
    this.clearMutationState();
    this.stopSocket();
  }

  private clearConnectionTimeout(): void {
    if (this.connectionTimeout !== null) {
      clearTimeout(this.connectionTimeout);
      this.connectionTimeout = null;
    }
  }

  private isMatchUpdatedPayload(value: unknown): value is MinRpsMatchUpdatedPayload {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const payload: Record<string, unknown> = value as Record<string, unknown>;
    const phase: MinRpsMatchPhase | undefined = Object.values(MinRpsMatchPhase).find(
      (candidate: MinRpsMatchPhase) => candidate === payload['phase'],
    );
    const ownSeat: 1 | 2 | null | undefined =
      payload['ownSeat'] === 1 || payload['ownSeat'] === 2 || payload['ownSeat'] === null
        ? payload['ownSeat']
        : undefined;
    const seats: unknown[] | undefined = Array.isArray(payload['seats']) ? payload['seats'] : undefined;
    const allowedFields: string[] = [
      'matchId',
      'ownSeat',
      'seats',
      'spectatorCount',
      'phase',
      'encounterId',
      'roundNumber',
      'result',
      'history',
    ];
    const validSeat = (seat: unknown, index: 1 | 2): boolean => {
      if (typeof seat !== 'object' || seat === null) {
        return false;
      }
      const seatData: Record<string, unknown> = seat as Record<string, unknown>;
      const occupied: unknown = seatData['occupied'];
      const confirmed: unknown = seatData['confirmed'];
      if (typeof occupied !== 'boolean' || typeof confirmed !== 'boolean') {
        return false;
      }
      const hasMove: boolean = 'move' in seatData;
      const move: unknown = seatData['move'];
      const moveIsValid: boolean =
        !hasMove || move === MinRpsMove.Rock || move === MinRpsMove.Paper || move === MinRpsMove.Scissors;
      const moveIsVisible: boolean = phase === MinRpsMatchPhase.Result || ownSeat === index;
      return (
        moveIsValid && (!hasMove || (occupied && confirmed && moveIsVisible)) && (occupied || (!confirmed && !hasMove))
      );
    };
    const history: unknown[] | undefined = Array.isArray(payload['history']) ? payload['history'] : undefined;
    const result: unknown = payload['result'];
    const validResult: boolean = result === null || result === 1 || result === 2 || result === 'draw';

    if (
      typeof payload['matchId'] !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload['matchId']) ||
      phase === undefined ||
      ownSeat === undefined ||
      Object.keys(payload).some((key: string) => !allowedFields.includes(key)) ||
      seats === undefined ||
      seats.length !== 2 ||
      !validSeat(seats[0], 1) ||
      !validSeat(seats[1], 2) ||
      typeof payload['spectatorCount'] !== 'number' ||
      !Number.isSafeInteger(payload['spectatorCount']) ||
      payload['spectatorCount'] < 0 ||
      !('encounterId' in payload) ||
      !('roundNumber' in payload) ||
      !validResult ||
      history === undefined ||
      history.length > 10 ||
      !history.every((item: unknown) => item === 1 || item === 2 || item === 'draw')
    ) {
      return false;
    }

    const ownSeatOccupied: boolean =
      ownSeat === null || (seats[ownSeat - 1] as Record<string, unknown>)['occupied'] === true;
    if (!ownSeatOccupied) {
      return false;
    }
    if (phase === MinRpsMatchPhase.Waiting) {
      return (
        payload['encounterId'] === null &&
        payload['roundNumber'] === null &&
        result === null &&
        history.length === 0 &&
        seats.every((seat: unknown) => {
          const seatData: Record<string, unknown> = seat as Record<string, unknown>;
          return seatData['confirmed'] === false && !('move' in seatData);
        })
      );
    }
    if (
      typeof payload['encounterId'] !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload['encounterId']) ||
      typeof payload['roundNumber'] !== 'number' ||
      !Number.isSafeInteger(payload['roundNumber']) ||
      payload['roundNumber'] < 1
    ) {
      return false;
    }
    if (phase === MinRpsMatchPhase.Playing) {
      return (
        result === null &&
        !seats.every((seat: unknown) => (seat as Record<string, unknown>)['confirmed'] === true) &&
        seats.every((seat: unknown) => {
          const seatData: Record<string, unknown> = seat as Record<string, unknown>;
          return seatData['occupied'] === true && typeof seatData['confirmed'] === 'boolean';
        })
      );
    }
    return (
      result !== null &&
      seats.every((seat: unknown) => {
        const seatData: Record<string, unknown> = seat as Record<string, unknown>;
        return (
          seatData['occupied'] === true &&
          seatData['confirmed'] === true &&
          'move' in seatData &&
          [MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors].includes(seatData['move'] as MinRpsMove)
        );
      })
    );
  }
}
