import { BadRequestException, ForbiddenException, UseFilters, UseGuards } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Namespace as SocketIONamespace, Socket } from 'socket.io';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { SkipSocketAuthentication } from '../../../core/socket/decorators/skip-socket-authentication.decorator.js';
import { SocketAuthenticationCommand } from '../../../core/socket/enums/socket-authentication-command.enum.js';
import { SocketAckExceptionFilter } from '../../../core/socket/filters/socket-ack-exception.filter.js';
import { SocketAuthenticationUpdateCommand } from '../../../core/socket/models/socket-authentication-update.command.js';
import type { SocketAck } from '../../../core/socket/models/socket-ack.js';
import { Namespace } from '../../../shared/enums/namespace.enum.js';
import { MinFactoryOriginPolicy } from '../../../shared/policies/minfactory-origin.policy.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerBetActionCommand } from '../models/commands/minpoker-bet-action.command.js';
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerManageParticipantCommand } from '../models/commands/minpoker-manage-participant.command.js';
import { MinPokerPauseCommand } from '../models/commands/minpoker-pause.command.js';
import { MinPokerResumeCommand } from '../models/commands/minpoker-resume.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerStartCommand } from '../models/commands/minpoker-start.command.js';
import { MinPokerSyncCommand } from '../models/commands/minpoker-sync.command.js';
import { MinPokerCommand } from '../models/enums/minpoker-command.enum.js';
import { MinPokerEvent } from '../models/enums/minpoker-event.enum.js';
import { MinPokerConnectedEvent } from '../models/events/minpoker-connected.event.js';
import { MinPokerDisconnectedEvent } from '../models/events/minpoker-disconnected.event.js';
import { MinPokerUpdatedEvent } from '../models/events/minpoker-updated.event.js';
import type { MinPokerSocket } from '../models/minpoker-socket-data.js';
import {
  MinPokerDisconnectResult,
  MinPokerSeatResult,
  MinPokerTournamentService,
} from '../services/minpoker-tournament.service.js';
import { MinPokerSocketAuthenticationService } from '../services/minpoker-socket-authentication.service.js';
import { MinPokerSocketAuthenticationGuard } from './minpoker-socket-authentication.guard.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';

@WebSocketGateway({
  cors: {
    credentials: true,
    origin: (origin, callback) => {
      try {
        callback(null, Boolean(origin && MinFactoryOriginPolicy.getAllowedOrigins().includes(origin)));
      } catch (error: unknown) {
        callback(error instanceof Error ? error : new Error(String(error)));
      }
    },
  },
  namespace: Namespace.MinPoker,
})
@UseFilters(new SocketAckExceptionFilter())
@UseGuards(MinPokerSocketAuthenticationGuard)
export class MinPokerGateway implements OnGatewayConnection, OnGatewayDisconnect, OnGatewayInit<SocketIONamespace> {
  private readonly logger: LoggerService = new LoggerService(MinPokerGateway.name);

  @WebSocketServer()
  public server!: SocketIONamespace;

  constructor(
    private readonly socketAuthenticationService: MinPokerSocketAuthenticationService,
    private readonly tournamentService: MinPokerTournamentService,
    private readonly roomSystem: MinPokerRoomSystem,
  ) {}

  public afterInit(server: SocketIONamespace): void {
    this.roomSystem.setNamespace(server);
    this.tournamentService.setRunoutUpdateHandler((event: MinPokerUpdatedEvent) => this.sendMatchUpdatedEvent(event));
  }

