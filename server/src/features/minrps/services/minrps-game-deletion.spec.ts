import { Test, TestingModule } from '@nestjs/testing';
import { Socket } from 'socket.io';
import { MinRpsGameNotEmptyException } from '../errors/exceptions/minrps-game-not-empty.exception.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository.js';
import { MinRpsMatchRepository } from '../repositories/minrps-match.repository.js';
import { MinRpsGameService } from './minrps-game.service.js';
import { MinRpsMultiplayerService } from './minrps-multiplayer.service.js';
import { MinRpsGameOperationLock } from '../systems/minrps-game-operation-lock.js';
import { MinRpsPlayerIdRepository } from '../repositories/minrps-player-id.repository.js';
import { MinRpsRoomSystem } from '../systems/minrps-room.system.js';

const GAME_ID: string = 'abcdefab-cdef-4abc-8def-abcdefabcdef';
const CORRELATION_ID: string = '00000000-0000-4000-8000-000000000002';

describe('minRPS game deletion and multiplayer operations', () => {
  let gameService: MinRpsGameService;
  let multiplayerService: MinRpsMultiplayerService;
  let matchRepository: MinRpsMatchRepository;
  let roomSystem: MinRpsRoomSystem;
  let gameExists: boolean;

  beforeEach(async () => {
    gameExists = true;
    const gameRepository = {
      findOne: vi.fn(() => Promise.resolve(gameExists ? new MinRpsGameEntity() : null)),
      delete: vi.fn(() => {
        if (!gameExists) {
          return Promise.resolve(false);
        }
        gameExists = false;
        return Promise.resolve(true);
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinRpsGameService,
        MinRpsMultiplayerService,
        MinRpsMatchRepository,
        MinRpsPlayerIdRepository,
        MinRpsRoomSystem,
        MinRpsGameOperationLock,
        { provide: MinRpsGameRepository, useValue: gameRepository },
      ],
    }).compile();

    gameService = module.get<MinRpsGameService>(MinRpsGameService);
    multiplayerService = module.get<MinRpsMultiplayerService>(MinRpsMultiplayerService);
    matchRepository = module.get<MinRpsMatchRepository>(MinRpsMatchRepository);
    roomSystem = module.get<MinRpsRoomSystem>(MinRpsRoomSystem);
  });

  it('keeps the game when Join is ordered before DELETE', async () => {
    const socket = { id: 'socket-1', join: vi.fn(), leave: vi.fn() } as unknown as Socket;
    const join: MinRpsMatchJoinPayload = {
      correlationId: CORRELATION_ID,
      matchId: GAME_ID.toUpperCase(),
      playerId: 'player-1',
    };

    const joinResult = multiplayerService.joinMatch(socket, join);
    const deletion = gameService.deleteGame(GAME_ID, CORRELATION_ID);

    await expect(joinResult).resolves.toMatchObject({ matchId: GAME_ID, observers: ['player-1'] });
    await expect(deletion).rejects.toBeInstanceOf(MinRpsGameNotEmptyException);
    expect(matchRepository.findOne(GAME_ID)?.observers.has('player-1')).toBe(true);
    expect(roomSystem.getPlayerRoomName(socket)).toBe(GAME_ID);
  });

  it('rejects Join when DELETE is ordered first and removes any match state', async () => {
    const socket = { id: 'socket-1', join: vi.fn(), leave: vi.fn() } as unknown as Socket;
    const join: MinRpsMatchJoinPayload = {
      correlationId: CORRELATION_ID,
      matchId: GAME_ID,
      playerId: 'player-1',
    };

    const deletion = gameService.deleteGame(GAME_ID, CORRELATION_ID);
    const joining = multiplayerService.joinMatch(socket, join);

    await expect(deletion).resolves.toBeUndefined();
    await expect(joining).rejects.toThrow('MINRPS.GAME.NOT_FOUND');
    expect(matchRepository.findOne(GAME_ID)).toBeNull();
    expect(roomSystem.getPlayerRoomName(socket)).toBeNull();
    expect(socket.join).not.toHaveBeenCalled();
  });

  it('rejects DELETE after a concurrent Seat occupies the game', async () => {
    const seat: MinRpsMatchSeatPayload = {
      correlationId: CORRELATION_ID,
      matchId: GAME_ID,
      playerId: 'player-1',
      playerName: 'Player 1',
      seat: 1,
    };

    await multiplayerService.seatPlayer(seat);
    await expect(gameService.deleteGame(GAME_ID, CORRELATION_ID)).rejects.toBeInstanceOf(MinRpsGameNotEmptyException);
    expect(gameExists).toBe(true);
    expect(matchRepository.findOne(GAME_ID)?.player1.id).toBe('player-1');
  });
});
