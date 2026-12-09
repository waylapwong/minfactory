import type { Mocked } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { AUTHENTICATION_SERVICE_MOCK } from '../../../core/authentication/mocks/authentication.service.mock.js';
import { AuthenticationService } from '../../../core/authentication/services/authentication.service.js';
import { MINFACTORY_USER_SERVICE_MOCK } from '../../minfactory/mocks/minfactory-user.service.mock.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinFactoryUserService } from '../../minfactory/services/minfactory-user.service.js';
import { MINPOKER_PLAYER_ID_REPOSITORY_MOCK } from '../mocks/minpoker-player-id.repository.mock.js';
import { MINPOKER_SERVER_MOCK, MINPOKER_SERVER_TO_EMIT_MOCK } from '../mocks/minpoker-server.mock.js';
import { MINPOKER_SOCKET_MOCK } from '../mocks/minpoker-socket.mock.js';
import { MINPOKER_TOURNAMENT_SERVICE_MOCK } from '../mocks/minpoker-tournament.service.mock.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerEvent } from '../models/enums/minpoker-event.enum.js';
import { MinPokerPlayerIdRepository } from '../repositories/minpoker-player-id.repository.js';
import { MinPokerTournamentService } from '../services/minpoker-tournament.service.js';
import { MinPokerGateway } from './minpoker.gateway.js';

const TEST_CORRELATION_ID: string = '00000000-0000-4000-8000-000000000001';

describe('MinpokerGateway', () => {
  let gateway: MinPokerGateway;
  let mockSocket: Mocked<Socket>;
  let mockServer: Mocked<Server>;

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
          provide: AuthenticationService,
          useValue: AUTHENTICATION_SERVICE_MOCK,
        },
        {
          provide: MinFactoryUserService,
          useValue: MINFACTORY_USER_SERVICE_MOCK,
        },
      ],
    }).compile();

    gateway = module.get<MinPokerGateway>(MinPokerGateway);
    mockSocket = MINPOKER_SOCKET_MOCK as any;
    mockServer = MINPOKER_SERVER_MOCK as any;

    mockSocket.data = {};
    mockSocket.handshake.auth = {};

    gateway.server = mockServer;
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('handleConnection()', () => {
    it('should emit connected event for authenticated socket', async () => {
      mockSocket.handshake.auth = { token: 'valid-token' };
      AUTHENTICATION_SERVICE_MOCK.verifyIdToken.mockResolvedValue({ uid: 'firebase-uid' });
      const user = Object.assign(new MinFactoryUser(), { id: 'user-1', role: UserRole.User });
      MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockResolvedValue(user);
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand.mockReturnValue({ playerId: 'user-1' });

      await gateway.handleConnection(mockSocket);

      expect(AUTHENTICATION_SERVICE_MOCK.verifyIdToken).toHaveBeenCalledWith('valid-token');
      expect(MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid).toHaveBeenCalledWith('firebase-uid', '');
      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand).toHaveBeenCalledWith(mockSocket, user);
      expect(mockSocket.emit).toHaveBeenCalledWith(MinPokerEvent.MatchConnected, { playerId: 'user-1' });
    });

    it('should disconnect socket when no token is provided', async () => {
      mockSocket.handshake.auth = {};

      await gateway.handleConnection(mockSocket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand).not.toHaveBeenCalled();
    });

    it('should disconnect socket when authentication fails', async () => {
      mockSocket.handshake.auth = { token: 'invalid-token' };
      AUTHENTICATION_SERVICE_MOCK.verifyIdToken.mockRejectedValue(new Error('Invalid token'));

      await gateway.handleConnection(mockSocket);

      expect(mockSocket.disconnect).toHaveBeenCalled();
      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleConnectionCommand).not.toHaveBeenCalled();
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
  });

  describe('handleLeaveCommand()', () => {
    it('should handle leave command and broadcast updated event to room', () => {
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleLeaveCommand.mockReturnValue({ matchId: 'match-1' });

      gateway.handleLeaveCommand(mockSocket, command);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleLeaveCommand).toHaveBeenCalledWith(mockSocket, command);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
    });

    it('should not broadcast when match was deleted after last participant left', () => {
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'user-1',
      };
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleLeaveCommand.mockReturnValue(null);

      gateway.handleLeaveCommand(mockSocket, command);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleLeaveCommand).toHaveBeenCalledWith(mockSocket, command);
      expect(mockServer.to).not.toHaveBeenCalled();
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

      await gateway.handleSeatCommand(mockSocket, command);

      expect(mockServer.to).toHaveBeenCalledWith('socket-1');
      expect(mockServer.to).toHaveBeenCalledWith('socket-2');
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.HandDealt, { hand: ['Ah', 'Ks'] });
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.HandDealt, { hand: ['2d', '9c'] });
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
    it('should emit disconnected event to match room', () => {
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand.mockReturnValue({
        disconnectedEvent: { matchId: 'match-1', playerId: 'user-1' },
        updatedEvent: null,
      });

      gateway.handleDisconnect(mockSocket);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand).toHaveBeenCalledWith(mockSocket);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.MatchDisconnected, {
        matchId: 'match-1',
        playerId: 'user-1',
      });
    });

    it('should broadcast updated event to room when match still has participants', () => {
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand.mockReturnValue({
        disconnectedEvent: { matchId: 'match-1', playerId: 'user-1' },
        updatedEvent: { matchId: 'match-1' },
      });

      gateway.handleDisconnect(mockSocket);

      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(
        MinPokerEvent.MatchDisconnected,
        expect.objectContaining({ playerId: 'user-1' }),
      );
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).toHaveBeenCalledWith(MinPokerEvent.Updated, { matchId: 'match-1' });
    });

    it('should skip disconnect handling when service returns no result', () => {
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand.mockReturnValue(null);

      gateway.handleDisconnect(mockSocket);

      expect(MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand).toHaveBeenCalledWith(mockSocket);
      expect(mockServer.emit).not.toHaveBeenCalled();
      expect(MINPOKER_SERVER_TO_EMIT_MOCK).not.toHaveBeenCalled();
    });

    it('should use server.emit when disconnectedEvent has no matchId', () => {
      MINPOKER_TOURNAMENT_SERVICE_MOCK.handleDisconnectCommand.mockReturnValue({
        disconnectedEvent: { matchId: null, playerId: 'user-1' },
        updatedEvent: null,
      });

      gateway.handleDisconnect(mockSocket);

      expect(mockServer.emit).toHaveBeenCalledWith(MinPokerEvent.MatchDisconnected, {
        matchId: null,
        playerId: 'user-1',
      });
      expect(mockServer.to).not.toHaveBeenCalledWith(null);
    });
  });
});