  @SubscribeMessage(SocketAuthenticationCommand.Update)
  @SkipSocketAuthentication()
  public async handleAuthenticationUpdate(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: SocketAuthenticationUpdateCommand,
  ): Promise<SocketAck> {
    this.assertValidAuthenticationUpdate(command);
    await this.socketAuthenticationService.updateContext(clientSocket, command.idToken);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Join)
  public async handleJoinCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerJoinCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Join}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleJoinCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.BetAction)
  public async handleBetActionCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerBetActionCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.BetAction}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleBetActionCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Leave)
  public async handleLeaveCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerLeaveCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Leave}`, command.correlationId);
    const event: MinPokerUpdatedEvent | null = await this.tournamentService.handleLeaveCommand(clientSocket, command);
    if (event) {
      await this.sendMatchUpdatedEvent(event, command.correlationId);
    }
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.ManageParticipant)
  public async handleManageParticipantCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerManageParticipantCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.ManageParticipant}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleManageParticipantCommand(
      clientSocket,
      command,
    );
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Pause)
  public async handlePauseCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerPauseCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Pause}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handlePauseCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Resume)
  public async handleResumeCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerResumeCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Resume}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleResumeCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Seat)
  public async handleSeatCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerSeatCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Seat}`, command.correlationId);
    const result: MinPokerSeatResult = await this.tournamentService.handleSeatCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(result.updatedEvent, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Sync)
  public async handleSyncCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerSyncCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Sync}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleSyncCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Start)
  public async handleStartCommand(
    @ConnectedSocket() clientSocket: MinPokerSocket,
    @MessageBody() command: MinPokerStartCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Start}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleStartCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  public async handleConnection(clientSocket: MinPokerSocket): Promise<void> {
    this.logger.debug('Incoming Command: Connect');
    try {
      await this.socketAuthenticationService.initializeSocket(clientSocket);
      const event: MinPokerConnectedEvent = this.tournamentService.handleConnectionCommand(clientSocket);
      this.sendClientEvent(clientSocket, MinPokerEvent.MatchConnected, event);
    } catch (error: unknown) {
      this.logger.error(
        `MinPoker connection authentication failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      clientSocket.disconnect(true);
      return;
    }
  }

  public async handleDisconnect(clientSocket: MinPokerSocket): Promise<void> {
    this.logger.debug('Incoming Command: Disconnect');
    const result: MinPokerDisconnectResult | null = this.tournamentService.handleDisconnectCommand(clientSocket);
    if (!result) {
      this.logger.debug(`No playerId on disconnected socket: ${clientSocket.id}`);
      return;
    }
    await this.sendDisconnectedEvent(result.disconnectedEvent);
    if (result.updatedEvent) {
      await this.sendMatchUpdatedEvent(result.updatedEvent);
    }
  }

  private sendClientEvent(clientSocket: Socket, eventName: MinPokerEvent, event: unknown): void {
    clientSocket.emit(eventName, event);
    this.logger.debug(`Outgoing Event: ${eventName} ${JSON.stringify(event)}`);
  }

  private async sendDisconnectedEvent(event: MinPokerDisconnectedEvent): Promise<void> {
    await this.validateAudience(event.matchId);
    if (event.matchId) {
      this.server.to(event.matchId).emit(MinPokerEvent.MatchDisconnected, event);
    } else {
      this.server.emit(MinPokerEvent.MatchDisconnected, event);
    }
    this.logger.debug(`Outgoing Event: ${MinPokerEvent.MatchDisconnected} ${JSON.stringify(event)}`);
  }

  private async sendMatchUpdatedEvent(event: MinPokerUpdatedEvent, correlationId: string = ''): Promise<void> {
    await this.validateAudience(event.matchId);
    for (const clientSocket of this.server.sockets.values()) {
      if (!clientSocket.rooms.has(event.matchId) || !(await this.isSocketAuthorized(clientSocket as MinPokerSocket))) {
        continue;
      }

      const personalizedEvent: MinPokerUpdatedEvent = await this.tournamentService.toUpdatedEventForSocket(
        event.matchId,
        clientSocket as MinPokerSocket,
      );
      clientSocket.emit(MinPokerEvent.Updated, personalizedEvent);
    }
    this.logger.debug(`Outgoing Event: ${MinPokerEvent.Updated}`, correlationId);
  }

  private async validateAudience(roomName: string | null): Promise<void> {
    const sockets: Iterable<Socket> = this.server.sockets.values();
    for (const clientSocket of sockets) {
      if (roomName && !clientSocket.rooms.has(roomName)) {
        continue;
      }
      await this.isSocketAuthorized(clientSocket as MinPokerSocket);
    }
  }

  private async isSocketAuthorized(clientSocket: MinPokerSocket): Promise<boolean> {
    try {
      await this.socketAuthenticationService.authorizeSocket(clientSocket);
      return true;
    } catch (error: unknown) {
      this.logger.warn(`Disconnecting socket with unavailable access before protected output: ${clientSocket.id}`);
      clientSocket.disconnect(true);
      if (!(error instanceof Error)) {
        this.logger.error('Socket authorization failed with a non-error value');
      }
      return false;
    }
  }

  private assertValidAuthenticationUpdate(command: SocketAuthenticationUpdateCommand): void {
    if (
      !Object.prototype.hasOwnProperty.call(command, 'idToken') ||
      (command.idToken !== null && (typeof command.idToken !== 'string' || command.idToken.length === 0))
    ) {
      throw new BadRequestException('idToken must be a non-empty string or null');
    }
  }
}
