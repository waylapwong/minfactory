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
import { Server, Socket } from 'socket.io';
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
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchConnectedPayload } from '../models/payloads/minrps-match-connected.payload.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import type { MinRpsMatchLeavePayload } from '../models/payloads/minrps-match-leave.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload.js';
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
  ) {}

  @SubscribeMessage(SocketAuthenticationCommand.Update)
  @SkipSocketAuthentication()
  public async handleAuthenticationUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() command: SocketAuthenticationUpdateCommand,
  ): Promise<SocketAck> {
    this.assertValidAuthenticationUpdate(command);
    await this.socketAuthenticationService.updateContext(client, command.idToken, UserRole.Guest);
    return { success: true };
  }

  @SubscribeMessage(MinRpsMatchCommand.Join)
  public handleJoinCommand(
    @ConnectedSocket() client: Socket,
    @MessageBody() command: MinRpsMatchJoinPayload,
  ): SocketAck {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Join}`, command.correlationId);
    const event: MinRpsMatchUpdatedPayload = this.multiplayerService.joinMatch(client, command);
    this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinRpsMatchCommand.Leave)
  public handleLeaveCommand(
    @ConnectedSocket() client: Socket,
    @MessageBody() command: MinRpsMatchLeavePayload,
  ): SocketAck {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Leave}`, command.correlationId);
    const event: MinRpsMatchUpdatedPayload = this.multiplayerService.leaveMatch(client, command);
    this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinRpsMatchCommand.Play)
  public handlePlayCommand(
    @ConnectedSocket() client: Socket,
    @MessageBody() command: MinRpsMatchPlayPayload,
  ): SocketAck {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Play}`, command.correlationId);
    const event: MinRpsMatchUpdatedPayload = this.multiplayerService.playMatch(command);

    const bothPlayed = event.player1Move !== MinRpsMove.None && event.player2Move !== MinRpsMove.None;
    if (bothPlayed) {
      this.sendMatchUpdatedEvent(event, command.correlationId);
      setTimeout(() => {
        const resetEvent: MinRpsMatchUpdatedPayload = this.multiplayerService.resetMatch(command.matchId);
        this.sendMatchUpdatedEvent(resetEvent, command.correlationId);
      }, 3000);
    } else {
      client.emit(MinRpsMatchEvent.Updated, event);
      const maskedEvent = { ...event };
      if (command.playerId === event.player1Id) {
        maskedEvent.player1Move = MinRpsMove.None;
      } else {
        maskedEvent.player2Move = MinRpsMove.None;
      }
      this.server.to(event.matchId).except(client.id).emit(MinRpsMatchEvent.Updated, maskedEvent);
    }
    return { success: true };
  }

  @SubscribeMessage(MinRpsMatchCommand.Seat)
  public handleSeatCommand(@MessageBody() command: MinRpsMatchSeatPayload): SocketAck {
    this.logger.debug(`Incoming Command: ${MinRpsMatchCommand.Seat}`, command.correlationId);
    const event: MinRpsMatchUpdatedPayload = this.multiplayerService.seatPlayer(command);
    this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  public async handleConnection(client: Socket): Promise<void> {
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
    const event: MinRpsMatchConnectedPayload = this.multiplayerService.handleConnection(client);
    this.sendClientEvent(client, MinRpsMatchEvent.Connected, event);
  }

  private assertValidAuthenticationUpdate(command: SocketAuthenticationUpdateCommand): void {
    if (
      !Object.prototype.hasOwnProperty.call(command, 'idToken') ||
      (command.idToken !== null && (typeof command.idToken !== 'string' || command.idToken.length === 0))
    ) {
      throw new BadRequestException('idToken must be a non-empty string or null');
    }
  }

  public handleDisconnect(client: Socket): void {
    this.logger.debug('Incoming Command: Disconnect');
    const event: MinRpsMatchUpdatedPayload | null = this.multiplayerService.handleDisconnect(client);
    if (event) {
      this.sendMatchUpdatedEvent(event);
    } else {
      this.logger.debug('No event to send on disconnect');
    }
  }

  private sendClientEvent(client: Socket, event: MinRpsMatchEvent, payload: unknown): void {
    client.emit(event, payload);
    this.logger.debug(`Outgoing Event: ${event}`);
  }

  private sendMatchUpdatedEvent(payload: MinRpsMatchUpdatedPayload, correlationId: string = ''): void {
    this.server.to(payload.matchId).emit(MinRpsMatchEvent.Updated, payload);
    this.logger.debug(`Outgoing Event: ${MinRpsMatchEvent.Updated}`, correlationId);
  }
}
