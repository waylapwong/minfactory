import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchReleasePayload } from '../models/payloads/minrps-match-release.payload.js';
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
const OTHER_MATCH_ID: string = '00000000-0000-4000-8000-000000000003';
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
const createMatchState = (matchId: string, phase: MinRpsMatchPhase): MinRpsMatchState =>
  new MinRpsMatchState({ ...MATCH_STATE, matchId, phase });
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
    mockSocket.data = {};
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

  it('returns the authorized post-release snapshot in the release acknowledgement', async () => {
    const command: MinRpsMatchReleasePayload = { correlationId: TEST_CORRELATION_ID };
    const waitingState: MinRpsMatchState = new MinRpsMatchState({
      ...MATCH_STATE,
      encounterId: '',
      phase: MinRpsMatchPhase.Waiting,
      roundNumber: 0,
      observers: ['player-1', 'observer-1'],
      seats: [
        { playerId: '', occupied: false, confirmed: false, move: MinRpsMove.None },
        { playerId: 'player-2', occupied: true, confirmed: false, move: MinRpsMove.None },
      ],
      result: MinRpsResult.None,
      history: [],
    });
    const releasedSnapshot: MinRpsMatchUpdatedPayload = {
      matchId: MATCH_ID,
      ownSeat: null,
      seats: [
        { occupied: false, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      spectatorCount: 2,
      phase: MinRpsMatchPhase.Waiting,
      encounterId: null,
      roundNumber: null,
      result: null,
      history: [],
    };
    mockSocket.data = { matchId: MATCH_ID, playerId: 'player-1' };
    MINRPS_MULTIPLAYER_SERVICE_MOCK.releasePlayer.mockResolvedValue(waitingState);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload.mockReturnValue(releasedSnapshot);

    const acknowledgement = await gateway.handleReleaseCommand(mockSocket, command);

    expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.releasePlayer).toHaveBeenCalledWith(mockSocket, command);
    expect(acknowledgement).toEqual({ success: true, data: releasedSnapshot });
    expect(MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket).toHaveBeenCalledWith(
      mockSocket,
      UserRole.Guest,
    );
  });

  it('serializes mutation acknowledgements with later updates for the same match', async () => {
    const waitingState: MinRpsMatchState = createMatchState(MATCH_ID, MinRpsMatchPhase.Waiting);
    const playingState: MinRpsMatchState = createMatchState(MATCH_ID, MinRpsMatchPhase.Playing);
    const secondClient = {
      ...MINRPS_SOCKET_MOCK,
      id: 'second-socket',
      data: { matchId: MATCH_ID, playerId: 'player-2' },
    } as unknown as MinRpsSocket;
    let releaseFirstAckAuth!: () => void;
    const firstAckAuth = new Promise<void>((resolve) => {
      releaseFirstAckAuth = resolve;
    });
    let signalFirstAckAuthStarted!: () => void;
    const firstAckAuthStarted = new Promise<void>((resolve) => {
      signalFirstAckAuthStarted = resolve;
    });
    const order: string[] = [];
    mockSocket.data = { matchId: MATCH_ID, playerId: 'player-1' };
    MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket.mockImplementation((socket) => {
      if (socket === mockSocket) {
        signalFirstAckAuthStarted();
        return firstAckAuth;
      }
      return Promise.resolve(null);
    });
    MINRPS_MULTIPLAYER_SERVICE_MOCK.projectMatchUpdatedPayload.mockImplementation((state, participantId) => {
      if (participantId === 'player-1' || participantId === 'player-2') {
        order.push(`ack:${state.phase}`);
      }
      return { ...MATCH_SNAPSHOT, phase: state.phase };
    });
    MINRPS_REMOTE_SOCKET_EMIT_MOCK.mockImplementation((_event, payload) => {
      order.push(`event:${payload.phase}`);
    });
    MINRPS_MULTIPLAYER_SERVICE_MOCK.seatPlayer
      .mockImplementationOnce((_client, command) => {
        MINRPS_MATCH_UPDATES_SUBJECT.next(new MinRpsMatchUpdate(waitingState, command.correlationId));
        return Promise.resolve(waitingState);
      })
      .mockImplementationOnce((_client, command) => {
        MINRPS_MATCH_UPDATES_SUBJECT.next(new MinRpsMatchUpdate(playingState, command.correlationId));
        return Promise.resolve(playingState);
      });

    const firstCommand = gateway.handleSeatCommand(mockSocket, {
      correlationId: TEST_CORRELATION_ID,
      seat: 1,
    });
    await firstAckAuthStarted;
    const secondCommand = gateway.handleSeatCommand(secondClient, {
      correlationId: '00000000-0000-4000-8000-000000000004',
      seat: 2,
    });

    try {
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.seatPlayer).toHaveBeenCalledTimes(1);

      releaseFirstAckAuth();
      await Promise.all([firstCommand, secondCommand]);
    } finally {
      releaseFirstAckAuth();
    }

    expect(order).toEqual([
      `event:${MinRpsMatchPhase.Waiting}`,
      `ack:${MinRpsMatchPhase.Waiting}`,
      `event:${MinRpsMatchPhase.Playing}`,
      `ack:${MinRpsMatchPhase.Playing}`,
    ]);
  });

  it('keeps delivery for independent matches from waiting on authorization in another match', async () => {
    const otherState: MinRpsMatchState = createMatchState(OTHER_MATCH_ID, MinRpsMatchPhase.Playing);
    const otherClient = {
      ...MINRPS_SOCKET_MOCK,
      id: 'other-socket',
      data: { matchId: OTHER_MATCH_ID, playerId: 'other-player' },
    } as unknown as MinRpsSocket;
    let releaseEventAuth!: () => void;
    const eventAuth = new Promise<void>((resolve) => {
      releaseEventAuth = resolve;
    });
    let signalEventAuthStarted!: () => void;
    const eventAuthStarted = new Promise<void>((resolve) => {
      signalEventAuthStarted = resolve;
    });
    mockSocket.data = { matchId: MATCH_ID, playerId: 'player-1' };
    MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket.mockImplementation((socket) => {
      if (socket === MINRPS_REMOTE_SOCKET_MOCK) {
        signalEventAuthStarted();
        return eventAuth;
      }
      return Promise.resolve(null);
    });
    MINRPS_MULTIPLAYER_SERVICE_MOCK.playMatch.mockImplementation(() => {
      MINRPS_MATCH_UPDATES_SUBJECT.next(new MinRpsMatchUpdate(MATCH_STATE, TEST_CORRELATION_ID));
      return Promise.resolve(MATCH_STATE);
    });
    MINRPS_MULTIPLAYER_SERVICE_MOCK.syncMatch.mockResolvedValue(otherState);

    const firstMatchCommand = gateway.handlePlayCommand(mockSocket, {
      correlationId: TEST_CORRELATION_ID,
      matchId: MATCH_ID,
      playerMove: MinRpsMove.Paper,
      encounterId: MATCH_STATE.encounterId,
      roundNumber: 1,
    });
    await eventAuthStarted;
    const otherMatchCommand = gateway.handleSyncCommand(otherClient, {
      correlationId: '00000000-0000-4000-8000-000000000005',
    });

    try {
      await expect(otherMatchCommand).resolves.toEqual({
        success: true,
        data: MATCH_SNAPSHOT,
      });
    } finally {
      releaseEventAuth();
    }
    await firstMatchCommand;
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
