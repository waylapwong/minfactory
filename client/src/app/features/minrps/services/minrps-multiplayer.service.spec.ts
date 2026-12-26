import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinRpsMove, MinRpsResult } from '../../../core/generated';
import { SocketAuthenticationService } from '../../../core/socket/services/socket-authentication.service';
import { SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../../core/socket/mocks/socket-authentication.service.mock';
import { SOCKET_ACK_TIMEOUT_MS } from '../../../core/socket/socket-ack';
import { MinRpsMatchCommand } from '../models/enums/minrps-match-command.enum';
import { MinRpsMatchEvent } from '../models/enums/minrps-match-event.enum';
import { MinRpsMultiplayerConnectionState } from '../models/enums/minrps-multiplayer-connection-state.enum';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum';
import { MinRpsSocketRepository } from '../repositories/minrps-socket.repository';
import { MINRPS_SOCKET_REPOSITORY_MOCK } from '../mocks/minrps-socket.repository.mock';
import { MinRpsMultiplayerService } from './minrps-multiplayer.service';

describe('MinRpsMultiplayerService', () => {
  let service: MinRpsMultiplayerService;

  const snapshot: MinRpsMatchUpdatedPayload = {
    matchId: '00000000-0000-4000-8000-000000000001',
    encounterId: '',
    phase: MinRpsMatchPhase.Waiting,
    roundNumber: 0,
    observers: ['participant-1'],
    player1HasSelectedMove: false,
    player1Id: '',
    player1IsSeated: false,
    player1Move: MinRpsMove.None,
    player1Name: '',
    player2HasSelectedMove: false,
    player2Id: '',
    player2IsSeated: false,
    player2Move: MinRpsMove.None,
    player2Name: '',
    resultHistory: [],
    result: MinRpsResult.None,
  };

  const getSocketHandler = (event: string): ((...args: unknown[]) => void) => {
    const handler = vi
      .mocked(MINRPS_SOCKET_REPOSITORY_MOCK.ioSocket.on)
      .mock.calls.filter(([registeredEvent]) => registeredEvent === event)
      .at(-1)?.[1];
    if (!handler) {
      throw new Error(`No socket handler was registered for ${event}`);
    }
    return handler as (...args: unknown[]) => void;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValue({
      status: 'unknown',
      correlationId: 'test-id',
      reason: 'transport',
    });
    SOCKET_AUTHENTICATION_SERVICE_MOCK.connect.mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: MinRpsSocketRepository, useValue: MINRPS_SOCKET_REPOSITORY_MOCK },
        { provide: SocketAuthenticationService, useValue: SOCKET_AUTHENTICATION_SERVICE_MOCK },
      ],
    });
    service = TestBed.inject(MinRpsMultiplayerService);
    service.setGameId(snapshot.matchId);
  });

  it('registers lifecycle handlers before connecting and sends a spectator join without a client identity', async () => {
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValueOnce({
      status: 'success',
      correlationId: 'test-id',
      data: snapshot,
    });

    await service.joinGame();
    expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Connecting);
    expect(vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.ioSocket.on).mock.invocationCallOrder[0]).toBeLessThan(
      SOCKET_AUTHENTICATION_SERVICE_MOCK.connect.mock.invocationCallOrder[0],
    );

    getSocketHandler('connect')();

    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });
    expect(service.playerId()).toBe('participant-1');
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
      MinRpsMatchCommand.Join,
      expect.objectContaining({ matchId: snapshot.matchId }),
    );
    const joinCommand = vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).mock.calls[0][1];
    expect(joinCommand).not.toHaveProperty('playerId');
  });

  it('shows a not-found state without redirecting when the join is rejected as missing', async () => {
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValueOnce({
      status: 'unknown',
      correlationId: 'test-id',
      reason: 'server',
      code: 'NOT_FOUND',
    });

    await service.joinGame();
    getSocketHandler('connect')();

    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.NotFound);
    });
    expect(service.connectionError()).toBe('Dieses Spiel existiert nicht mehr.');
    expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.disconnect).toHaveBeenCalledWith(MINRPS_SOCKET_REPOSITORY_MOCK);
  });

  it('ends a connection attempt after the configured ten-second timeout', async () => {
    vi.useFakeTimers();

    try {
      await service.joinGame();
      await vi.advanceTimersByTimeAsync(SOCKET_ACK_TIMEOUT_MS);

      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.JoinError);
      expect(MINRPS_SOCKET_REPOSITORY_MOCK.ioSocket.off).toHaveBeenCalledWith('connect', expect.any(Function));
      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.connect).toHaveBeenCalledWith(
        MINRPS_SOCKET_REPOSITORY_MOCK,
        false,
        expect.objectContaining({ aborted: true }),
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('allows a manual retry after a failed join and ignores no unrequested retry', async () => {
    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.JoinError);
    });
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(1);

    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValueOnce({
      status: 'success',
      correlationId: 'test-id',
      data: snapshot,
    });
    await service.joinGame();
    getSocketHandler('connect')();

    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(2);
  });

  it('cleans up handlers on disconnect and ignores a late join acknowledgement', async () => {
    let resolveJoin: (outcome: {
      status: 'success';
      correlationId: string;
      data: MinRpsMatchUpdatedPayload;
    }) => void = () => undefined;
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveJoin = resolve;
      }),
    );

    await service.joinGame();
    getSocketHandler('connect')();
    service.disconnect();
    resolveJoin({ status: 'success', correlationId: 'test-id', data: snapshot });

    await vi.waitFor(() => {
      expect(MINRPS_SOCKET_REPOSITORY_MOCK.ioSocket.off).toHaveBeenCalledWith(
        MinRpsMatchEvent.Updated,
        expect.any(Function),
      );
    });
    expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Idle);
    expect(service.playerId()).toBe('');
  });

  it('sends seat commands without client identity or player name and waits for its own snapshot and acknowledgement', async () => {
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValueOnce({
      status: 'success',
      correlationId: 'join-id',
      data: snapshot,
    });

    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });

    let resolveSeat: (outcome: { status: 'success'; correlationId: string }) => void = () => undefined;
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSeat = resolve;
      }),
    );
    const seatRequest = service.seatGame(1);

    expect(service.mutationPending()).toBe(true);
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenLastCalledWith(
      MinRpsMatchCommand.Seat,
      expect.objectContaining({ seat: 1 }),
    );
    const seatCommand = vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).mock.calls.at(-1)?.[1];
    expect(seatCommand).not.toHaveProperty('matchId');
    expect(seatCommand).not.toHaveProperty('playerName');

    getSocketHandler(MinRpsMatchEvent.Updated)({
      ...snapshot,
      observers: [],
      player1Id: 'participant-1',
      player1IsSeated: true,
      player1Name: 'Spieler 1',
    });
    resolveSeat({ status: 'success', correlationId: 'seat-id' });
    await seatRequest;

    expect(service.mutationPending()).toBe(false);
    expect(service.syncRequired()).toBe(false);
    expect(service.game().isObserver).toBe(false);
  });

  it('requires a manual sync after a seat conflict and blocks further mutations until a valid snapshot arrives', async () => {
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand
      .mockResolvedValueOnce({ status: 'success', correlationId: 'join-id', data: snapshot })
      .mockResolvedValueOnce({
        status: 'rejected',
        correlationId: 'seat-id',
        code: 'MINRPS_SEAT_OCCUPIED',
      })
      .mockResolvedValueOnce({
        status: 'success',
        correlationId: 'sync-id',
        data: snapshot,
      });

    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });

    await service.seatGame(1);
    expect(service.syncRequired()).toBe(true);
    expect(service.commandError()).toContain('belegt');
    service.playGame(MinRpsMove.Rock);
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(2);

    await service.syncGame();
    expect(service.syncRequired()).toBe(false);
    expect(service.commandError()).toBeNull();
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(3);
  });

  it('sends the current encounter and round and clears local selection on the next round', async () => {
    const encounterId: string = '11111111-1111-4111-8111-111111111111';
    const playingSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      observers: [],
      encounterId,
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
      player1HasSelectedMove: false,
      player1Id: 'participant-1',
      player1IsSeated: true,
      player1Name: 'Spieler 1',
      player2Id: 'participant-2',
      player2IsSeated: true,
      player2Name: 'Spieler 2',
    };
    const submittedSnapshot: MinRpsMatchUpdatedPayload = {
      ...playingSnapshot,
      player1HasSelectedMove: true,
      player1Move: MinRpsMove.Rock,
    };
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand
      .mockResolvedValueOnce({ status: 'success', correlationId: 'join-id', data: snapshot })
      .mockResolvedValueOnce({ status: 'success', correlationId: 'play-id', data: submittedSnapshot });

    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });

    getSocketHandler(MinRpsMatchEvent.Updated)(playingSnapshot);
    service.selectMove(MinRpsMove.Rock);
    expect(service.selectedMove()).toBe(MinRpsMove.Rock);
    await service.playGame();

    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenLastCalledWith(
      MinRpsMatchCommand.Play,
      expect.objectContaining({
        matchId: snapshot.matchId,
        playerMove: MinRpsMove.Rock,
        encounterId,
        roundNumber: 1,
      }),
    );
    expect(service.selectedMove()).toBe(MinRpsMove.Rock);

    getSocketHandler(MinRpsMatchEvent.Updated)({
      ...submittedSnapshot,
      roundNumber: 2,
      player1HasSelectedMove: false,
      player1Move: MinRpsMove.None,
      player2HasSelectedMove: false,
      player2Move: MinRpsMove.None,
    });
    expect(service.selectedMove()).toBe(MinRpsMove.None);
    expect(service.game().roundNumber).toBe(2);
  });

  it('allows player 2 to submit one move per round', async () => {
    const encounterId: string = '11111111-1111-4111-8111-111111111111';
    const playingSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      observers: [],
      encounterId,
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
      player1Id: 'player-1',
      player1IsSeated: true,
      player1Name: 'Spieler 1',
      player2Id: 'participant-1',
      player2IsSeated: true,
      player2Name: 'Spieler 2',
    };
    const submittedSnapshot: MinRpsMatchUpdatedPayload = {
      ...playingSnapshot,
      player2HasSelectedMove: true,
      player2Move: MinRpsMove.Rock,
    };
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand
      .mockResolvedValueOnce({ status: 'success', correlationId: 'join-id', data: snapshot })
      .mockResolvedValueOnce({ status: 'success', correlationId: 'play-id', data: submittedSnapshot });

    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });

    getSocketHandler(MinRpsMatchEvent.Updated)(playingSnapshot);
    await service.playGame(MinRpsMove.Rock);

    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenLastCalledWith(
      MinRpsMatchCommand.Play,
      expect.objectContaining({ playerMove: MinRpsMove.Rock, encounterId, roundNumber: 1 }),
    );

    await service.playGame(MinRpsMove.Paper);
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(2);
  });

  it('accepts a waiting snapshot and a new encounter during manual synchronization', async () => {
    const encounterId: string = '11111111-1111-4111-8111-111111111111';
    const nextEncounterId: string = '22222222-2222-4222-8222-222222222222';
    const playingSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      observers: [],
      encounterId,
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
      player1Id: 'player-1',
      player1IsSeated: true,
      player1Name: 'Spieler 1',
      player2Id: 'participant-2',
      player2IsSeated: true,
      player2Name: 'Spieler 2',
    };
    const waitingSnapshot: MinRpsMatchUpdatedPayload = {
      ...playingSnapshot,
      encounterId: '',
      phase: MinRpsMatchPhase.Waiting,
      roundNumber: 0,
      player1Id: '',
      player1IsSeated: false,
      player1Move: MinRpsMove.None,
      player2Move: MinRpsMove.None,
      resultHistory: [],
      result: MinRpsResult.None,
    };
    const nextEncounterSnapshot: MinRpsMatchUpdatedPayload = {
      ...playingSnapshot,
      encounterId: nextEncounterId,
    };
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand
      .mockResolvedValueOnce({ status: 'success', correlationId: 'join-id', data: snapshot })
      .mockResolvedValueOnce({ status: 'success', correlationId: 'sync-id', data: waitingSnapshot });

    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });
    getSocketHandler(MinRpsMatchEvent.Updated)(playingSnapshot);

    await service.syncGame();

    expect(service.syncRequired()).toBe(false);
    expect(service.game().phase).toBe(MinRpsMatchPhase.Waiting);
    expect(service.game().encounterId).toBe('');

    getSocketHandler(MinRpsMatchEvent.Updated)(nextEncounterSnapshot);
    expect(service.game().phase).toBe(MinRpsMatchPhase.Playing);
    expect(service.game().encounterId).toBe(nextEncounterId);
  });
});
