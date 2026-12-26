import { BadRequestException, ConflictException, OnModuleDestroy, UseFilters, UseGuards } from '@nestjs/common';
import { Subscription } from 'rxjs';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { SocketAckExceptionFilter } from '../../../core/socket/filters/socket-ack-exception.filter.js';
import { SkipSocketAuthentication } from '../../../core/socket/decorators/skip-socket-authentication.decorator.js';
import { SocketAuthenticationCommand } from '../../../core/socket/enums/socket-authentication-command.enum.js';
import { SocketAuthenticationGuard } from '../../../core/socket/guards/socket-authentication.guard.js';
import { SocketAuthenticationUpdateCommand } from '../../../core/socket/models/socket-authentication-update.command.js';
import type { SocketAck } from '../../../core/socket/models/socket-ack.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinFactorySocketAuthenticationService } from '../../minfactory/services/minfactory-socket-authentication.service.js';
import { Namespace } from '../../../shared/enums/namespace.enum.js';
import { MinRpsMatchCommand } from '../models/enums/minrps-match-command.enum.js';
import { MinRpsMatchEvent } from '../models/enums/minrps-match-event.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchReleasePayload } from '../models/payloads/minrps-match-release.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload.js';
import { MinRpsMatchState } from '../models/payloads/minrps-match-state.js';
import { MinRpsMatchUpdate } from '../models/payloads/minrps-match-update.js';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload.js';
import type { MinRpsSocket } from '../models/minrps-socket-data.js';
import { MinRpsMultiplayerService } from '../services/minrps-multiplayer.service.js';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: Namespace.MinRps,
})
@UseFilters(new SocketAckExceptionFilter())
@UseGuards(SocketAuthenticationGuard)
export class MinRpsGateway implements OnGatewayConnection, OnGatewayDisconnect, OnModuleDestroy {
  private readonly logger: LoggerService = new LoggerService(MinRpsGateway.name);
  private readonly pendingMatchUpdates: Map<string, Promise<void>> = new Map<string, Promise<void>>();
  private readonly activeMatchOperations: Map<string, { correlationId: string; updates: MinRpsMatchUpdate[] }> =
    new Map<string, { correlationId: string; updates: MinRpsMatchUpdate[] }>();
  private readonly matchUpdatesSubscription: Subscription;

  @WebSocketServer()
  public server!: Server;

  constructor(
    private readonly multiplayerService: MinRpsMultiplayerService,
    private readonly socketAuthenticationService: MinFactorySocketAuthenticationService,
  ) {
    this.matchUpdatesSubscription = this.multiplayerService.matchUpdates$.subscribe((update: MinRpsMatchUpdate) =>
      this.handleMatchUpdate(update),
    );
  }

  @SubscribeMessage(SocketAuthenticationCommand.Update)
  @SkipSocketAuthentication()
  public async handleAuthenticationUpdate(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: SocketAuthenticationUpdateCommand,
  ): Promise<SocketAck> {
    this.assertValidAuthenticationUpdate(command);
    await this.socketAuthenticationService.updateContext(client, command.idToken, UserRole.Guest);
    return { success: true };
  }

