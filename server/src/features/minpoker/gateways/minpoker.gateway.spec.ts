import type { Mocked } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Namespace as SocketIONamespace, Socket } from 'socket.io';
import { MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../minfactory/mocks/minfactory-socket-authentication.service.mock.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinFactorySocketAuthenticationService } from '../../minfactory/services/minfactory-socket-authentication.service.js';
import { SocketAuthenticationUpdateCommand } from '../../../core/socket/models/socket-authentication-update.command.js';
import { MINPOKER_PLAYER_ID_REPOSITORY_MOCK } from '../mocks/minpoker-player-id.repository.mock.js';
import {
  MINPOKER_SERVER_MOCK,
  MINPOKER_SERVER_TO_EMIT_MOCK,
  MINPOKER_SOCKET_COLLECTION,
} from '../mocks/minpoker-server.mock.js';
import { MINPOKER_SOCKET_MOCK } from '../mocks/minpoker-socket.mock.js';
import { MINPOKER_TOURNAMENT_SERVICE_MOCK } from '../mocks/minpoker-tournament.service.mock.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerStartCommand } from '../models/commands/minpoker-start.command.js';
import { MinPokerEvent } from '../models/enums/minpoker-event.enum.js';
import { MinPokerPlayerIdRepository } from '../repositories/minpoker-player-id.repository.js';
import { MinPokerTournamentService } from '../services/minpoker-tournament.service.js';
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
          provide: MinPokerPlayerIdRepository,
          useValue: MINPOKER_PLAYER_ID_REPOSITORY_MOCK,
        },
        {
          provide: MinFactorySocketAuthenticationService,
          useValue: MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK,
        },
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
    MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket.mockResolvedValue(connectedUser);
    MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket.mockResolvedValue(connectedUser);

    gateway.server = mockServer;
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('handleConnection()', () => {
    it('should emit connected event for authenticated socket', async () => {
      mockSocket.handshake.auth = { token: 'valid-token' };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand.mockReturnValue({ playerId: 'user-1' });

      await gateway.handleConnection(mockSocket);

      expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket).toHaveBeenCalledWith(
        mockSocket,
        UserRole.User,
      );
      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand).toHaveBeenCalledWith(mockSocket, connectedUser);
      expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.MatchConnected, { playerId: 'user-1' });
    });

    it('should disconnect socket when no token is provided', async () => {
      mockSocket.handshake.auth = {};
      MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket.mockRejectedValueOnce(
        new Error('No authorized account'),
      );

      await gateway.handleConnection(mockSocket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand).not.toHaveBeenCalled();
    });

    it('should disconnect socket when authentication fails', async () => {
      mockSocket.handshake.auth = { token: 'invalid-token' };
      MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket.mockRejectedValueOnce(new Error('Invalid token'));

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
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('user-1');

      await expect(gateway.handleAuthenticationUpdate(mockSocket, command)).resolves.toEqual({ success: true });

      expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.updateContext).toHaveBeenCalledWith(
        mockSocket,
        'refreshed-token',
        UserRole.User,
        'user-1',
      );
      expect(mockSocket.data.playerId).toBe('user-1');
    });

    it('should disconnect when the socket has no existing player identity', async () => {
      const command: SocketAuthenticationUpdateCommand = {
        correlationId: TEST_CORRELATION_ID,
        idToken: 'refreshed-token',
      };
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue(null);

      await expect(gateway.handleAuthenticationUpdate(mockSocket, command)).rejects.toBeInstanceOf(ForbiddenException);

      expect(mockSocket.disconnect).toHaveBeenCalledWith(true);
      expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.updateContext).not.toHaveBeenCalled();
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
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
      expect(acknowledgement).toEqual({ success: true });
    });

    it('should disconnect sockets whose access was revoked before protected output', async () => {
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleJoinCommand.mockResolvedValue({ matchId: 'match-1' });
      MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket.mockRejectedValueOnce(new ForbiddenException());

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
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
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
    it('rejects tournament start in v0.2.0 without broadcasting game events', async () => {
      const command: MinPokerStartCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleStartCommand.mockRejectedValueOnce(
        new ForbiddenException('Tournament start is not available in v0.2.0'),
      );

      await expect(gateway.handleStartCommand(command)).rejects.toBeInstanceOf(ForbiddenException);

      expect(MINPOKER_SERVER_TO_EMIT_MOCK).not.toHaveBeenCalled();
    });
  });

  describe('handleSeatCommand()', () => {
    it('should handle seat command and broadcast updated event to room', async () => {
      const command: MinPokerSeatCommand = {
        avatar: 'woman-1.svg',
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
        playerName: 'Alice',
        seat: 2,
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleSeatCommand.mockResolvedValue({
        updatedEvent: { matchId: 'match-1' },
        hands: null,
      });

      await gateway.handleSeatCommand(mockSocket, command);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleSeatCommand).toHaveBeenCalledWith(mockSocket, command);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
    });

    it('should send HandDealt events to each player when a round starts', async () => {
      const command: MinPokerSeatCommand = {
        avatar: 'woman-1.svg',
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
        playerName: 'Alice',
        seat: 0,
      };
      const hands: Map<string, { hand: string[] }> = new Map([
        ['player-1', { hand: ['Ah', 'Ks'] }],
        ['player-2', { hand: ['2d', '9c'] }],
      ]);
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleSeatCommand.mockResolvedValue({
        updatedEvent: { matchId: 'match-1' },
        hands,
      });
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findByPlayerId.mockReturnValueOnce('socket-1').mockReturnValueOnce('socket-2');
      const playerSocketOne = { disconnect: vi.fn(), emit: vi.fn(), id: 'socket-1', rooms: new Set(['socket-1']) };
      const playerSocketTwo = { disconnect: vi.fn(), emit: vi.fn(), id: 'socket-2', rooms: new Set(['socket-2']) };
      MINPOKER_SOCKET_COLLECTION.set('socket-1', playerSocketOne);
      MINPOKER_SOCKET_COLLECTION.set('socket-2', playerSocketTwo);

      await gateway.handleSeatCommand(mockSocket, command);

      expect(mockServer.to).toHaveBeenCalledWith('socket-1');
      expect(mockServer.to).toHaveBeenCalledWith('socket-2');
      expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket).toHaveBeenCalledWith(
        playerSocketOne,
        UserRole.User,
      );
      expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket).toHaveBeenCalledWith(
        playerSocketTwo,
        UserRole.User,
      );
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.HandDealt, { hand: ['Ah', 'Ks'] });
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.HandDealt, { hand: ['2d', '9c'] });
    });

    it('should not send a private hand to a socket whose access was revoked', async () => {
      const command: MinPokerSeatCommand = {
        avatar: 'woman-1.svg',
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
        playerName: 'Alice',
        seat: 0,
      };
      const privateSocket = { disconnect: vi.fn(), emit: vi.fn(), id: 'socket-1', rooms: new Set(['socket-1']) };
      const hands: Map<string, { hand: string[] }> = new Map([['player-1', { hand: ['Ah', 'Ks'] }]]);
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleSeatCommand.mockResolvedValue({
        updatedEvent: { matchId: 'match-1' },
        hands,
      });
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findByPlayerId.mockReturnValue('socket-1');
      MINPOKER_SOCKET_COLLECTION.set('socket-1', privateSocket);
      MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket
        .mockResolvedValueOnce(connectedUser)
        .mockRejectedValueOnce(new ForbiddenException());

      await gateway.handleSeatCommand(mockSocket, command);

      expect(privateSocket.disconnect).toHaveBeenCalledWith(true);
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).not.toHaveBeenCalledWith(MinPokerEvent.HandDealt, expect.anything());
    });

    it('should not send HandDealt events when no round starts', async () => {
      const command: MinPokerSeatCommand = {
        avatar: 'woman-1.svg',
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
        playerName: 'Alice',
        seat: 0,
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleSeatCommand.mockResolvedValue({
        updatedEvent: { matchId: 'match-1' },
        hands: null,
      });

      await gateway.handleSeatCommand(mockSocket, command);

      expect(MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findByPlayerId).not.toHaveBeenCalled();
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).not.toHaveBeenCalledWith(MinPokerEvent.HandDealt, expect.anything());
    });

    it('should skip HandDealt event when player socket id is not found', async () => {
      const command: MinPokerSeatCommand = {
        avatar: 'woman-1.svg',
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
        playerName: 'Alice',
        seat: 0,
      };
      const hands: Map<string, { hand: string[] }> = new Map([['player-1', { hand: ['Ah', 'Ks'] }]]);
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleSeatCommand.mockResolvedValue({
        updatedEvent: { matchId: 'match-1' },
        hands,
      });
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findByPlayerId.mockReturnValue(null);

      await gateway.handleSeatCommand(mockSocket, command);

      expect(MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findByPlayerId).toHaveBeenCalledWith('player-1');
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
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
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
