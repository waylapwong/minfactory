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
    ownSeat: null,
    seats: [
      { occupied: false, confirmed: false },
      { occupied: false, confirmed: false },
    ],
    spectatorCount: 1,
    phase: MinRpsMatchPhase.Waiting,
    encounterId: null,
    roundNumber: null,
    result: null,
    history: [],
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

  const joinWithSnapshot = async (joinSnapshot: MinRpsMatchUpdatedPayload): Promise<void> => {
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValueOnce({
      status: 'success',
      correlationId: 'join-id',
      data: joinSnapshot,
    });

    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });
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
    expect(service.playerId()).toBe('self');
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
      MinRpsMatchCommand.Join,
      expect.objectContaining({ matchId: snapshot.matchId }),
    );
    const joinCommand = vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).mock.calls[0][1];
    expect(joinCommand).not.toHaveProperty('playerId');
  });

  it('shows the existing result and neutral chronological history to a late-joining spectator', async () => {
    const resultSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      seats: [
        { occupied: true, confirmed: true, move: 'rock' },
        { occupied: true, confirmed: true, move: 'paper' },
      ],
      phase: MinRpsMatchPhase.Result,
      encounterId: '11111111-1111-4111-8111-111111111111',
      roundNumber: 3,
      result: 2,
      history: [1, 'draw', 2],
    };

    await joinWithSnapshot(resultSnapshot);

    expect(service.game().isObserver).toBe(true);
    expect(service.game().result).toBe(MinRpsResult.Player2);
    expect(service.game().resultHistory).toEqual([MinRpsResult.Player1, MinRpsResult.Draw, MinRpsResult.Player2]);
    expect(service.game().heroName).toBe('Spieler 1');
    expect(service.game().villainName).toBe('Spieler 2');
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

  it('ignores malformed snapshots containing opponent gestures or participant identifiers', async () => {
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

    getSocketHandler(MinRpsMatchEvent.Updated)({
      ...snapshot,
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: true, move: 'rock' },
        { occupied: true, confirmed: true, move: 'paper' },
      ],
      spectatorCount: 0,
      phase: MinRpsMatchPhase.Playing,
      encounterId: '11111111-1111-4111-8111-111111111111',
      roundNumber: 1,
    });
    getSocketHandler(MinRpsMatchEvent.Updated)({
      ...snapshot,
      player2Id: 'foreign-participant',
    });

    expect(service.game().phase).toBe(MinRpsMatchPhase.Waiting);
    expect(service.game().isObserver).toBe(true);
  });

  it('does not treat the initial snapshot as a transition and notifies the waiting player when a second player joins', async () => {
    const waitingPlayerSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: false, confirmed: false },
      ],
      spectatorCount: 0,
    };
    const fullMatchSnapshot: MinRpsMatchUpdatedPayload = {
      ...waitingPlayerSnapshot,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      phase: MinRpsMatchPhase.Playing,
      encounterId: '11111111-1111-4111-8111-111111111111',
      roundNumber: 1,
    };

    await joinWithSnapshot(waitingPlayerSnapshot);

    expect(service.participantChange()).toBeNull();
    expect(service.game().observerCount).toBe(0);
    getSocketHandler(MinRpsMatchEvent.Updated)(fullMatchSnapshot);

    expect(service.participantChange()).toEqual({ type: 'player-joined' });
  });

  it('notifies the remaining player when the other seat is released or lost on disconnect', async () => {
    const fullMatchSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      spectatorCount: 0,
      phase: MinRpsMatchPhase.Playing,
      encounterId: '11111111-1111-4111-8111-111111111111',
      roundNumber: 1,
    };
    const onePlayerSnapshot: MinRpsMatchUpdatedPayload = {
      ...fullMatchSnapshot,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: false, confirmed: false },
      ],
      phase: MinRpsMatchPhase.Waiting,
      encounterId: null,
      roundNumber: null,
    };

    await joinWithSnapshot(fullMatchSnapshot);
    getSocketHandler(MinRpsMatchEvent.Updated)(onePlayerSnapshot);

    expect(service.participantChange()).toEqual({ type: 'player-left' });
  });

  it('updates the spectator count without notifying about spectator-only changes', async () => {
    await joinWithSnapshot(snapshot);
    const initialChange = service.participantChange();

    expect(service.game().observerCount).toBe(1);

    getSocketHandler(MinRpsMatchEvent.Updated)({
      ...snapshot,
      spectatorCount: 2,
    });

    expect(service.game().observerCount).toBe(2);
    expect(service.participantChange()).toBe(initialChange);

    getSocketHandler(MinRpsMatchEvent.Updated)({
      ...snapshot,
      spectatorCount: 1,
    });

    expect(service.game().observerCount).toBe(1);
    expect(service.participantChange()).toBe(initialChange);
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
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: false, confirmed: false },
      ],
      spectatorCount: 0,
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

  it('releases the own seat through a pending snapshot acknowledgement and resets local selection on role change', async () => {
    const encounterId: string = '11111111-1111-4111-8111-111111111111';
    const playingSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      spectatorCount: 0,
      phase: MinRpsMatchPhase.Playing,
      encounterId,
      roundNumber: 1,
    };
    const releasedSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      seats: [
        { occupied: false, confirmed: false },
        { occupied: true, confirmed: false },
      ],
    };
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
    getSocketHandler(MinRpsMatchEvent.Updated)(playingSnapshot);
    service.selectMove(MinRpsMove.Rock);

    let resolveRelease: (outcome: {
      status: 'success';
      correlationId: string;
      data: MinRpsMatchUpdatedPayload;
    }) => void = () => undefined;
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRelease = resolve;
      }),
    );
    const releaseRequest = service.releaseSeat();

    expect(service.mutationPending()).toBe(true);
    expect(service.game().isObserver).toBe(false);
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenLastCalledWith(
      MinRpsMatchCommand.Release,
      expect.any(Object),
    );
    const releaseCommand = vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).mock.calls.at(-1)?.[1];
    expect(releaseCommand).not.toHaveProperty('matchId');
    expect(releaseCommand).not.toHaveProperty('playerId');

    getSocketHandler(MinRpsMatchEvent.Updated)(releasedSnapshot);
    expect(service.game().isObserver).toBe(true);
    expect(service.selectedMove()).toBe(MinRpsMove.None);
    expect(service.mutationPending()).toBe(true);
    resolveRelease({ status: 'success', correlationId: 'release-id', data: releasedSnapshot });
    await releaseRequest;

    expect(service.mutationPending()).toBe(false);
    expect(service.syncRequired()).toBe(false);
  });

  it('blocks release for observers and after an unknown outcome until manual sync succeeds', async () => {
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand
      .mockResolvedValueOnce({ status: 'success', correlationId: 'join-id', data: snapshot })
      .mockResolvedValueOnce({
        status: 'success',
        correlationId: 'seat-id',
        data: {
          ...snapshot,
          ownSeat: 1,
          seats: [
            { occupied: true, confirmed: false },
            { occupied: false, confirmed: false },
          ],
          spectatorCount: 0,
        },
      })
      .mockResolvedValueOnce({ status: 'unknown', correlationId: 'release-id', reason: 'timeout' })
      .mockResolvedValueOnce({ status: 'success', correlationId: 'sync-id', data: snapshot });

    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });

    await service.releaseSeat();
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(1);

    await service.seatGame(1);
    await service.releaseSeat();
    expect(service.syncRequired()).toBe(true);
    expect(service.commandError()).toContain('unklar');
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(3);

    await service.releaseSeat();
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(3);
    await service.syncGame();
    expect(service.syncRequired()).toBe(false);
    expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(4);
  });

  it('sends the current encounter and round and clears local selection on the next round', async () => {
    const encounterId: string = '11111111-1111-4111-8111-111111111111';
    const playingSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      encounterId,
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
    };
    const submittedSnapshot: MinRpsMatchUpdatedPayload = {
      ...playingSnapshot,
      seats: [
        { occupied: true, confirmed: true, move: 'rock' },
        { occupied: true, confirmed: false },
      ],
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
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
    });
    expect(service.selectedMove()).toBe(MinRpsMove.None);
    expect(service.game().roundNumber).toBe(2);
  });

  it('allows player 2 to submit one move per round', async () => {
    const encounterId: string = '11111111-1111-4111-8111-111111111111';
    const playingSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      ownSeat: 2,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      encounterId,
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
    };
    const submittedSnapshot: MinRpsMatchUpdatedPayload = {
      ...playingSnapshot,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: true, move: 'rock' },
      ],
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
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      encounterId,
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
    };
    const waitingSnapshot: MinRpsMatchUpdatedPayload = {
      ...playingSnapshot,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: false, confirmed: false },
      ],
      encounterId: null,
      phase: MinRpsMatchPhase.Waiting,
      roundNumber: null,
      result: null,
      history: [],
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

  it('accepts the current encounter directly from a successful sync acknowledgement', async () => {
    const currentEncounterId: string = '11111111-1111-4111-8111-111111111111';
    const nextEncounterId: string = '22222222-2222-4222-8222-222222222222';
    const currentSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      encounterId: currentEncounterId,
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
    };
    const currentSyncSnapshot: MinRpsMatchUpdatedPayload = {
      ...currentSnapshot,
      encounterId: nextEncounterId,
    };
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand
      .mockResolvedValueOnce({ status: 'success', correlationId: 'join-id', data: snapshot })
      .mockResolvedValueOnce({ status: 'rejected', correlationId: 'play-id', code: 'MINRPS_STALE_ROUND' })
      .mockResolvedValueOnce({ status: 'success', correlationId: 'sync-id', data: currentSyncSnapshot });

    await service.joinGame();
    getSocketHandler('connect')();
    await vi.waitFor(() => {
      expect(service.connectionState()).toBe(MinRpsMultiplayerConnectionState.Joined);
    });
    getSocketHandler(MinRpsMatchEvent.Updated)(currentSnapshot);
    await service.playGame(MinRpsMove.Rock);

    expect(service.syncRequired()).toBe(true);
    expect(service.commandError()).toContain('abgelehnt');
    await service.syncGame();

    expect(service.syncRequired()).toBe(false);
    expect(service.game().phase).toBe(MinRpsMatchPhase.Playing);
    expect(service.game().encounterId).toBe(nextEncounterId);
  });

  it('applies valid regular snapshots in socket receive order when an encounter changes', async () => {
    const currentSnapshot: MinRpsMatchUpdatedPayload = {
      ...snapshot,
      ownSeat: 1,
      seats: [
        { occupied: true, confirmed: false },
        { occupied: true, confirmed: false },
      ],
      encounterId: '11111111-1111-4111-8111-111111111111',
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
    };
    const nextSnapshot: MinRpsMatchUpdatedPayload = {
      ...currentSnapshot,
      encounterId: '22222222-2222-4222-8222-222222222222',
    };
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
    getSocketHandler(MinRpsMatchEvent.Updated)(currentSnapshot);
    getSocketHandler(MinRpsMatchEvent.Updated)(nextSnapshot);

    expect(service.game().encounterId).toBe(nextSnapshot.encounterId);
  });
});
