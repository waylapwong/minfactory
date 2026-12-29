import { BadRequestException, ForbiddenException, UseFilters, UseGuards } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Namespace as SocketIONamespace, Socket } from 'socket.io';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { SkipSocketAuthentication } from '../../../core/socket/decorators/skip-socket-authentication.decorator.js';
import { SocketAuthenticationCommand } from '../../../core/socket/enums/socket-authentication-command.enum.js';
import { SocketAckExceptionFilter } from '../../../core/socket/filters/socket-ack-exception.filter.js';
import { SocketAuthenticationGuard } from '../../../core/socket/guards/socket-authentication.guard.js';
import { SocketAuthenticationUpdateCommand } from '../../../core/socket/models/socket-authentication-update.command.js';
import type { SocketAck } from '../../../core/socket/models/socket-ack.js';
import { MinFactorySocketAuthenticationService } from '../../minfactory/services/minfactory-socket-authentication.service.js';
import { Namespace } from '../../../shared/enums/namespace.enum.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerPauseCommand } from '../models/commands/minpoker-pause.command.js';
import { MinPokerResumeCommand } from '../models/commands/minpoker-resume.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerStartCommand } from '../models/commands/minpoker-start.command.js';
import { MinPokerCommand } from '../models/enums/minpoker-command.enum.js';
import { MinPokerEvent } from '../models/enums/minpoker-event.enum.js';
import { MinPokerConnectedEvent } from '../models/events/minpoker-connected.event.js';
import { MinPokerDisconnectedEvent } from '../models/events/minpoker-disconnected.event.js';
import { MinPokerHandDealtEvent } from '../models/events/minpoker-hand-dealt.event.js';
import { MinPokerUpdatedEvent } from '../models/events/minpoker-updated.event.js';
import { MinPokerPlayerIdRepository } from '../repositories/minpoker-player-id.repository.js';
import {
  MinPokerDisconnectResult,
  MinPokerSeatResult,
  MinPokerStartResult,
  MinPokerTournamentService,
} from '../services/minpoker-tournament.service.js';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: Namespace.MinPoker,
})
@UseFilters(new SocketAckExceptionFilter())
@UseGuards(SocketAuthenticationGuard)
export class MinPokerGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger: LoggerService = new LoggerService(MinPokerGateway.name);

  @WebSocketServer()
  public server!: SocketIONamespace;

  constructor(
    private readonly socketAuthenticationService: MinFactorySocketAuthenticationService,
    private readonly playerIdRepository: MinPokerPlayerIdRepository,
    private readonly tournamentService: MinPokerTournamentService,
  ) {}

  @SubscribeMessage(SocketAuthenticationCommand.Update)
  @SkipSocketAuthentication()
  public async handleAuthenticationUpdate(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: SocketAuthenticationUpdateCommand,
  ): Promise<SocketAck> {
    this.assertValidAuthenticationUpdate(command);
    const playerId: string | null = this.playerIdRepository.findOne(clientSocket.id);
    if (!playerId) {
      clientSocket.disconnect(true);
      throw new ForbiddenException('Socket is not bound to a player');
    }

    await this.socketAuthenticationService.updateContext(clientSocket, command.idToken, UserRole.User, playerId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Join)
  public async handleJoinCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerJoinCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Join}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleJoinCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Leave)
  public async handleLeaveCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerLeaveCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Leave}`, command.correlationId);
    const event: MinPokerUpdatedEvent | null = this.tournamentService.handleLeaveCommand(clientSocket, command);
    if (event) {
      await this.sendMatchUpdatedEvent(event, command.correlationId);
    }
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Pause)
  public async handlePauseCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerPauseCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Pause}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handlePauseCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Resume)
  public async handleResumeCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerResumeCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Resume}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleResumeCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Seat)
  public async handleSeatCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerSeatCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Seat}`, command.correlationId);
    const result: MinPokerSeatResult = await this.tournamentService.handleSeatCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(result.updatedEvent, command.correlationId);

    if (result.hands) {
      for (const [playerId, hand] of result.hands) {
        await this.sendHandDealtEvent(playerId, hand, command.correlationId);
      }
    }
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Start)
  public async handleStartCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerStartCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Start}`, command.correlationId);
    const result: MinPokerStartResult = await this.tournamentService.handleStartCommand(clientSocket, command);
    await this.sendMatchUpdatedEvent(result.updatedEvent, command.correlationId);

    if (result.hands) {
      for (const [playerId, hand] of result.hands) {
        await this.sendHandDealtEvent(playerId, hand, command.correlationId);
      }
    }
    return { success: true };
  }

  public async handleConnection(clientSocket: Socket): Promise<void> {
    this.logger.debug('Incoming Command: Connect');
    try {
      const user = await this.socketAuthenticationService.initializeSocket(clientSocket, UserRole.User);
      if (!user) {
        throw new ForbiddenException('A user account is required for MinPoker');
      }
      const event: MinPokerConnectedEvent = this.tournamentService.handleConnectionCommand(clientSocket, user);
      this.sendClientEvent(clientSocket, MinPokerEvent.MatchConnected, event);
    } catch (error: unknown) {
      this.logger.error(
        `MinPoker connection authentication failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      clientSocket.disconnect(true);
      return;
    }
  }

  public async handleDisconnect(clientSocket: Socket): Promise<void> {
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

  private async sendHandDealtEvent(
    playerId: string,
    event: MinPokerHandDealtEvent,
    correlationId: string = '',
  ): Promise<void> {
    const socketId: string | null = this.playerIdRepository.findByPlayerId(playerId);
    if (socketId) {
      const clientSocket: Socket | undefined = this.server.sockets.get(socketId);
      if (!clientSocket || (await this.isSocketAuthorized(clientSocket))) {
        this.server.to(socketId).emit(MinPokerEvent.HandDealt, event);
      }
      this.logger.debug(`Outgoing Event: ${MinPokerEvent.HandDealt} to ${playerId}`, correlationId);
    }
  }

  private async sendMatchUpdatedEvent(event: MinPokerUpdatedEvent, correlationId: string = ''): Promise<void> {
    await this.validateAudience(event.matchId);
    this.server.to(event.matchId).emit(MinPokerEvent.Updated, event);
    this.logger.debug(`Outgoing Event: ${MinPokerEvent.Updated}`, correlationId);
  }

  private async validateAudience(roomName: string | null): Promise<void> {
    const sockets: Iterable<Socket> = this.server.sockets.values();
    for (const clientSocket of sockets) {
      if (roomName && !clientSocket.rooms.has(roomName)) {
        continue;
      }
      await this.isSocketAuthorized(clientSocket);
    }
  }

  private async isSocketAuthorized(clientSocket: Socket): Promise<boolean> {
    try {
      await this.socketAuthenticationService.authorizeSocket(clientSocket, UserRole.User);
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
