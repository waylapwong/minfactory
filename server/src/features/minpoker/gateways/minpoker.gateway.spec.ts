import type { Mocked } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Namespace as SocketIONamespace, Socket } from 'socket.io';
import { MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../mocks/minpoker-socket-authentication.service.mock.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { SocketAuthenticationUpdateCommand } from '../../../core/socket/models/socket-authentication-update.command.js';
import {
  MINPOKER_SERVER_MOCK,
  MINPOKER_SERVER_TO_EMIT_MOCK,
  MINPOKER_SOCKET_COLLECTION,
} from '../mocks/minpoker-server.mock.js';
import { MINPOKER_SOCKET_MOCK } from '../mocks/minpoker-socket.mock.js';
import { MINPOKER_TOURNAMENT_SERVICE_MOCK } from '../mocks/minpoker-tournament.service.mock.js';
import { MINPOKER_ROOM_SYSTEM_MOCK } from '../mocks/minpoker-room.system.mock.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerBetActionCommand } from '../models/commands/minpoker-bet-action.command.js';
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerStartCommand } from '../models/commands/minpoker-start.command.js';
import { MinPokerEvent } from '../models/enums/minpoker-event.enum.js';
import { MinPokerBetAction } from '../models/enums/minpoker-bet-action.enum.js';
import { MinPokerUpdatedEvent } from '../models/events/minpoker-updated.event.js';
import { MinPokerTournamentService } from '../services/minpoker-tournament.service.js';
import { MinPokerSocketAuthenticationService } from '../services/minpoker-socket-authentication.service.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';
import { MinPokerGateway } from './minpoker.gateway.js';

const TEST_CORRELATION_ID: string = '00000000-0000-4000-8000-000000000001';

