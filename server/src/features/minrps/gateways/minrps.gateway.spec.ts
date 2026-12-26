import type { Mocked } from 'vitest';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchReleasePayload } from '../models/payloads/minrps-match-release.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../minfactory/mocks/minfactory-socket-authentication.service.mock.js';
import { MinFactorySocketAuthenticationService } from '../../minfactory/services/minfactory-socket-authentication.service.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinRpsMultiplayerService } from '../services/minrps-multiplayer.service.js';
import { MINRPS_MULTIPLAYER_SERVICE_MOCK } from '../mocks/minrps-multiplayer.service.mock.js';
import { MINRPS_SERVER_MOCK } from '../mocks/minrps-server.mock.js';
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
    expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.setMatchUpdateHandler).toHaveBeenCalledWith(expect.any(Function));
  });

  describe('handleConnection', () => {
    it('should validate the guest-capable context without sending a connected event', async () => {
      await gateway.handleConnection(mockSocket);

      expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket).toHaveBeenCalledWith(
        mockSocket,
        UserRole.Guest,
      );
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.handleConnection).toHaveBeenCalledWith(mockSocket);
      expect(mockSocket.emit).not.toHaveBeenCalled();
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
    it('should return the initial snapshot in the successful join acknowledgement', async () => {
      const joinPayload: MinRpsMatchJoinPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'abcdefab-cdef-4abc-8def-abcdefabcdef',
      };
      const mockEvent = { matchId: joinPayload.matchId };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.joinMatch.mockResolvedValue(mockEvent as any);

      const acknowledgement = await gateway.handleJoinCommand(mockSocket, joinPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.joinMatch).toHaveBeenCalledWith(mockSocket, joinPayload);
      expect(mockServer.in).not.toHaveBeenCalled();
      expect(acknowledgement).toEqual({ success: true, data: mockEvent });
    });
  });

  describe('handlePlayCommand', () => {
    it('should handle play command when only one player has played', async () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'abcdefab-cdef-4abc-8def-abcdefabcdef',
        playerMove: MinRpsMove.Rock,
        encounterId: '11111111-1111-4111-8111-111111111111',
        roundNumber: 1,
      };
      const mockEvent = {
        matchId: playPayload.matchId,
        encounterId: playPayload.encounterId,
        phase: 'PLAYING',
        roundNumber: 1,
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
      mockSocket.data.playerId = 'player-1';

      await gateway.handlePlayCommand(mockSocket, playPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch).toHaveBeenCalledWith(mockSocket, playPayload);
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload).toHaveBeenCalledWith(mockEvent, 'player-1');
    });

    it('should mask player2 move when player2 is the playing client', async () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'abcdefab-cdef-4abc-8def-abcdefabcdef',
        playerMove: MinRpsMove.Paper,
        encounterId: '11111111-1111-4111-8111-111111111111',
        roundNumber: 1,
      };
      const mockEvent = {
        matchId: playPayload.matchId,
        encounterId: playPayload.encounterId,
        phase: 'PLAYING',
        roundNumber: 1,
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
      mockSocket.data.playerId = 'player-2';

      await gateway.handlePlayCommand(mockSocket, playPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload).toHaveBeenCalledWith(mockEvent, 'player-2');
    });

    it('returns the authoritative result snapshot without owning the result timer', async () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'abcdefab-cdef-4abc-8def-abcdefabcdef',
        playerMove: MinRpsMove.Rock,
        encounterId: '11111111-1111-4111-8111-111111111111',
        roundNumber: 1,
      };
      const mockEvent = {
        matchId: playPayload.matchId,
        encounterId: playPayload.encounterId,
        phase: 'RESULT',
        roundNumber: 1,
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Paper,
      };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch.mockResolvedValue(mockEvent as any);

      await gateway.handlePlayCommand(mockSocket, playPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch).toHaveBeenCalledWith(mockSocket, playPayload);
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload).toHaveBeenCalledWith(
        mockEvent,
        mockSocket.data.playerId,
      );
    });
  });

  describe('handleSeatCommand', () => {
    it('returns the participant-projected seat snapshot', async () => {
      const seatPayload: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        seat: 1,
      };
      const mockEvent = { matchId: 'match-1' };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.seatPlayer.mockResolvedValue(mockEvent as any);

      await gateway.handleSeatCommand(mockSocket, seatPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.seatPlayer).toHaveBeenCalledWith(mockSocket, seatPayload);
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload).toHaveBeenCalledWith(
        mockEvent,
        mockSocket.data.playerId,
      );
    });

    describe('handleReleaseCommand', () => {
      it('returns the participant-projected release snapshot', async () => {
        const command: MinRpsMatchReleasePayload = { correlationId: TEST_CORRELATION_ID };
        const snapshot = { matchId: 'match-1' };
        MINRPS_MULTIPLAYER_SERVICE_MOCK.releasePlayer.mockResolvedValue(snapshot as any);

        const acknowledgement = await gateway.handleReleaseCommand(mockSocket, command);

        expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.releasePlayer).toHaveBeenCalledWith(mockSocket, command);
        expect(acknowledgement).toEqual({ success: true, data: snapshot });
        expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload).toHaveBeenCalledWith(
          snapshot,
          mockSocket.data.playerId,
        );
      });
    });

    it('masks incomplete round gestures in other state-update events', async () => {
      const seatPayload: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        seat: 1,
      };
      MINRPS_MULTIPLAYER_SERVICE_MOCK.seatPlayer.mockResolvedValue({
        matchId: 'match-1',
        player1HasSelectedMove: true,
        player1Move: MinRpsMove.Rock,
        player2HasSelectedMove: false,
        player2Move: MinRpsMove.None,
      } as any);

      await gateway.handleSeatCommand(mockSocket, seatPayload);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload).toHaveBeenCalledWith(
        expect.objectContaining({ player1HasSelectedMove: true, player2HasSelectedMove: false }),
        mockSocket.data.playerId,
      );
    });
  });

  describe('handleSyncCommand', () => {
    it('returns the read-only snapshot in the acknowledgement', async () => {
      const command = {
        correlationId: TEST_CORRELATION_ID,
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
    });

    it('should handle disconnect with no active match', async () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.handleDisconnect.mockResolvedValue(null);

      await gateway.handleDisconnect(mockSocket);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.handleDisconnect).toHaveBeenCalledWith(mockSocket);
      expect(mockServer.in).not.toHaveBeenCalled();
    });
  });
});
