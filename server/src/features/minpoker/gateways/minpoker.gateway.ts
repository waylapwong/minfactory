import { UseFilters } from '@nestjs/common';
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
import { AuthenticationService } from '../../../core/authentication/services/authentication.service.js';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { SocketAckExceptionFilter } from '../../../core/socket/filters/socket-ack-exception.filter.js';
import type { SocketAck } from '../../../core/socket/models/socket-ack.js';
import { MinFactoryUserService } from '../../minfactory/services/minfactory-user.service.js';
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
import { DecodedIdToken } from 'firebase-admin/auth';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: Namespace.MinPoker,
})
@UseFilters(new SocketAckExceptionFilter())
export class MinPokerGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger: LoggerService = new LoggerService(MinPokerGateway.name);

  @WebSocketServer()
  public server!: Server;

  constructor(
    private readonly authenticationService: AuthenticationService,
    private readonly userService: MinFactoryUserService,
    private readonly playerIdRepository: MinPokerPlayerIdRepository,
    private readonly tournamentService: MinPokerTournamentService,
  ) {}

  @SubscribeMessage(MinPokerCommand.Join)
  public async handleJoinCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerJoinCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Join}`, command.correlationId);
    const event: MinPokerUpdatedEvent = await this.tournamentService.handleJoinCommand(clientSocket, command);
    this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Leave)
  public handleLeaveCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerLeaveCommand,
  ): SocketAck {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Leave}`, command.correlationId);
    const event: MinPokerUpdatedEvent | null = this.tournamentService.handleLeaveCommand(clientSocket, command);
    if (event) {
      this.sendMatchUpdatedEvent(event, command.correlationId);
    }
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Pause)
  public handlePauseCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerPauseCommand,
  ): SocketAck {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Pause}`, command.correlationId);
    const event: MinPokerUpdatedEvent = this.tournamentService.handlePauseCommand(clientSocket, command);
    this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Resume)
  public handleResumeCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerResumeCommand,
  ): SocketAck {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Resume}`, command.correlationId);
    const event: MinPokerUpdatedEvent = this.tournamentService.handleResumeCommand(clientSocket, command);
    this.sendMatchUpdatedEvent(event, command.correlationId);
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Seat)
  public async handleSeatCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerSeatCommand,
  ): Promise<SocketAck> {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Seat}`, command.correlationId);
    const result: MinPokerSeatResult = await this.tournamentService.handleSeatCommand(clientSocket, command);
    this.sendMatchUpdatedEvent(result.updatedEvent, command.correlationId);

    if (result.hands) {
      for (const [playerId, hand] of result.hands) {
        this.sendHandDealtEvent(playerId, hand, command.correlationId);
      }
    }
    return { success: true };
  }

  @SubscribeMessage(MinPokerCommand.Start)
  public handleStartCommand(
    @ConnectedSocket() clientSocket: Socket,
    @MessageBody() command: MinPokerStartCommand,
  ): SocketAck {
    this.logger.debug(`Incoming Command: ${MinPokerCommand.Start}`, command.correlationId);
    const result: MinPokerStartResult = this.tournamentService.handleStartCommand(clientSocket, command);
    this.sendMatchUpdatedEvent(result.updatedEvent, command.correlationId);

    if (result.hands) {
      for (const [playerId, hand] of result.hands) {
        this.sendHandDealtEvent(playerId, hand, command.correlationId);
      }
    }
    return { success: true };
  }

  public async handleConnection(clientSocket: Socket): Promise<void> {
    this.logger.debug('Incoming Command: Connect');
    try {
      const firebaseIdToken: string | undefined = clientSocket.handshake.auth?.token;
      if (!firebaseIdToken) {
        clientSocket.disconnect();
        return;
      }
      const decodedFirebaseIdToken: DecodedIdToken = await this.authenticationService.verifyIdToken(firebaseIdToken);
      const user = await this.userService.findByFirebaseUid(decodedFirebaseIdToken.uid, '');
      const event: MinPokerConnectedEvent = this.tournamentService.handleConnectionCommand(clientSocket, user);
      this.sendClientEvent(clientSocket, MinPokerEvent.MatchConnected, event);
    } catch (error: unknown) {
      this.logger.error(
        `MinPoker connection authentication failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      clientSocket.disconnect();
      return;
    }
  }

  public handleDisconnect(clientSocket: Socket): void {
    this.logger.debug('Incoming Command: Disconnect');
    const result: MinPokerDisconnectResult | null = this.tournamentService.handleDisconnectCommand(clientSocket);
    if (!result) {
      this.logger.debug(`No playerId on disconnected socket: ${clientSocket.id}`);
      return;
    }
    this.sendDisconnectedEvent(result.disconnectedEvent);
    if (result.updatedEvent) {
      this.sendMatchUpdatedEvent(result.updatedEvent);
    }
  }

  private sendClientEvent(clientSocket: Socket, eventName: MinPokerEvent, event: unknown): void {
    clientSocket.emit(eventName, event);
    this.logger.debug(`Outgoing Event: ${eventName} ${JSON.stringify(event)}`);
  }

  private sendDisconnectedEvent(event: MinPokerDisconnectedEvent): void {
    if (event.matchId) {
      this.server.to(event.matchId).emit(MinPokerEvent.MatchDisconnected, event);
    } else {
      this.server.emit(MinPokerEvent.MatchDisconnected, event);
    }
    this.logger.debug(`Outgoing Event: ${MinPokerEvent.MatchDisconnected} ${JSON.stringify(event)}`);
  }

  private sendHandDealtEvent(playerId: string, event: MinPokerHandDealtEvent, correlationId: string = ''): void {
    const socketId: string | null = this.playerIdRepository.findByPlayerId(playerId);
    if (socketId) {
      this.server.to(socketId).emit(MinPokerEvent.HandDealt, event);
      this.logger.debug(`Outgoing Event: ${MinPokerEvent.HandDealt} to ${playerId}`, correlationId);
    }
  }

  private sendMatchUpdatedEvent(event: MinPokerUpdatedEvent, correlationId: string = ''): void {
    this.server.to(event.matchId).emit(MinPokerEvent.Updated, event);
    this.logger.debug(`Outgoing Event: ${MinPokerEvent.Updated}`, correlationId);
  }
}
