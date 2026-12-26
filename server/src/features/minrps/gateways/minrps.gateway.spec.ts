import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchState } from '../models/payloads/minrps-match-state.js';
import { MinRpsMatchUpdate } from '../models/payloads/minrps-match-update.js';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload.js';
import type { MinRpsSocket } from '../models/minrps-socket-data.js';
import { MinFactorySocketAuthenticationService } from '../../minfactory/services/minfactory-socket-authentication.service.js';
import { MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../minfactory/mocks/minfactory-socket-authentication.service.mock.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinRpsMultiplayerService } from '../services/minrps-multiplayer.service.js';
import {
  MINRPS_MATCH_UPDATES_SUBJECT,
  MINRPS_MULTIPLAYER_SERVICE_MOCK,
} from '../mocks/minrps-multiplayer.service.mock.js';
import {
  MINRPS_REMOTE_SOCKET_EMIT_MOCK,
  MINRPS_REMOTE_SOCKET_MOCK,
  MINRPS_SERVER_FETCH_SOCKETS_MOCK,
  MINRPS_SERVER_MOCK,
} from '../mocks/minrps-server.mock.js';
import { MINRPS_SOCKET_MOCK } from '../mocks/minrps-socket.mock.js';
import { MinRpsGateway } from './minrps.gateway.js';

const TEST_CORRELATION_ID: string = '00000000-0000-4000-8000-000000000001';
const MATCH_ID: string = '00000000-0000-4000-8000-000000000002';
const MATCH_STATE: MinRpsMatchState = new MinRpsMatchState({
  matchId: MATCH_ID,
  encounterId: '11111111-1111-4111-8111-111111111111',
  phase: MinRpsMatchPhase.Playing,
  roundNumber: 1,
  observers: ['observer-1'],
  seats: [
    { playerId: 'player-1', occupied: true, confirmed: true, move: MinRpsMove.Rock },
    { playerId: 'player-2', occupied: true, confirmed: false, move: MinRpsMove.None },
  ],
  result: MinRpsResult.None,
  history: [],
});
const MATCH_SNAPSHOT: MinRpsMatchUpdatedPayload = {
  matchId: MATCH_ID,
  ownSeat: 1,
  seats: [
    { occupied: true, confirmed: true, move: MinRpsMove.Rock },
    { occupied: true, confirmed: false },
  ],
  spectatorCount: 1,
  phase: MinRpsMatchPhase.Playing,
  encounterId: '11111111-1111-4111-8111-111111111111',
  roundNumber: 1,
  result: null,
  history: [],
};

