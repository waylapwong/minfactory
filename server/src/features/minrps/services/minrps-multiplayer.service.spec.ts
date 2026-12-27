import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload.js';
import { MinRpsMatchState } from '../models/payloads/minrps-match-state.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import type { MinRpsSocket } from '../models/minrps-socket-data.js';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository.js';
import { MINRPS_GAME_REPOSITORY_MOCK } from '../mocks/minrps-game.repository.mock.js';
import { MinRpsMatchRepository } from '../repositories/minrps-match.repository.js';
import { MinRpsGameOperationLock } from '../systems/minrps-game-operation-lock.js';
import { MinRpsMultiplayerService } from './minrps-multiplayer.service.js';

const GAME_ID: string = 'abcdefab-cdef-4abc-8def-abcdefabcdef';
const CORRELATION_ID: string = '00000000-0000-4000-8000-000000000002';

describe('MinRpsMultiplayerService', () => {
  let service: MinRpsMultiplayerService;
  let matchRepository: MinRpsMatchRepository;

  const createSocket = (id: string): MinRpsSocket =>
    ({
      id,
      connected: true,
      data: {},
      join: vi.fn().mockResolvedValue(undefined),
      leave: vi.fn().mockResolvedValue(undefined),
    }) as unknown as MinRpsSocket;

  const createJoinCommand = (matchId: string = GAME_ID): MinRpsMatchJoinPayload => ({
    correlationId: CORRELATION_ID,
    matchId,
  });

  const createSyncCommand = (): MinRpsMatchSyncPayload => ({
    correlationId: CORRELATION_ID,
  });

  const joinSocket = async (socket: MinRpsSocket, matchId: string = GAME_ID): Promise<void> => {
    service.handleConnection(socket);
    await service.joinMatch(socket, createJoinCommand(matchId));
  };

  const seatSocket = async (socket: MinRpsSocket, seat: 1 | 2): Promise<void> => {
    const command: MinRpsMatchSeatPayload = {
      correlationId: CORRELATION_ID,
      seat,
    };
    await service.seatPlayer(socket, command);
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(new MinRpsGameEntity());
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinRpsMultiplayerService,
        MinRpsMatchRepository,
        MinRpsGameOperationLock,
        {
          provide: MinRpsGameRepository,
          useValue: MINRPS_GAME_REPOSITORY_MOCK,
        },
      ],
    }).compile();

    service = module.get<MinRpsMultiplayerService>(MinRpsMultiplayerService);
    matchRepository = module.get<MinRpsMatchRepository>(MinRpsMatchRepository);
  });

  it('creates an independent server-generated participant identity in socket.data', () => {
    const socket = createSocket('socket-1');

    service.handleConnection(socket);

    expect(socket.data.playerId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });

  it('joins as a spectator and returns a participant-scoped initial snapshot', async () => {
    const socket = createSocket('socket-1');
    service.handleConnection(socket);
    const participantId: string = socket.data.playerId!;

    const snapshot = await service.joinMatch(socket, createJoinCommand());

    expect(snapshot.matchId).toBe(GAME_ID);
    expect(snapshot.observers).toEqual([participantId]);
    expect(snapshot.seats[0].playerId).toBe('');
    expect(snapshot.seats[1].playerId).toBe('');
    expect(socket.data.matchId).toBe(GAME_ID);
    expect(socket.join).toHaveBeenCalledExactlyOnceWith(GAME_ID);
    expect(matchRepository.findOne(GAME_ID)?.observers.size).toBe(1);
  });

  it('does not create duplicate participation when the same socket joins the same game again', async () => {
    const socket = createSocket('socket-1');
    await joinSocket(socket);

    const snapshot = await service.joinMatch(socket, createJoinCommand());

    expect(snapshot.observers).toEqual([socket.data.playerId]);
    expect(socket.join).toHaveBeenCalledOnce();
    expect(matchRepository.findOne(GAME_ID)?.observers.size).toBe(1);
  });

  it('publishes detached mutation snapshots in operation order', async () => {
    const socket = createSocket('socket-1');
    const updates: MinRpsMatchState[] = [];
    const subscription = service.matchUpdates$.subscribe((update) => updates.push(update.state));

    await joinSocket(socket);
    await seatSocket(socket, 1);

    expect(updates).toHaveLength(2);
    expect(updates[0].seats[0].occupied).toBe(false);
    expect(updates[1].seats[0]).toMatchObject({ occupied: true, playerId: socket.data.playerId });
    expect(updates[0].observers).toEqual([socket.data.playerId]);

    subscription.unsubscribe();
  });

  it('rejects a concurrent second join from the same socket', async () => {
    const socket = createSocket('socket-1');
    service.handleConnection(socket);
    let releaseLookup: (game: MinRpsGameEntity) => void = () => undefined;
    MINRPS_GAME_REPOSITORY_MOCK.findOne.mockReturnValueOnce(
      new Promise((resolve) => {
        releaseLookup = resolve;
      }),
    );

    const firstJoin = service.joinMatch(socket, createJoinCommand());
    await expect(service.joinMatch(socket, createJoinCommand())).rejects.toBeInstanceOf(ConflictException);

    releaseLookup(new MinRpsGameEntity());
    await expect(firstJoin).resolves.toMatchObject({ matchId: GAME_ID });
    expect(socket.join).toHaveBeenCalledOnce();
  });

  it('rejects joining a different game on an already assigned socket', async () => {
    const socket = createSocket('socket-1');
    await joinSocket(socket);

    await expect(
      service.joinMatch(socket, createJoinCommand('11111111-1111-4111-8111-111111111111')),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(socket.join).toHaveBeenCalledOnce();
  });

  it('cleans up a join when the native room operation fails', async () => {
    const socket = createSocket('socket-1');
    service.handleConnection(socket);
    vi.mocked(socket.join).mockRejectedValueOnce(new Error('room failure'));

    await expect(service.joinMatch(socket, createJoinCommand())).rejects.toThrow('room failure');

    expect(socket.data.matchId).toBeUndefined();
    expect(matchRepository.findOne(GAME_ID)).toBeNull();
    expect(socket.leave).not.toHaveBeenCalled();
  });

  it('does not complete a join when disconnect happens while game lookup is pending', async () => {
    const socket = createSocket('socket-1');
    service.handleConnection(socket);
    let releaseLookup: (game: MinRpsGameEntity) => void = () => undefined;
    MINRPS_GAME_REPOSITORY_MOCK.findOne.mockReturnValueOnce(
      new Promise((resolve) => {
        releaseLookup = resolve;
      }),
    );
    const joinPromise = service.joinMatch(socket, createJoinCommand());
    const disconnectPromise = service.handleDisconnect(socket);

    releaseLookup(new MinRpsGameEntity());
    await expect(joinPromise).rejects.toBeInstanceOf(ConflictException);
    await expect(disconnectPromise).resolves.toBeNull();
    expect(socket.join).not.toHaveBeenCalled();
    expect(matchRepository.findOne(GAME_ID)).toBeNull();
  });

  it('cleans up a native room when disconnect happens while the socket is joining it', async () => {
    const socket = createSocket('socket-1');
    service.handleConnection(socket);
    let completeRoomJoin: () => void = () => undefined;
    vi.mocked(socket.join).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        completeRoomJoin = resolve;
      }),
    );

    const joinPromise = service.joinMatch(socket, createJoinCommand());
    await vi.waitFor(() => {
      expect(socket.join).toHaveBeenCalledWith(GAME_ID);
    });
    const disconnectPromise = service.handleDisconnect(socket);

    completeRoomJoin();
    await expect(joinPromise).rejects.toBeInstanceOf(ConflictException);
    await expect(disconnectPromise).resolves.toBeNull();
    expect(socket.leave).toHaveBeenCalledOnce();
    expect(socket.data.matchId).toBeUndefined();
    expect(matchRepository.findOne(GAME_ID)).toBeNull();
  });

  it('removes a disconnected participant once and clears its socket context', async () => {
    const socket = createSocket('socket-1');
    await joinSocket(socket);
    const updates: MinRpsMatchState[] = [];
    const subscription = service.matchUpdates$.subscribe((update) => updates.push(update.state));

    await service.handleDisconnect(socket);
    await service.handleDisconnect(socket);

    expect(matchRepository.findOne(GAME_ID)).toBeNull();
    expect(socket.data.matchId).toBeUndefined();
    expect(socket.data.joiningMatchId).toBeUndefined();
    expect(updates).toHaveLength(1);
    subscription.unsubscribe();
  });

  it.each(['seat', 'sync'] as const)(
    'rejects a waiting %s operation when the socket disconnects during game lookup',
    async (action) => {
      const socket = createSocket('socket-1');
      await joinSocket(socket);
      let releaseLookup: (game: MinRpsGameEntity) => void = () => undefined;
      MINRPS_GAME_REPOSITORY_MOCK.findOne.mockReturnValueOnce(
        new Promise((resolve) => {
          releaseLookup = resolve;
        }),
      );

      const operation: Promise<MinRpsMatchState> =
        action === 'seat'
          ? service.seatPlayer(socket, { correlationId: CORRELATION_ID, seat: 1 })
          : service.syncMatch(socket, createSyncCommand());
      await vi.waitFor(() => {
        expect(MINRPS_GAME_REPOSITORY_MOCK.findOne).toHaveBeenCalledTimes(2);
      });
      const disconnect = service.handleDisconnect(socket);

      releaseLookup(new MinRpsGameEntity());
      await expect(operation).rejects.toBeInstanceOf(ForbiddenException);
      await disconnect;

      expect(matchRepository.findOne(GAME_ID)).toBeNull();
      expect(socket.data.matchId).toBeUndefined();
    },
  );

  it('starts a new match without restoring volatile participation after a server restart', async () => {
    const firstSocket = createSocket('socket-1');
    await joinSocket(firstSocket);
    await seatSocket(firstSocket, 1);

    const restartedModule: TestingModule = await Test.createTestingModule({
      providers: [
        MinRpsMultiplayerService,
        MinRpsMatchRepository,
        MinRpsGameOperationLock,
        {
          provide: MinRpsGameRepository,
          useValue: MINRPS_GAME_REPOSITORY_MOCK,
        },
      ],
    }).compile();
    const restartedService = restartedModule.get<MinRpsMultiplayerService>(MinRpsMultiplayerService);
    const restartedSocket = createSocket('socket-2');
    restartedService.handleConnection(restartedSocket);

    const snapshot = await restartedService.joinMatch(restartedSocket, createJoinCommand());

    expect(snapshot.seats).toEqual([
      { playerId: '', occupied: false, confirmed: false, move: MinRpsMove.None },
      { playerId: '', occupied: false, confirmed: false, move: MinRpsMove.None },
    ]);
    expect(snapshot.observers).toEqual([restartedSocket.data.playerId]);
  });

  it('derives player identity from socket.data for seating and play', async () => {
    const player1 = createSocket('socket-1');
    const player2 = createSocket('socket-2');
    await joinSocket(player1);
    await joinSocket(player2);
    await seatSocket(player1, 1);
    await seatSocket(player2, 2);
    const match = matchRepository.findOne(GAME_ID);
    if (!match) {
      throw new Error('Expected the match to exist after seating both players');
    }

    const firstMove: MinRpsMatchPlayPayload = {
      correlationId: CORRELATION_ID,
      matchId: GAME_ID,
      playerMove: MinRpsMove.Rock,
      encounterId: match.encounterId,
      roundNumber: match.roundNumber,
    };
    const pendingSnapshot = await service.playMatch(player1, firstMove);
    const playerView = service.projectMatchUpdatedPayload(pendingSnapshot, player1.data.playerId);
    expect(playerView.ownSeat).toBe(1);
    expect(playerView.seats[0].move).toBe(MinRpsMove.Rock);
    expect(playerView.seats[1]).not.toHaveProperty('move');

    const resolvedSnapshot = await service.playMatch(player2, {
      ...firstMove,
      playerMove: MinRpsMove.Paper,
    });
    const resolvedView = service.projectMatchUpdatedPayload(resolvedSnapshot, player2.data.playerId);
    expect(resolvedView.seats[0].move).toBe(MinRpsMove.Rock);
    expect(resolvedView.seats[1].move).toBe(MinRpsMove.Paper);
    expect(resolvedView.result).toBe(2);
    expect(resolvedView.history).toEqual([2]);
  });

  it('advances to a fresh round only after the server-owned result timer expires', async () => {
    vi.useFakeTimers();
    try {
      const player1 = createSocket('socket-1');
      const player2 = createSocket('socket-2');
      await joinSocket(player1);
      await joinSocket(player2);
      await seatSocket(player1, 1);
      await seatSocket(player2, 2);
      const match = matchRepository.findOne(GAME_ID);
      if (!match) {
        throw new Error('Expected the match to exist after seating both players');
      }
      const encounterId: string = match.encounterId;
      const roundNumber: number = match.roundNumber;
      const firstPlay: MinRpsMatchPlayPayload = {
        correlationId: CORRELATION_ID,
        matchId: GAME_ID,
        playerMove: MinRpsMove.Rock,
        encounterId,
        roundNumber,
      };

      await service.playMatch(player1, firstPlay);
      const resultSnapshot = await service.playMatch(player2, {
        ...firstPlay,
        playerMove: MinRpsMove.Paper,
      });
      expect(resultSnapshot.phase).toBe(MinRpsMatchPhase.Result);
      expect(resultSnapshot.history).toHaveLength(1);

      await vi.advanceTimersByTimeAsync(2999);
      expect(matchRepository.findOne(GAME_ID)?.roundNumber).toBe(1);
      await vi.advanceTimersByTimeAsync(1);

      expect(matchRepository.findOne(GAME_ID)?.roundNumber).toBe(2);
      expect(matchRepository.findOne(GAME_ID)?.phase).toBe('PLAYING');
      expect(matchRepository.findOne(GAME_ID)?.resultHistory).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('cancels a result timer when a player releases their seat', async () => {
    vi.useFakeTimers();
    try {
      const player1 = createSocket('socket-1');
      const player2 = createSocket('socket-2');
      await joinSocket(player1);
      await joinSocket(player2);
      await seatSocket(player1, 1);
      await seatSocket(player2, 2);
      const match = matchRepository.findOne(GAME_ID);
      if (!match) {
        throw new Error('Expected the match to exist after seating both players');
      }
      const playCommand: MinRpsMatchPlayPayload = {
        correlationId: CORRELATION_ID,
        matchId: GAME_ID,
        playerMove: MinRpsMove.Rock,
        encounterId: match.encounterId,
        roundNumber: match.roundNumber,
      };
      await service.playMatch(player1, playCommand);
      await service.playMatch(player2, { ...playCommand, playerMove: MinRpsMove.Paper });
      await service.releasePlayer(player1, { correlationId: CORRELATION_ID });

      await vi.advanceTimersByTimeAsync(3000);

      expect(matchRepository.findOne(GAME_ID)?.phase).toBe('WAITING');
      expect(matchRepository.findOne(GAME_ID)?.roundNumber).toBe(0);
      expect(matchRepository.findOne(GAME_ID)?.resultHistory).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it.each([true, false])('serializes a concurrent release and play command (releaseFirst=%s)', async (releaseFirst) => {
    const player1 = createSocket('socket-1');
    const player2 = createSocket('socket-2');
    await joinSocket(player1);
    await joinSocket(player2);
    await seatSocket(player1, 1);
    await seatSocket(player2, 2);
    const match = matchRepository.findOne(GAME_ID);
    if (!match) {
      throw new Error('Expected the match to exist after seating both players');
    }

    const playCommand: MinRpsMatchPlayPayload = {
      correlationId: CORRELATION_ID,
      matchId: GAME_ID,
      playerMove: MinRpsMove.Rock,
      encounterId: match.encounterId,
      roundNumber: match.roundNumber,
    };
    const outcomes: PromiseSettledResult<MinRpsMatchState>[] = releaseFirst
      ? await Promise.allSettled([
          service.releasePlayer(player1, { correlationId: CORRELATION_ID }),
          service.playMatch(player1, playCommand),
        ])
      : await Promise.allSettled([
          service.playMatch(player1, playCommand),
          service.releasePlayer(player1, { correlationId: CORRELATION_ID }),
        ]);

    expect(outcomes[0].status).toBe('fulfilled');
    expect(outcomes.at(-1)?.status).toBe(releaseFirst ? 'rejected' : 'fulfilled');
    expect(matchRepository.findOne(GAME_ID)).toMatchObject({
      phase: MinRpsMatchPhase.Waiting,
      encounterId: '',
      roundNumber: 0,
      resultHistory: [],
    });
    expect(matchRepository.findOne(GAME_ID)?.player1.id).toBe('');
    expect(matchRepository.findOne(GAME_ID)?.player1.move).toBe(MinRpsMove.None);
    expect(matchRepository.findOne(GAME_ID)?.player2.move).toBe(MinRpsMove.None);
    expect(matchRepository.findOne(GAME_ID)?.observers.has(player1.data.playerId!)).toBe(true);
  });

  it('serializes competing seat requests so only one observer takes a free seat', async () => {
    const firstSocket = createSocket('socket-1');
    const secondSocket = createSocket('socket-2');
    await joinSocket(firstSocket);
    await joinSocket(secondSocket);

    const results = await Promise.allSettled([
      service.seatPlayer(firstSocket, { correlationId: CORRELATION_ID, seat: 1 }),
      service.seatPlayer(secondSocket, { correlationId: CORRELATION_ID, seat: 1 }),
    ]);

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
    expect(matchRepository.findOne(GAME_ID)?.player1.id).toMatch(
      new RegExp(`^(${firstSocket.data.playerId}|${secondSocket.data.playerId})$`),
    );
    expect(matchRepository.findOne(GAME_ID)?.observers.size).toBe(1);
    const rejection = results.find((result) => result.status === 'rejected');
    expect(rejection).toMatchObject({ reason: expect.objectContaining({ message: 'MINRPS_SEAT_OCCUPIED' }) });
  });

  it('rejects a participant already seated from claiming another free seat', async () => {
    const socket = createSocket('socket-1');
    await joinSocket(socket);
    await seatSocket(socket, 1);

    await expect(seatSocket(socket, 2)).rejects.toMatchObject({ message: 'MINRPS_INVALID_ROLE' });
    expect(matchRepository.findOne(GAME_ID)?.player2.id).toBe('');
  });

  it('uses socket.data to identify the recipient of a sync snapshot', async () => {
    const socket = createSocket('socket-1');
    await joinSocket(socket);

    const snapshot = await service.syncMatch(socket, createSyncCommand());

    expect(snapshot.observers).toEqual([socket.data.playerId]);
    expect(service.projectMatchUpdatedPayload(snapshot, socket.data.playerId).ownSeat).toBeNull();
  });

  it('rejects sync from a socket that has not joined a game', async () => {
    const socket = createSocket('socket-1');
    service.handleConnection(socket);

    await expect(service.syncMatch(socket, createSyncCommand())).rejects.toBeInstanceOf(ForbiddenException);
  });
});