  @SubscribeMessage(MinRpsMatchCommand.Join)
  public async handleJoinCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchJoinPayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Join}`, command.correlationId);
    try {
      return await this.runMatchOperation(
        command.matchId.toLowerCase(),
        command.correlationId,
        async () => await this.multiplayerService.joinMatch(client, command),
        async (snapshot: MinRpsMatchState) =>
          await this.toAuthorizedAcknowledgement(client, snapshot, command.correlationId, true),
      );
    } catch (error: unknown) {
      setTimeout(() => {
        client.disconnect(true);
      }, 0);
      throw error;
    }
  }

  @SubscribeMessage(MinRpsMatchCommand.Play)
  public async handlePlayCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchPlayPayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Play}`, command.correlationId);
    return await this.runMatchOperation(
      command.matchId.toLowerCase(),
      command.correlationId,
      async () => await this.multiplayerService.playMatch(client, command),
      async (snapshot: MinRpsMatchState) =>
        await this.toAuthorizedAcknowledgement(client, snapshot, command.correlationId, true),
    );
  }

  @SubscribeMessage(MinRpsMatchCommand.Seat)
  public async handleSeatCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchSeatPayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Seat}`, command.correlationId);
    return await this.runMatchOperation(
      client.data.matchId,
      command.correlationId,
      async () => await this.multiplayerService.seatPlayer(client, command),
      async (snapshot: MinRpsMatchState) =>
        await this.toAuthorizedAcknowledgement(client, snapshot, command.correlationId, true),
    );
  }

  @SubscribeMessage(MinRpsMatchCommand.Release)
  public async handleReleaseCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchReleasePayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Release}`, command.correlationId);
    return await this.runMatchOperation(
      client.data.matchId,
      command.correlationId,
      async () => await this.multiplayerService.releasePlayer(client, command),
      async (snapshot: MinRpsMatchState) =>
        await this.toAuthorizedAcknowledgement(client, snapshot, command.correlationId, true),
    );
  }

  @SubscribeMessage(MinRpsMatchCommand.Sync)
  public async handleSyncCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchSyncPayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Sync}`, command.correlationId);
    return await this.runMatchOperation(
      client.data.matchId,
      command.correlationId,
      async () => await this.multiplayerService.syncMatch(client, command),
      async (snapshot: MinRpsMatchState) =>
        await this.toAuthorizedAcknowledgement(client, snapshot, command.correlationId, false),
    );
  }

  public async handleConnection(client: MinRpsSocket): Promise<void> {
    this.logger.debug('Incoming Command: Connect');
    try {
      await this.socketAuthenticationService.initializeSocket(client, UserRole.Guest);
    } catch (error: unknown) {
      this.logger.warn('MinRps connection authentication failed');
      client.disconnect(true);
      return;
    }
    this.multiplayerService.handleConnection(client);
  }

  private assertValidAuthenticationUpdate(command: SocketAuthenticationUpdateCommand): void {
    if (
      !Object.prototype.hasOwnProperty.call(command, 'idToken') ||
      (command.idToken !== null && (typeof command.idToken !== 'string' || command.idToken.length === 0))
    ) {
      throw new BadRequestException('idToken must be a non-empty string or null');
    }
  }

  public async handleDisconnect(client: MinRpsSocket): Promise<void> {
    this.logger.debug('Incoming Command: Disconnect');
    client.data.disconnecting = true;
    const matchId: string | undefined = client.data.matchId ?? client.data.joiningMatchId;
    if (matchId) {
      await this.runMatchOperation(
        matchId,
        '',
        async () => await this.multiplayerService.handleDisconnect(client),
        () => undefined,
      );
    } else {
      await this.multiplayerService.handleDisconnect(client);
    }
    this.logger.debug('Processed minRPS disconnect');
  }

  public onModuleDestroy(): void {
    this.matchUpdatesSubscription.unsubscribe();
  }

  private async sendMatchUpdatedEvent(update: MinRpsMatchUpdate): Promise<void> {
    const sockets = await this.server.in(update.state.matchId).fetchSockets();
    for (const socket of sockets) {
      const participantId: string | undefined =
        typeof socket.data.playerId === 'string' ? socket.data.playerId : undefined;
      if (update.excludedParticipantId !== undefined && participantId === update.excludedParticipantId) {
        continue;
      }
      try {
        await this.socketAuthenticationService.authorizeSocket(socket, UserRole.Guest);
      } catch {
        socket.disconnect(true);
        this.logger.warn('Disconnected minRPS participant before protected snapshot delivery', update.correlationId);
        continue;
      }
      socket.emit(
        MinRpsMatchEvent.Updated,
        this.multiplayerService.projectMatchUpdatedPayload(update.state, participantId),
      );
    }
    this.logger.debug(`Outgoing Event: ${MinRpsMatchEvent.Updated}`, update.correlationId);
  }

  private handleMatchUpdate(update: MinRpsMatchUpdate): void {
    const activeOperation = this.activeMatchOperations.get(update.state.matchId);
    if (activeOperation?.correlationId === update.correlationId) {
      activeOperation.updates.push(update);
      return;
    }

    void this.enqueueMatchOperation(update.state.matchId, async () => await this.sendMatchUpdatedEvent(update)).catch(
      () => {
        this.logger.error('Failed to deliver minRPS match update', update.correlationId);
      },
    );
  }

  private async runMatchOperation<TState, TResult>(
    matchId: string | undefined,
    correlationId: string,
    operation: () => Promise<TState>,
    respond: (state: TState) => Promise<TResult> | TResult,
  ): Promise<TResult> {
    const execute = async (): Promise<TResult> => {
      const activeOperation: { correlationId: string; updates: MinRpsMatchUpdate[] } = {
        correlationId,
        updates: [],
      };
      if (matchId) {
        this.activeMatchOperations.set(matchId, activeOperation);
      }

      let outcome: { success: true; state: TState } | { success: false; error: unknown };
      try {
        outcome = { success: true, state: await operation() };
      } catch (error: unknown) {
        outcome = { success: false, error };
      } finally {
        if (matchId && this.activeMatchOperations.get(matchId) === activeOperation) {
          this.activeMatchOperations.delete(matchId);
        }
      }

      for (const update of activeOperation.updates) {
        await this.sendMatchUpdatedEvent(update);
      }
      if (!outcome.success) {
        throw outcome.error;
      }
      return await respond(outcome.state);
    };

    if (!matchId) {
      return await execute();
    }
    return await this.enqueueMatchOperation(matchId, execute);
  }

  private enqueueMatchOperation<TResult>(matchId: string, operation: () => Promise<TResult>): Promise<TResult> {
    const previous: Promise<void> = this.pendingMatchUpdates.get(matchId) ?? Promise.resolve();
    const current: Promise<TResult> = previous.then(operation, operation);
    const pending: Promise<void> = current.then(
      () => undefined,
      () => undefined,
    );
    this.pendingMatchUpdates.set(matchId, pending);
    void pending.then(() => {
      if (this.pendingMatchUpdates.get(matchId) === pending) {
        this.pendingMatchUpdates.delete(matchId);
      }
    });
    return current;
  }

  private async toAuthorizedAcknowledgement(
    client: MinRpsSocket,
    state: MinRpsMatchState,
    correlationId: string,
    mutationCommitted: boolean,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    return {
      success: true,
      data: await this.toAuthorizedSnapshot(client, state, correlationId, mutationCommitted),
    };
  }

  private async toAuthorizedSnapshot(
    client: MinRpsSocket,
    state: MinRpsMatchState,
    correlationId: string,
    mutationCommitted: boolean,
  ): Promise<MinRpsMatchUpdatedPayload> {
    try {
      await this.socketAuthenticationService.authorizeSocket(client, UserRole.Guest);
    } catch (error: unknown) {
      client.disconnect(true);
      if (mutationCommitted) {
        throw new ConflictException('Snapshot access was revoked after the mutation completed');
      }
      throw error;
    }
    return this.multiplayerService.projectMatchUpdatedPayload(state, client.data.playerId);
  }
}
