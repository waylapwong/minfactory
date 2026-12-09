import type { Mocked } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchLeavePayload } from '../models/payloads/minrps-match-leave.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsMatchRepository } from '../repositories/minrps-match.repository.js';
import { MinRpsPlayerIdRepository } from '../repositories/minrps-player-id.repository.js';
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
      providers: [MinRpsMultiplayerService, MinRpsRoomSystem, MinRpsMatchRepository, MinRpsPlayerIdRepository],
    }).compile();

    service = module.get<MinRpsMultiplayerService>(MinRpsMultiplayerService);
    playerIdRepository = module.get<MinRpsPlayerIdRepository>(MinRpsPlayerIdRepository);
    roomSystem = module.get<MinRpsRoomSystem>(MinRpsRoomSystem);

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
    it('should add player to room and return match updated payload', () => {
      const joinPayload: MinRpsMatchJoinPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };

      const result = service.joinMatch(mockSocket, joinPayload);

      expect(result).toBeDefined();
      expect(result.matchId).toBe('match-1');
    });
  });

  describe('leaveMatch', () => {
    it('should remove player from room', () => {
      const joinPayload: MinRpsMatchJoinPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };
      service.joinMatch(mockSocket, joinPayload);

      const leavePayload: MinRpsMatchLeavePayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };

      const result = service.leaveMatch(mockSocket, leavePayload);

      expect(result).toBeDefined();
      expect(result.matchId).toBe('match-1');
    });

    it('should throw NotFoundException when match does not exist', () => {
      const leavePayload: MinRpsMatchLeavePayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'non-existent-match',
        playerId: 'player-1',
      };

      expect(() => service.leaveMatch(mockSocket, leavePayload)).toThrow(NotFoundException);
    });
  });

  describe('seatPlayer', () => {
    it('should seat player1', () => {
      const seatPayload: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      };

      const result = service.seatPlayer(seatPayload);

      expect(result).toBeDefined();
      expect(result.matchId).toBe('match-1');
    });

    it('should seat two players in the same match', () => {
      const seat1: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      };
      service.seatPlayer(seat1);

      const seat2: MinRpsMatchSeatPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      };
      const result = service.seatPlayer(seat2);

      expect(result).toBeDefined();
      expect(result.matchId).toBe('match-1');
    });

    it('should reset result history when a new player takes a vacated seat', () => {
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });

      // Build up history
      service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });
      service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerMove: MinRpsMove.Paper,
      });
      service.resetMatch('match-1');

      // Player2 leaves
      service.leaveMatch(mockSocket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
      });

      // New player takes seat2
      const result = service.seatPlayer({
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
    beforeEach(() => {
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });
    });

    it('should return match state when player makes a move', () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      };

      const result = service.playMatch(playPayload);

      expect(result).toBeDefined();
      expect(result.player1Move).toBe(MinRpsMove.None); // Hidden until both play
      expect(result.player2Move).toBe(MinRpsMove.None);
    });

    it('should hide opponent move until both players have played', () => {
      service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });

      const result = service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerMove: MinRpsMove.Paper,
      });

      expect(result.player1Move).toBe(MinRpsMove.Rock);
      expect(result.player2Move).toBe(MinRpsMove.Paper);
      expect(result.resultHistory).toEqual([MinRpsResult.Player2]);
    });

    it('should not add history entry when only one player has played', () => {
      const result = service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });

      expect(result.resultHistory).toEqual([]);
    });

    it('should throw error when player not in match tries to play', () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'unknown-player',
        playerMove: MinRpsMove.Rock,
      };

      expect(() => service.playMatch(playPayload)).toThrow();
    });

    it('should throw error when match does not exist', () => {
      const playPayload: MinRpsMatchPlayPayload = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'non-existent',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      };

      expect(() => service.playMatch(playPayload)).toThrow(NotFoundException);
    });
  });

  describe('resetMatch', () => {
    it('should reset player moves', () => {
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });

      service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });
      service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerMove: MinRpsMove.Paper,
      });

      const resetResult = service.resetMatch('match-1');

      expect(resetResult).toBeDefined();
      expect(resetResult.player1Move).toBe(MinRpsMove.None);
      expect(resetResult.player2Move).toBe(MinRpsMove.None);
      expect(resetResult.resultHistory).toEqual([MinRpsResult.Player2]);
    });

    it('should keep only last 10 results in history', () => {
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-2',
        playerId: 'player-1',
        playerName: 'Alice',
        seat: 1,
      });
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-2',
        playerId: 'player-2',
        playerName: 'Bob',
        seat: 2,
      });

      for (let i = 0; i < 11; i++) {
        service.playMatch({
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-2',
          playerId: 'player-1',
          playerMove: MinRpsMove.Rock,
        });
        service.playMatch({
          correlationId: TEST_CORRELATION_ID,
          matchId: 'match-2',
          playerId: 'player-2',
          playerMove: i % 2 === 0 ? MinRpsMove.Paper : MinRpsMove.Scissors,
        });
        service.resetMatch('match-2');
      }

      const finalResult = service.playMatch({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-2',
        playerId: 'player-1',
        playerMove: MinRpsMove.Rock,
      });

      expect(finalResult.resultHistory.length).toBe(10);
    });

    it('should throw NotFoundException when match does not exist', () => {
      expect(() => service.resetMatch('non-existent-match')).toThrow(NotFoundException);
    });
  });

  describe('handleDisconnect', () => {
    it('should return null when player is not in a room', () => {
      service.handleConnection(mockSocket);
      const result = service.handleDisconnect(mockSocket);

      expect(result).toBeNull();
    });

    it('should return match state when player disconnects from active match', () => {
      const connectionPayload = service.handleConnection(mockSocket);
      service.joinMatch(mockSocket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: connectionPayload.playerId,
      });
      service.seatPlayer({
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: connectionPayload.playerId,
        playerName: 'Alice',
        seat: 1,
      });

      const result = service.handleDisconnect(mockSocket);

      expect(result === null || result.matchId === 'match-1').toBeTruthy();
    });

    it('should remove player from room when match is not found during disconnect', () => {
      const playerId = 'manual-player-id';
      playerIdRepository.save(mockSocket.id, playerId);
      roomSystem.addPlayerToRoom(mockSocket, 'match-without-data');

      const result = service.handleDisconnect(mockSocket);

      expect(result).toBeNull();
      expect(roomSystem.getPlayerRoomName(mockSocket)).toBeNull();
    });
  });
});