describe('MinRpsGateway', () => {
  let gateway: MinRpsGateway;
  let mockSocket: MinRpsSocket;
  let mockServer: Server;

  beforeEach(async () => {
    vi.clearAllMocks();
    MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket.mockReset().mockResolvedValue(null);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload.mockReturnValue(MATCH_SNAPSHOT);
    MINRPS_SERVER_FETCH_SOCKETS_MOCK.mockResolvedValue([MINRPS_REMOTE_SOCKET_MOCK]);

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
    mockSocket = MINRPS_SOCKET_MOCK as unknown as MinRpsSocket;
    mockServer = MINRPS_SERVER_MOCK as unknown as Server;
    gateway.server = mockServer;
  });

  afterEach(() => {
    gateway.onModuleDestroy();
    vi.clearAllMocks();
  });

  it('authenticates connections and updates without emitting a connected event', async () => {
    await gateway.handleConnection(mockSocket);

    expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.initializeSocket).toHaveBeenCalledWith(
      mockSocket,
      UserRole.Guest,
    );
    expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.handleConnection).toHaveBeenCalledWith(mockSocket);
    expect(mockSocket.emit).not.toHaveBeenCalled();
  });

  it('returns the recipient-projected initial snapshot in the join acknowledgement', async () => {
    const command: MinRpsMatchJoinPayload = { correlationId: TEST_CORRELATION_ID, matchId: MATCH_ID };
    MINRPS_MULTIPLAYER_SERVICE_MOCK.joinMatch.mockResolvedValue(MATCH_STATE);
    mockSocket.data.playerId = 'player-1';

    const acknowledgement = await gateway.handleJoinCommand(mockSocket, command);

    expect(acknowledgement).toEqual({ success: true, data: MATCH_SNAPSHOT });
    expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload).toHaveBeenCalledWith(MATCH_STATE, 'player-1');
    expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket).toHaveBeenCalledWith(
      mockSocket,
      UserRole.Guest,
    );
    expect(MINRPS_SERVER_MOCK.in).not.toHaveBeenCalled();
  });

  it('delivers each ordered mutation snapshot before its command acknowledgement', async () => {
    const command: MinRpsMatchPlayPayload = {
      correlationId: TEST_CORRELATION_ID,
      matchId: MATCH_ID,
      playerMove: MinRpsMove.Paper,
      encounterId: MATCH_STATE.encounterId,
      roundNumber: 1,
    };
    const order: string[] = [];
    mockSocket.data.playerId = 'player-1';
    MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload.mockImplementation((_state, participantId) => {
      order.push(`project:${participantId}`);
      return MATCH_SNAPSHOT;
    });
    MINRPS_REMOTE_SOCKET_EMIT_MOCK.mockImplementation(() => {
      order.push('event');
    });
    MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch.mockImplementation(() => {
      MINRPS_MATCH_UPDATES_SUBJECT.next(new MinRpsMatchUpdate(MATCH_STATE, TEST_CORRELATION_ID));
      return Promise.resolve(MATCH_STATE);
    });

    const acknowledgement = await gateway.handlePlayCommand(mockSocket, command);

    expect(acknowledgement).toEqual({ success: true, data: MATCH_SNAPSHOT });
    expect(order).toEqual(['project:remote-player', 'event', 'project:player-1']);
    expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket).toHaveBeenCalledWith(
      MINRPS_REMOTE_SOCKET_MOCK,
      UserRole.Guest,
    );
  });

  it('does not send a protected update to a participant whose access was revoked', async () => {
    const command: MinRpsMatchPlayPayload = {
      correlationId: TEST_CORRELATION_ID,
      matchId: MATCH_ID,
      playerMove: MinRpsMove.Paper,
      encounterId: MATCH_STATE.encounterId,
      roundNumber: 1,
    };
    MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch.mockImplementation(() => {
      MINRPS_MATCH_UPDATES_SUBJECT.next(new MinRpsMatchUpdate(MATCH_STATE, TEST_CORRELATION_ID));
      return Promise.resolve(MATCH_STATE);
    });
    MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket
      .mockRejectedValueOnce(new ForbiddenException())
      .mockResolvedValueOnce(null);

    await gateway.handlePlayCommand(mockSocket, command);

    expect(MINRPS_REMOTE_SOCKET_MOCK.disconnect).toHaveBeenCalledWith(true);
    expect(MINRPS_REMOTE_SOCKET_EMIT_MOCK).not.toHaveBeenCalled();
  });

  it('reports an unknown outcome if access is revoked after a committed mutation', async () => {
    const command: MinRpsMatchPlayPayload = {
      correlationId: TEST_CORRELATION_ID,
      matchId: MATCH_ID,
      playerMove: MinRpsMove.Paper,
      encounterId: MATCH_STATE.encounterId,
      roundNumber: 1,
    };
    MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch.mockImplementation(() => {
      MINRPS_MATCH_UPDATES_SUBJECT.next(new MinRpsMatchUpdate(MATCH_STATE, TEST_CORRELATION_ID));
      return Promise.resolve(MATCH_STATE);
    });
    MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new ForbiddenException());

    await expect(gateway.handlePlayCommand(mockSocket, command)).rejects.toBeInstanceOf(ConflictException);

    expect(mockSocket.disconnect).toHaveBeenCalledWith(true);
  });

  it('returns sync state directly in an authorized acknowledgement', async () => {
    MINRPS_MULTIPLAYER_SERVICE_MOCK.syncMatch.mockResolvedValue(MATCH_STATE);

    const acknowledgement = await gateway.handleSyncCommand(mockSocket, {
      correlationId: TEST_CORRELATION_ID,
    });

    expect(acknowledgement).toEqual({ success: true, data: MATCH_SNAPSHOT });
    expect(MINRPS_SERVER_MOCK.in).not.toHaveBeenCalled();
    expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket).toHaveBeenCalledWith(
      mockSocket,
      UserRole.Guest,
    );
  });
});