describe('MinpokerGateway', () => {
  const connectedUser = Object.assign(new MinFactoryUser(), { id: 'user-1', role: UserRole.User });
  let gateway: MinPokerGateway;
  let mockSocket: Mocked<Socket>;
  let mockServer: Mocked<SocketIONamespace>;

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinPokerGateway,
        {
          provide: MinPokerTournamentService,
          useValue: MINPOKER_TOURNAMENT_SERVICE_MOCK,
        },
        {
          provide: MinPokerSocketAuthenticationService,
          useValue: MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK,
        },
        { provide: MinPokerRoomSystem, useValue: MINPOKER_ROOM_SYSTEM_MOCK },
      ],
    }).compile();

    gateway = module.get<MinPokerGateway>(MinPokerGateway);
    mockSocket = MINPOKER_SOCKET_MOCK as any;
    mockServer = MINPOKER_SERVER_MOCK as any;

    mockSocket.data = {};
    mockSocket.handshake.auth = {};
    mockSocket.rooms = new Set([mockSocket.id, 'match-1']);
    MINPOKER_SOCKET_COLLECTION.clear();
    MINPOKER_SOCKET_COLLECTION.set(mockSocket.id, mockSocket as any);
    MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket.mockResolvedValue(connectedUser);
    MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket.mockResolvedValue(connectedUser);

    gateway.server = mockServer;
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  it('publishes timed runout projections through the socket gateway', async () => {
    const event: MinPokerUpdatedEvent = { matchId: 'match-1' } as MinPokerUpdatedEvent;
    const personalizedEvent: MinPokerUpdatedEvent = {
      matchId: 'match-1',
      ownParticipantId: 'player-1',
    } as MinPokerUpdatedEvent;
    MINPOKER_TOURNAMENT_SERVICE_MOCK.toUpdatedEventForSocket.mockResolvedValueOnce(personalizedEvent);

    gateway.afterInit(mockServer);
    const runoutUpdateHandler = MINPOKER_TOURNAMENT_SERVICE_MOCK.setRunoutUpdateHandler.mock.calls[0][0];
    await runoutUpdateHandler(event);

    expect(MINPOKER_ROOM_SYSTEM_MOCK.setNamespace).toHaveBeenCalledWith(mockServer);
    expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.Updated, personalizedEvent);
  });

  describe('handleConnection()', () => {
    it('should emit connected event for authenticated socket', async () => {
      mockSocket.handshake.auth = { token: 'valid-token' };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand.mockReturnValue({});

      await gateway.handleConnection(mockSocket);

      expect(MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket).toHaveBeenCalledWith(mockSocket);
      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand).toHaveBeenCalledWith(mockSocket);
      expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.MatchConnected, {});
    });

    describe('handleBetActionCommand()', () => {
      it('broadcasts the updated recipient projection before acknowledging the action', async () => {
        const command: MinPokerBetActionCommand = {
          action: MinPokerBetAction.Call,
          correlationId: TEST_CORRELATION_ID,
          handId: 'hand-1',
          matchId: 'match-1',
          totalBet: 0,
          turnId: 1,
        };
        const event = { matchId: 'match-1' } as MinPokerUpdatedEvent;
        const personalizedEvent = { matchId: 'match-1', ownParticipantId: 'player-1' } as MinPokerUpdatedEvent;
        MINPOKER_TOURNAMENT_SERVICE_MOCK.handleBetActionCommand.mockResolvedValue(event);
        MINPOKER_TOURNAMENT_SERVICE_MOCK.toUpdatedEventForSocket.mockResolvedValueOnce(personalizedEvent);

        const ack = await gateway.handleBetActionCommand(mockSocket, command);

        expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleBetActionCommand).toHaveBeenCalledWith(mockSocket, command);
        expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.Updated, personalizedEvent);
        expect(ack).toEqual({ success: true });
      });
    });

    it('should disconnect socket when no token is provided', async () => {
      mockSocket.handshake.auth = {};
      MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket.mockRejectedValueOnce(
        new Error('No authorized account'),
      );

      await gateway.handleConnection(mockSocket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand).not.toHaveBeenCalled();
    });

    it('should disconnect socket when authentication fails', async () => {
      mockSocket.handshake.auth = { token: 'invalid-token' };
      MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket.mockRejectedValueOnce(new Error('Invalid token'));

      await gateway.handleConnection(mockSocket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand).not.toHaveBeenCalled();
    });
  });

  describe('handleAuthenticationUpdate()', () => {
    it('should update the token context without replacing the game identity', async () => {
      const command: SocketAuthenticationUpdateCommand = {
        correlationId: TEST_CORRELATION_ID,
        idToken: 'refreshed-token',
      };
      mockSocket.data.playerId = 'user-1';
      await expect(gateway.handleAuthenticationUpdate(mockSocket, command)).resolves.toEqual({ success: true });

      expect(MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK.updateContext).toHaveBeenCalledWith(
        mockSocket,
        'refreshed-token',
      );
    });

    it('delegates authentication updates to the MinPoker session service', async () => {
      const command: SocketAuthenticationUpdateCommand = {
        correlationId: TEST_CORRELATION_ID,
        idToken: 'refreshed-token',
      };
      await expect(gateway.handleAuthenticationUpdate(mockSocket, command)).resolves.toEqual({ success: true });
      expect(MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK.updateContext).toHaveBeenCalledWith(
        mockSocket,
        'refreshed-token',
      );
    });
  });

  describe('handleJoinCommand()', () => {
    it('should handle join command and broadcast updated event to room', async () => {
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleJoinCommand.mockResolvedValue({ matchId: 'match-1' });

      const acknowledgement = await gateway.handleJoinCommand(mockSocket, command);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleJoinCommand).toHaveBeenCalledWith(mockSocket, command);
      expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
      expect(acknowledgement).toEqual({ success: true });
    });

    it('should disconnect sockets whose access was revoked before protected output', async () => {
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleJoinCommand.mockResolvedValue({ matchId: 'match-1' });
      MINPOKER_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket.mockRejectedValueOnce(new ForbiddenException());

      await gateway.handleJoinCommand(mockSocket, command);

      expect(mockSocket.disconnect).toHaveBeenCalledWith(true);
    });
  });

  describe('handleLeaveCommand()', () => {
    it('should handle leave command and broadcast updated event to room', async () => {
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleLeaveCommand.mockReturnValue({ matchId: 'match-1' });

      await gateway.handleLeaveCommand(mockSocket, command);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleLeaveCommand).toHaveBeenCalledWith(mockSocket, command);
      expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
    });

    it('should not broadcast when match was deleted after last participant left', async () => {
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleLeaveCommand.mockReturnValue(null);

      await gateway.handleLeaveCommand(mockSocket, command);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleLeaveCommand).toHaveBeenCalledWith(mockSocket, command);
      expect(mockServer.to).not.toHaveBeenCalled();
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).not.toHaveBeenCalled();
    });
  });

  describe('handleStartCommand()', () => {
    it('starts the tournament and broadcasts the personalized game update', async () => {
      const command: MinPokerStartCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleStartCommand.mockResolvedValueOnce({ matchId: 'match-1' });

      await expect(gateway.handleStartCommand(mockSocket as any, command)).resolves.toEqual({ success: true });

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleStartCommand).toHaveBeenCalledWith(mockSocket, command);
      expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
    });
  });

  describe('handleSeatCommand()', () => {
    it('should handle seat command and broadcast updated event to room', async () => {
      const command: MinPokerSeatCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
        seat: 2,
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleSeatCommand.mockResolvedValue({
        updatedEvent: { matchId: 'match-1' },
      });

      await gateway.handleSeatCommand(mockSocket, command);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleSeatCommand).toHaveBeenCalledWith(mockSocket, command);
      expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).not.toHaveBeenCalledWith(MinPokerEvent.HandDealt, expect.anything());
    });
  });

  describe('handleDisconnect()', () => {
    it('should emit disconnected event to match room', async () => {
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand.mockReturnValue({
        disconnectedEvent: { matchId: 'match-1', playerId: 'user-1' },
        updatedEvent: null,
      });

      await gateway.handleDisconnect(mockSocket);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand).toHaveBeenCalledWith(mockSocket);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.MatchDisconnected, {
        matchId: 'match-1',
        playerId: 'user-1',
      });
    });

    it('should broadcast updated event to room when match still has participants', async () => {
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand.mockReturnValue({
        disconnectedEvent: { matchId: 'match-1', playerId: 'user-1' },
        updatedEvent: { matchId: 'match-1' },
      });

      await gateway.handleDisconnect(mockSocket);

      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(
        MinPokerEvent.MatchDisconnected,
        expect.objectContaining({ playerId: 'user-1' }),
      );
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
    });

    it('should skip disconnect handling when service returns no result', async () => {
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand.mockReturnValue(null);

      await gateway.handleDisconnect(mockSocket);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand).toHaveBeenCalledWith(mockSocket);
      expect(mockServer.emit).not.toHaveBeenCalled();
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).not.toHaveBeenCalled();
    });

    it('should use server.emit when disconnectedEvent has no matchId', async () => {
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand.mockReturnValue({
        disconnectedEvent: { matchId: null, playerId: 'user-1' },
        updatedEvent: null,
      });

      await gateway.handleDisconnect(mockSocket);

      expect(mockServer.emit).toHaveBeenCalledWith(MinPokerEvent.MatchDisconnected, {
        matchId: null,
        playerId: 'user-1',
      });
      expect(mockServer.to).not.toHaveBeenCalledWith(null);
    });
  });
});
