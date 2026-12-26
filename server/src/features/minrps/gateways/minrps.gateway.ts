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
  private pendingMatchUpdates: Promise<void> = Promise.resolve();
  private hasMatchUpdateFailure: boolean = false;
  private matchUpdateFailure: unknown;
  private readonly matchUpdatesSubscription: Subscription;

  @WebSocketServer()
  public server!: Server;

  constructor(
    private readonly multiplayerService: MinRpsMultiplayerService,
    private readonly socketAuthenticationService: MinFactorySocketAuthenticationService,
  ) {
    this.matchUpdatesSubscription = this.multiplayerService.matchUpdates$.subscribe((update: MinRpsMatchUpdate) => {
      this.pendingMatchUpdates = this.pendingMatchUpdates
        .then(
          async () => await this.sendMatchUpdatedEvent(update),
          async () => await this.sendMatchUpdatedEvent(update),
        )
        .catch((error: unknown) => {
          this.hasMatchUpdateFailure = true;
          this.matchUpdateFailure = error;
          this.logger.error('Failed to deliver minRPS match update', update.correlationId);
        });
    });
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
      const snapshot: MinRpsMatchState = await this.multiplayerService.joinMatch(client, command);
      await this.flushPendingMatchUpdates();
      return {
        success: true,
        data: await this.toAuthorizedSnapshot(client, snapshot, command.correlationId, true),
      };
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
    const snapshot: MinRpsMatchState = await this.multiplayerService.playMatch(client, command);
    await this.flushPendingMatchUpdates();
    return {
      success: true,
      data: await this.toAuthorizedSnapshot(client, snapshot, command.correlationId, true),
    };
  }

  @SubscribeMessage(MinRpsMatchCommand.Seat)
  public async handleSeatCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchSeatPayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Seat}`, command.correlationId);
    const snapshot: MinRpsMatchState = await this.multiplayerService.seatPlayer(client, command);
    await this.flushPendingMatchUpdates();
    return {
      success: true,
      data: await this.toAuthorizedSnapshot(client, snapshot, command.correlationId, true),
    };
  }

  @SubscribeMessage(MinRpsMatchCommand.Release)
  public async handleReleaseCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchReleasePayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Release}`, command.correlationId);
    const snapshot: MinRpsMatchState = await this.multiplayerService.releasePlayer(client, command);
    await this.flushPendingMatchUpdates();
    return {
      success: true,
      data: await this.toAuthorizedSnapshot(client, snapshot, command.correlationId, true),
    };
  }

  @SubscribeMessage(MinRpsMatchCommand.Sync)
  public async handleSyncCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchSyncPayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Sync}`, command.correlationId);
    const snapshot: MinRpsMatchState = await this.multiplayerService.syncMatch(client, command);
    await this.flushPendingMatchUpdates();
    return {
      success: true,
      data: await this.toAuthorizedSnapshot(client, snapshot, command.correlationId, false),
    };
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
    await this.multiplayerService.handleDisconnect(client);
    await this.flushPendingMatchUpdates();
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

  private async flushPendingMatchUpdates(): Promise<void> {
    await this.pendingMatchUpdates;
    if (this.hasMatchUpdateFailure) {
      const error: unknown = this.matchUpdateFailure;
      this.hasMatchUpdateFailure = false;
      this.matchUpdateFailure = undefined;
      throw error;
    }
  }
}
