import type { Mocked } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchLeavePayload } from '../models/payloads/minrps-match-leave.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../minfactory/mocks/minfactory-socket-authentication.service.mock.js';
import { MinFactorySocketAuthenticationService } from '../../minfactory/services/minfactory-socket-authentication.service.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinRpsMultiplayerService } from '../services/minrps-multiplayer.service.js';
import { MINRPS_MULTIPLAYER_SERVICE_MOCK } from '../mocks/minrps-multiplayer.service.mock.js';
import {
  MINRPS_SERVER_MOCK,
  MINRPS_SERVER_TO_EXCEPT_EMIT_MOCK,
  MINRPS_SERVER_TO_EXCEPT_MOCK,
} from '../mocks/minrps-server.mock.js';
import { MINRPS_SOCKET_MOCK } from '../mocks/minrps-socket.mock.js';
import { MinRpsGateway } from './minrps.gateway.js';

const TEST_CORRELATION_ID: string = '00000000-0000-4000-8000-000000000001';

describe('MinRpsGateway', () => {
  let gateway: MinRpsGateway;
  let mockSocket: Mocked<Socket>;
  let mockServer: Mocked<Server>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinRpsGateway,
        {
          provide: MinRpsMultiplayerService,
          useValue: MINRPS_MULTIPLAYER_SERVICE_MOCK,
        },
        {
          provide: MinFactorySocketAuthenticationService,
          useValue: MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK,
        },
      ],
    }).compile();

    gateway = module.get<MinRpsGateway>(MinRpsGateway);

    mockSocket = MINRPS_SOCKET_MOCK as any;
    mockServer = MINRPS_SERVER_MOCK as any;

    gateway.server = mockServer;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });

  describe('handleConnection', () => {
    it('should validate the guest-capable context before sending Connected', async () => {
      const playerId = 'test-player-id';
      MINRPS_MULTIPLAYER_SERVICE_MOCK.handleConnection.mockReturnValue({
        playerId,
      } as any);

      await gateway.handleConnection(mockSocket);

      expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket).toHaveBeenCalledWith(
        mockSocket,
        UserRole.Guest,
      );
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.handleConnection).toHaveBeenCalledWith(mockSocket);
      expect(mockSocket.emit).toHaveBeenCalled();
    });
  });

  describe('handleAuthenticationUpdate()', () => {
    it('should update the context while allowing guest access', async () => {
      const command = {
        correlationId: TEST_CORRELATION_ID,
        idToken: null,
      };

      await expect(gateway.handleAuthenticationUpdate(mockSocket, command)).resolves.toEqual({ success: true });

      expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.updateContext).toHaveBeenCalledWith(
        mockSocket,
        null,
        UserRole.Guest,
      );
    });
  });

  describe('handleJoinCommand', () => {
    it('should handle join command and broadcast match updated event', async () => {
      const joinPayload: MinRpsMatchJoinPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };
      const mockEvent = { matchId: 'match-1' };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.joinMatch.mockResolvedValue(mockEvent as any);

      const acknowledgement = await gateway.handleJoinCommand(mockSocket, joinPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.joinMatch).toHaveBeenCalledWith(mockSocket, joinPayload);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(acknowledgement).toEqual({ success: true });
    });
  });

  describe('handleLeaveCommand', () => {
    it('should handle leave command and broadcast match updated event', async () => {
      const leavePayload: MinRpsMatchLeavePayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };
      const mockEvent = { matchId: 'match-1', observers: ['player-2'], player1Id: '', player2Id: '' };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.leaveMatch.mockResolvedValue(mockEvent as any);

      await gateway.handleLeaveCommand(mockSocket, leavePayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.leaveMatch).toHaveBeenCalledWith(mockSocket, leavePayload);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
    });
  });

  describe('handlePlayCommand', () => {
    it('should handle play command when only one player has played', async () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      };
      const mockEvent = {
        matchId: 'match-1',
        observers: [],
        player1HasSelectedMove: true,
        player1Id: 'player-1',
        player1Move: MinRpsMove.Rock,
        player1Name: 'Alice',
        player2HasSelectedMove: false,
        player2Id: 'player-2',
        player2Move: MinRpsMove.None,
        player2Name: 'Bob',
        result: 'None',
      };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch.mockResolvedValue(mockEvent as any);

      await gateway.handlePlayCommand(mockSocket, playPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch).toHaveBeenCalledWith(playPayload);
      // Playing client receives the event with their own move visible
      expect(mockSocket.emit).toHaveBeenCalled();
      // Opponent notification goes to the room, excluding the playing client
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
      expect(MINRPS_SERVER_TO_EXCEPT_MOCK).toHaveBeenCalledWith('test-socket');
      // Opponent notification: player1's move is hidden (masked to None), hasSelectedMove stays true
      expect(MINRPS_SERVER_TO_EXCEPT_EMIT_MOCK).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          matchId: 'match-1',
          player1HasSelectedMove: true,
          player1Move: MinRpsMove.None,
          player2HasSelectedMove: false,
          player2Move: MinRpsMove.None,
        }),
      );
    });

    it('should mask player2 move when player2 is the playing client', async () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerMove: MinRpsMove.Paper,
      };
      const mockEvent = {
        matchId: 'match-1',
        observers: [],
        player1HasSelectedMove: false,
        player1Id: 'player-1',
        player1Move: MinRpsMove.None,
        player1Name: 'Alice',
        player2HasSelectedMove: true,
        player2Id: 'player-2',
        player2Move: MinRpsMove.Paper,
        player2Name: 'Bob',
        result: 'None',
      };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch.mockResolvedValue(mockEvent as any);

      await gateway.handlePlayCommand(mockSocket, playPayload);

      // Opponent notification: player2's move is hidden (masked to None), hasSelectedMove stays true
      expect(MINRPS_SERVER_TO_EXCEPT_EMIT_MOCK).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          matchId: 'match-1',
          player1HasSelectedMove: false,
          player1Move: MinRpsMove.None,
          player2HasSelectedMove: true,
          player2Move: MinRpsMove.None,
        }),
      );
    });

    it('should handle play command when both players have played', async () => {
      vi.useFakeTimers();

      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      };
      const mockEvent = {
        matchId: 'match-1',
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Paper,
      };
      const resetEvent = {
        matchId: 'match-1',
        player1Move: MinRpsMove.None,
        player2Move: MinRpsMove.None,
      };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch.mockResolvedValue(mockEvent as any);
      MINRPS_MULTIPLAYER_SERVICE_MOCK.resetMatch.mockResolvedValue(resetEvent as any);

      await gateway.handlePlayCommand(mockSocket, playPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch).toHaveBeenCalledWith(playPayload);
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.resetMatch).not.toHaveBeenCalled();
      expect(mockServer.to).toHaveBeenCalledTimes(1);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');

      await vi.advanceTimersByTimeAsync(3000);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.resetMatch).toHaveBeenCalledWith('match-1');
      expect(mockServer.to).toHaveBeenCalledTimes(2);

      vi.useRealTimers();
    });
  });

  describe('handleSeatCommand', () => {
    it('should handle seat command and broadcast match updated event', async () => {
      const seatPayload: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      };
      const mockEvent = { matchId: 'match-1' };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.seatPlayer.mockResolvedValue(mockEvent as any);

      await gateway.handleSeatCommand(seatPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.seatPlayer).toHaveBeenCalledWith(seatPayload);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
    });
  });

  describe('handleSyncCommand', () => {
    it('returns the read-only snapshot in the acknowledgement', async () => {
      const command = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
      };
      const snapshot = { matchId: 'match-1' };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.syncMatch.mockResolvedValue(snapshot as any);

      const acknowledgement = await gateway.handleSyncCommand(mockSocket, command);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.syncMatch).toHaveBeenCalledWith(mockSocket, command);
      expect(acknowledgement).toEqual({ success: true, data: snapshot });
    });
  });

  describe('handleDisconnect', () => {
    it('should handle disconnect and broadcast if player was in a match', async () => {
      const mockEvent = { matchId: 'match-1', observers: ['player-2'], player1Id: '', player2Id: '' };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.handleDisconnect.mockResolvedValue(mockEvent as any);

      await gateway.handleDisconnect(mockSocket);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.handleDisconnect).toHaveBeenCalledWith(mockSocket);
      expect(mockServer.to).toHaveBeenCalledWith('match-1');
    });

    it('should handle disconnect with no active match', async () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.handleDisconnect.mockResolvedValue(null);

      await gateway.handleDisconnect(mockSocket);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.handleDisconnect).toHaveBeenCalledWith(mockSocket);
      expect(mockServer.to).not.toHaveBeenCalled();
    });
  });
});
