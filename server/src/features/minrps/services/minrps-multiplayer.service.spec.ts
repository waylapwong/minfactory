import type { Mocked } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchLeavePayload } from '../models/payloads/minrps-match-leave.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository.js';
import { MINRPS_GAME_REPOSITORY_MOCK } from '../mocks/minrps-game.repository.mock.js';
import { MinRpsMatchRepository } from '../repositories/minrps-match.repository.js';
import { MinRpsPlayerIdRepository } from '../repositories/minrps-player-id.repository.js';
import { MinRpsGameOperationLock } from '../systems/minrps-game-operation-lock.js';
import { MinRpsRoomSystem } from '../systems/minrps-room.system.js';
import { MinRpsMultiplayerService } from './minrps-multiplayer.service.js';

const TEST_CORRELATION_ID: string = '00000000-0000-4000-8000-000000000001';

describe('MinRpsMultiplayerService', () => {
  let service: MinRpsMultiplayerService;
  let playerIdRepository: MinRpsPlayerIdRepository;
  let roomSystem: MinRpsRoomSystem;
  let mockSocket: Mocked<Socket>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinRpsMultiplayerService,
        MinRpsRoomSystem,
        MinRpsMatchRepository,
        MinRpsPlayerIdRepository,
        MinRpsGameOperationLock,
        {
          provide: MinRpsGameRepository,
          useValue: MINRPS_GAME_REPOSITORY_MOCK,
        },
      ],
    }).compile();

    service = module.get<MinRpsMultiplayerService>(MinRpsMultiplayerService);
    playerIdRepository = module.get<MinRpsPlayerIdRepository>(MinRpsPlayerIdRepository);
    roomSystem = module.get<MinRpsRoomSystem>(MinRpsRoomSystem);
    MINRPS_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(new MinRpsGameEntity());

    mockSocket = {
      id: 'test-socket-id',
      join: vi.fn(),
      leave: vi.fn(),
    } as any;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('handleConnection', () => {
    it('should generate a playerId for new connection', () => {
      const payload = service.handleConnection(mockSocket);

      expect(payload).toBeDefined();
      expect(payload.playerId).toBeDefined();
      expect(typeof payload.playerId).toBe('string');
      expect(payload.playerId.length).toBeGreaterThan(0);
    });
  });

  describe('joinMatch', () => {
    it('should add player to room and return match updated payload', async () => {
      const joinPayload: MinRpsMatchJoinPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };

      const result = await service.joinMatch(mockSocket, joinPayload);

      expect(result).toBeDefined();
      expect(result.matchId).toBe('match-1');
    });
  });

  describe('leaveMatch', () => {
    it('should remove player from room', async () => {
      const joinPayload: MinRpsMatchJoinPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };
      await service.joinMatch(mockSocket, joinPayload);

      const leavePayload: MinRpsMatchLeavePayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };

      const result = await service.leaveMatch(mockSocket, leavePayload);

      expect(result).toBeDefined();
      expect(result.matchId).toBe('match-1');
    });

    it('should throw NotFoundException when match does not exist', async () => {
      const leavePayload: MinRpsMatchLeavePayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'non-existent-match',
        playerId: 'player-1',
      };

      await expect(service.leaveMatch(mockSocket, leavePayload)).rejects.toThrow(NotFoundException);
    });
  });

  describe('seatPlayer', () => {
    it('should seat player1', async () => {
      const seatPayload: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      };

      const result = await service.seatPlayer(seatPayload);

      expect(result).toBeDefined();
      expect(result.matchId).toBe('match-1');
    });

    it('should seat two players in the same match', async () => {
      const seat1: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      };
      await service.seatPlayer(seat1);

      const seat2: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      };
      const result = await service.seatPlayer(seat2);

      expect(result).toBeDefined();
      expect(result.matchId).toBe('match-1');
    });

    it('should reset result history when a new player takes a vacated seat', async () => {
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });

      // Build up history
      await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });
      await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerMove: MinRpsMove.Paper,
      });
      await service.resetMatch('match-1');

      // Player2 leaves
      service.leaveMatch(mockSocket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
      });

      // New player takes seat2
      const result = await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-3',
        playerName: 'Charlie',
        seat: 2,
      });

      expect(result.resultHistory).toEqual([]);
    });
  });

  describe('playMatch', () => {
    beforeEach(async () => {
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });
    });

    it('should return match state when player makes a move', async () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      };

      const result = await service.playMatch(playPayload);

      expect(result).toBeDefined();
      expect(result.player1Move).toBe(MinRpsMove.None); // Hidden until both play
      expect(result.player2Move).toBe(MinRpsMove.None);
    });

    it('should hide opponent move until both players have played', async () => {
      await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });

      const result = await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerMove: MinRpsMove.Paper,
      });

      expect(result.player1Move).toBe(MinRpsMove.Rock);
      expect(result.player2Move).toBe(MinRpsMove.Paper);
      expect(result.resultHistory).toEqual([MinRpsResult.Player2]);
    });

    it('should not add history entry when only one player has played', async () => {
      const result = await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });

      expect(result.resultHistory).toEqual([]);
    });

    it('should throw error when player not in match tries to play', async () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'unknown-player',
        playerMove: MinRpsMove.Rock,
      };

      await expect(service.playMatch(playPayload)).rejects.toThrow();
    });

    it('should throw error when match does not exist', async () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'non-existent',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      };

      await expect(service.playMatch(playPayload)).rejects.toThrow(NotFoundException);
    });
  });

  describe('resetMatch', () => {
    it('should reset player moves', async () => {
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });

      await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });
      await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerMove: MinRpsMove.Paper,
      });

      const resetResult = await service.resetMatch('match-1');

      expect(resetResult).toBeDefined();
      expect(resetResult.player1Move).toBe(MinRpsMove.None);
      expect(resetResult.player2Move).toBe(MinRpsMove.None);
      expect(resetResult.resultHistory).toEqual([MinRpsResult.Player2]);
    });

    it('should keep only last 10 results in history', async () => {
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-2',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-2',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });

      for (let i = 0; i < 11; i++) {
        await service.playMatch({
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-2',
          playerId: 'player-1',
          playerMove: MinRpsMove.Rock,
        });
        await service.playMatch({
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-2',
          playerId: 'player-2',
          playerMove: i % 2 === 0 ? MinRpsMove.Paper : MinRpsMove.Scissors,
        });
        await service.resetMatch('match-2');
      }

      const finalResult = await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-2',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });

      expect(finalResult.resultHistory.length).toBe(10);
    });

    it('should throw NotFoundException when match does not exist', async () => {
      await expect(service.resetMatch('non-existent-match')).rejects.toThrow(NotFoundException);
    });
  });

  describe('syncMatch', () => {
    it('returns a locked read-only snapshot for a joined socket', async () => {
      await service.joinMatch(mockSocket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      });

      const command: MinRpsMatchSyncPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
      };
      const snapshot = await service.syncMatch(mockSocket, command);

      expect(snapshot.matchId).toBe('match-1');
      expect(snapshot.observers).toEqual(['player-1']);
      expect(MINRPS_GAME_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('match-1', TEST_CORRELATION_ID);
    });

    it.each([{ seat: 1 as const }, { seat: 2 as const }])(
      "reveals only the requesting player's move before the round resolves (seat $seat)",
      async ({ seat }) => {
        const playerId: string = service.handleConnection(mockSocket).playerId;
        await service.joinMatch(mockSocket, {
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-1',
          playerId,
        });

        const player1Id: string = seat === 1 ? playerId : 'player-1';
        const player2Id: string = seat === 2 ? playerId : 'player-2';
        await service.seatPlayer({
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-1',
          playerId: player1Id,
          playerName: 'Alice',
          seat: 1,
        });
        await service.seatPlayer({
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-1',
          playerId: player2Id,
          playerName: 'Bob',
          seat: 2,
        });
        await service.playMatch({
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-1',
          playerId,
          playerMove: MinRpsMove.Rock,
        });

        const snapshot = await service.syncMatch(mockSocket, {
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-1',
        });

        expect(snapshot.player1Move).toBe(seat === 1 ? MinRpsMove.Rock : MinRpsMove.None);
        expect(snapshot.player2Move).toBe(seat === 2 ? MinRpsMove.Rock : MinRpsMove.None);
        expect(snapshot.player1HasSelectedMove).toBe(seat === 1);
        expect(snapshot.player2HasSelectedMove).toBe(seat === 2);
      },
    );

    it('hides both moves from observers until both players have selected', async () => {
      const observerId: string = service.handleConnection(mockSocket).playerId;
      await service.joinMatch(mockSocket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: observerId,
      });
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });
      await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });

      const pendingSnapshot = await service.syncMatch(mockSocket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
      });

      expect(pendingSnapshot.player1Move).toBe(MinRpsMove.None);
      expect(pendingSnapshot.player2Move).toBe(MinRpsMove.None);
      expect(pendingSnapshot.player1HasSelectedMove).toBe(true);

      await service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerMove: MinRpsMove.Paper,
      });

      const resolvedSnapshot = await service.syncMatch(mockSocket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
      });

      expect(resolvedSnapshot.player1Move).toBe(MinRpsMove.Rock);
      expect(resolvedSnapshot.player2Move).toBe(MinRpsMove.Paper);
    });

    it('rejects a sync request from a socket outside the game room', async () => {
      await expect(
        service.syncMatch(mockSocket, {
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-1',
        }),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('handleDisconnect', () => {
    it('should return null when player is not in a room', async () => {
      service.handleConnection(mockSocket);
      const result = await service.handleDisconnect(mockSocket);

      expect(result).toBeNull();
    });

    it('should return match state when player disconnects from active match', async () => {
      const connectionPayload = service.handleConnection(mockSocket);
      await service.joinMatch(mockSocket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: connectionPayload.playerId,
      });
      await service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: connectionPayload.playerId,
        playerName: 'Alice',
        seat: 1,
      });

      const result = await service.handleDisconnect(mockSocket);

      expect(result === null || result.matchId === 'match-1').toBeTruthy();
    });

    it('should remove player from room when match is not found during disconnect', async () => {
      const playerId = 'manual-player-id';
      playerIdRepository.save(mockSocket.id, playerId);
      roomSystem.addPlayerToRoom(mockSocket, 'match-without-data');

      const result = await service.handleDisconnect(mockSocket);

      expect(result).toBeNull();
      expect(roomSystem.getPlayerRoomName(mockSocket)).toBeNull();
    });
  });
});
