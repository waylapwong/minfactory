import { BadRequestException, UseFilters, UseGuards } from '@nestjs/common';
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
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload.js';
import type { MinRpsSocket } from '../models/minrps-socket-data.js';
import { MinRpsMultiplayerService } from '../services/minrps-multiplayer.service.js';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: Namespace.MinRps,
})
@UseFilters(new SocketAckExceptionFilter())
@UseGuards(SocketAuthenticationGuard)
export class MinRpsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger: LoggerService = new LoggerService(MinRpsGateway.name);

  @WebSocketServer()
  public server!: Server;

  constructor(
    private readonly multiplayerService: MinRpsMultiplayerService,
    private readonly socketAuthenticationService: MinFactorySocketAuthenticationService,
  ) {
    this.multiplayerService.setMatchUpdateHandler((payload: MinRpsMatchUpdatedPayload) =>
      this.sendMatchUpdatedEvent(payload),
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
      const snapshot: MinRpsMatchUpdatedPayload = await this.multiplayerService.joinMatch(client, command);
      return {
        success: true,
        data: this.multiplayerService.projectMatchUpdatedPayload(snapshot, client.data.playerId),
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
    const snapshot: MinRpsMatchUpdatedPayload = await this.multiplayerService.playMatch(client, command);
    return {
      success: true,
      data: this.multiplayerService.projectMatchUpdatedPayload(snapshot, client.data.playerId),
    };
  }

  @SubscribeMessage(MinRpsMatchCommand.Seat)
  public async handleSeatCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchSeatPayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Seat}`, command.correlationId);
    const snapshot: MinRpsMatchUpdatedPayload = await this.multiplayerService.seatPlayer(client, command);
    return {
      success: true,
      data: this.multiplayerService.projectMatchUpdatedPayload(snapshot, client.data.playerId),
    };
  }

  @SubscribeMessage(MinRpsMatchCommand.Release)
  public async handleReleaseCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchReleasePayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Release}`, command.correlationId);
    const snapshot: MinRpsMatchUpdatedPayload = await this.multiplayerService.releasePlayer(client, command);
    return {
      success: true,
      data: this.multiplayerService.projectMatchUpdatedPayload(snapshot, client.data.playerId),
    };
  }

  @SubscribeMessage(MinRpsMatchCommand.Sync)
  public async handleSyncCommand(
    @ConnectedSocket() client: MinRpsSocket,
    @MessageBody() command: MinRpsMatchSyncPayload,
  ): Promise<SocketAck<MinRpsMatchUpdatedPayload>> {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Sync}`, command.correlationId);
    const snapshot: MinRpsMatchUpdatedPayload = await this.multiplayerService.syncMatch(client, command);
    return { success: true, data: snapshot };
  }

  public async handleConnection(client: MinRpsSocket): Promise<void> {
    this.logger.debug('Incoming Command: Connect');
    try {
      await this.socketAuthenticationService.initializeSocket(client, UserRole.Guest);
    } catch (error: unknown) {
      this.logger.warn(
        `MinRps connection authentication failed: ${error instanceof Error ? error.message : String(error)}`,
      );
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
    const event: MinRpsMatchUpdatedPayload | null = await this.multiplayerService.handleDisconnect(client);
    if (event) {
      this.logger.debug(`Updated match ${event.matchId} after disconnect`);
    } else {
      this.logger.debug('No event to send on disconnect');
    }
  }

  private async sendMatchUpdatedEvent(payload: MinRpsMatchUpdatedPayload, correlationId: string = ''): Promise<void> {
    const sockets = await this.server.in(payload.matchId).fetchSockets();
    for (const socket of sockets) {
      socket.emit(
        MinRpsMatchEvent.Updated,
        this.multiplayerService.projectMatchUpdatedPayload(payload, socket.data.playerId),
      );
    }
    this.logger.debug(`Outgoing Event: ${MinRpsMatchEvent.Updated}`, correlationId);
  }
}
