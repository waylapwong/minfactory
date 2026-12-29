import { Test, TestingModule } from '@nestjs/testing';
import { MINPOKER_DECK_REPOSITORY_MOCK } from '../mocks/minpoker-deck.repository.mock.js';
import { MINPOKER_GAME_REPOSITORY_MOCK } from '../mocks/minpoker-game.repository.mock.js';
import { MINPOKER_MATCH_REPOSITORY_MOCK } from '../mocks/minpoker-match.repository.mock.js';
import { MINPOKER_PLAYER_ID_REPOSITORY_MOCK } from '../mocks/minpoker-player-id.repository.mock.js';
import { MINPOKER_ROOM_SYSTEM_MOCK } from '../mocks/minpoker-room.system.mock.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerPauseCommand } from '../models/commands/minpoker-pause.command.js';
import { MinPokerResumeCommand } from '../models/commands/minpoker-resume.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerPlayer } from '../models/domains/minpoker-player.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinFactoryUserEntity } from '../../minfactory/models/entities/minfactory-user.entity.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MINFACTORY_ACCOUNT_DELETION_SERVICE_MOCK } from '../../minfactory/mocks/minfactory-account-deletion.service.mock.js';
import { MinFactoryAccountDeletionService } from '../../minfactory/services/minfactory-account-deletion.service.js';
import { MinPokerDeckRepository } from '../repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from '../repositories/minpoker-match.repository.js';
import { MinPokerPlayerIdRepository } from '../repositories/minpoker-player-id.repository.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';
import { MinPokerTournamentService } from './minpoker-tournament.service.js';

const TEST_CORRELATION_ID: string = '00000000-0000-4000-8000-000000000001';

describe('MinpokerTournamentService', () => {
  let service: MinPokerTournamentService;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinPokerTournamentService,
        {
          provide: MinFactoryAccountDeletionService,
          useValue: MINFACTORY_ACCOUNT_DELETION_SERVICE_MOCK,
        },
        { provide: MinPokerDeckRepository, useValue: MINPOKER_DECK_REPOSITORY_MOCK },
        { provide: MinPokerGameRepository, useValue: MINPOKER_GAME_REPOSITORY_MOCK },
        { provide: MinPokerMatchRepository, useValue: MINPOKER_MATCH_REPOSITORY_MOCK },
        { provide: MinPokerPlayerIdRepository, useValue: MINPOKER_PLAYER_ID_REPOSITORY_MOCK },
        { provide: MinPokerRoomSystem, useValue: MINPOKER_ROOM_SYSTEM_MOCK },
      ],
    }).compile();

    service = module.get<MinPokerTournamentService>(MinPokerTournamentService);
    MINPOKER_MATCH_REPOSITORY_MOCK.save.mockImplementation((match: MinPokerGame) => match);
    MINPOKER_GAME_REPOSITORY_MOCK.findAllByCreator.mockResolvedValue([]);
    MINPOKER_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);
    MINPOKER_MATCH_REPOSITORY_MOCK.findAll.mockReturnValue([]);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('handleStartCommand()', () => {
    it('rejects tournament start in v0.2.0 without mutating runtime state', async () => {
      await expect(service.handleStartCommand()).rejects.toThrow('Tournament start is not available in v0.2.0');

      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });
  });

  describe('deleteUserResources()', () => {
    it('deletes owned games and their runtime resources, removes waiting participants, and anonymizes started ones', async () => {
      const ownedGame = Object.assign(new MinPokerGameEntity(), { id: 'owned-game' });
      const ownedMatch = new MinPokerGame({ creatorId: 'user-1', id: 'owned-game' });
      const waitingMatch = new MinPokerGame({
        creatorId: 'other-user',
        id: 'waiting-game',
        observers: new Map([['user-1', new MinPokerPlayer({ id: 'user-1', name: 'Waiting Player' })]]),
      });
      const activePlayer = new MinPokerPlayer({ id: 'user-1', name: 'Active Player', seat: 0 });
      const activeMatch = new MinPokerGame({
        creatorId: 'other-user',
        id: 'active-game',
        players: [activePlayer, null, null, null, null, null],
        status: MinPokerGameStatus.Active,
      });
      MINPOKER_GAME_REPOSITORY_MOCK.findAllByCreator.mockResolvedValue([ownedGame]);
      MINPOKER_MATCH_REPOSITORY_MOCK.findAll.mockReturnValue([ownedMatch, waitingMatch, activeMatch]);

      await service.deleteUserResources('user-1', TEST_CORRELATION_ID);

      expect(MINPOKER_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('owned-game', TEST_CORRELATION_ID);
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('owned-game');
      expect(MINPOKER_DECK_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('owned-game');
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removeRoom).toHaveBeenCalledWith('owned-game');
      expect(waitingMatch.isObserver('user-1')).toBe(false);
      expect(activePlayer.id).not.toBe('user-1');
      expect(activePlayer.name).toBe('');
      expect(MINPOKER_PLAYER_ID_REPOSITORY_MOCK.deleteByPlayerId).toHaveBeenCalledWith('user-1');
      expect(MINPOKER_ROOM_SYSTEM_MOCK.disconnectPlayerById).toHaveBeenCalledWith('user-1');
    });

    it('registers the cleanup with the platform account-deletion process', () => {
      service.onModuleInit();

      expect(MINFACTORY_ACCOUNT_DELETION_SERVICE_MOCK.registerCleanup).toHaveBeenCalledWith(
        'minpoker',
        expect.any(Function),
      );
    });
  });

  describe('handleConnectionCommand()', () => {
    it('should register the loaded user id as player id for socket', () => {
      const socket = { data: {}, id: 'socket-1' } as any;
      const user = Object.assign(new MinFactoryUser(), { id: 'user-1', role: UserRole.User });

      const result = service.handleConnectionCommand(socket, user);

      expect(result.playerId).toBe('user-1');
      expect(socket.data.playerId).toBe('user-1');
      expect(MINPOKER_PLAYER_ID_REPOSITORY_MOCK.save).toHaveBeenCalledWith('socket-1', 'user-1');
    });

    describe('handlePauseCommand() and handleResumeCommand()', () => {
      it('rejects legacy tournament controls without mutating match state', async () => {
        const match = new MinPokerGame({ id: 'game-1', status: MinPokerGameStatus.Active });
        const socket = { data: { playerId: 'creator-1' }, id: 'socket-1' } as any;
        const pauseCommand: MinPokerPauseCommand = {
          correlationId: TEST_CORRELATION_ID,
          matchId: 'game-1',
          playerId: 'creator-1',
        };
        const resumeCommand: MinPokerResumeCommand = {
          correlationId: TEST_CORRELATION_ID,
          matchId: 'game-1',
          playerId: 'creator-1',
        };
        MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

        await expect(service.handlePauseCommand(socket, pauseCommand)).rejects.toThrow(
          'Tournament controls are not available in v0.2.0',
        );
        await expect(service.handleResumeCommand(socket, resumeCommand)).rejects.toThrow(
          'Tournament controls are not available in v0.2.0',
        );

        expect(match.status).toBe(MinPokerGameStatus.Active);
        expect(MINPOKER_GAME_REPOSITORY_MOCK.updateStatus).not.toHaveBeenCalled();
        expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
      });
    });
  });

  describe('handleJoinCommand()', () => {
    it('should add player as observer to existing poker table room', async () => {
      const socket = {
        data: { playerId: 'player-1' },
        id: 'socket-1',
        join: vi.fn(),
        leave: vi.fn(),
      } as any;
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
      };
      const creator = Object.assign(new MinFactoryUserEntity(), { id: 'creator-1' });
      const entity = Object.assign(new MinPokerGameEntity(), {
        bigBlind: 2,
        createdAt: new Date('2026-03-27T10:00:00.000Z'),
        creator,
        id: 'match-1',
        name: 'Table 1',
        smallBlind: 1,
        status: MinPokerGameStatus.Waiting,
        tableSize: 6,
      });

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(entity);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      const result = await service.handleJoinCommand(socket, command);

      expect(MINPOKER_ROOM_SYSTEM_MOCK.removePlayerFromAllRooms).toHaveBeenCalledWith(socket);
      expect(MINPOKER_ROOM_SYSTEM_MOCK.addPlayerToRoom).toHaveBeenCalledWith(socket, 'match-1');
      expect(MINPOKER_GAME_REPOSITORY_MOCK.findOne).toHaveBeenCalledWith('match-1', TEST_CORRELATION_ID);
      expect(result.matchId).toBe('match-1');
      expect(result.observers.map((observer) => observer.id)).toEqual(['player-1']);
    });

    it('should reject join when payload playerId does not match socket playerId', async () => {
      const socket = { data: { playerId: 'player-1' }, id: 'socket-1' } as any;
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        playerName: 'Bob',
      };
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      await expect(service.handleJoinCommand(socket, command)).rejects.toThrow('Player id mismatch');
    });

    it('should throw ForbiddenException when socket is not bound to a player', async () => {
      const socket = { data: {}, id: 'socket-1' } as any;
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
      };
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue(null);

      await expect(service.handleJoinCommand(socket, command)).rejects.toThrow('Socket is not bound to a player');
    });

    it('should resize players array when entity tableSize differs from default', async () => {
      const socket = {
        data: { playerId: 'player-1' },
        id: 'socket-1',
        join: vi.fn(),
        leave: vi.fn(),
      } as any;
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
      };
      const creator = Object.assign(new MinFactoryUserEntity(), { id: 'creator-1' });
      const entity = Object.assign(new MinPokerGameEntity(), {
        bigBlind: 4,
        createdAt: new Date('2026-03-27T10:00:00.000Z'),
        creator,
        id: 'match-1',
        name: 'Big Table',
        smallBlind: 2,
        status: MinPokerGameStatus.Waiting,
        tableSize: 9,
      });

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(entity);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      const result = await service.handleJoinCommand(socket, command);

      expect(result.matchId).toBe('match-1');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledWith(expect.objectContaining({ tableSize: 9 }));
    });
  });

  describe('handleSeatCommand()', () => {
    it('should seat observer on selected free seat and return updated event', async () => {
      const socket = { data: { playerId: 'player-1' }, id: 'socket-1' } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      match.addObserver('player-1', 'Alice');
      const command: MinPokerSeatCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        seat: 3,
      };

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      const result = await service.handleSeatCommand(socket, command);

      expect(result.updatedEvent.matchId).toBe('match-1');
      expect(result.updatedEvent.players).toEqual([
        expect.objectContaining({ id: 'player-1', name: 'Alice', seat: 3 }),
      ]);
      expect(result.updatedEvent.observers).toEqual([]);
      expect(MINPOKER_DECK_REPOSITORY_MOCK.findOne).not.toHaveBeenCalled();
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });

    it('should reject seating in an active legacy match without initializing cards', async () => {
      const socket = { data: { playerId: 'player-2' }, id: 'socket-2' } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1', status: MinPokerGameStatus.Active });
      match.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);
      match.addObserver('player-2', 'Bob');
      const command: MinPokerSeatCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        seat: 1,
      };

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-2');

      await expect(service.handleSeatCommand(socket, command)).rejects.toThrow(
        'Tournament seating is not available after the start',
      );

      expect(match.players[1]).toBeNull();
      expect(MINPOKER_DECK_REPOSITORY_MOCK.findOne).not.toHaveBeenCalled();
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });

    it('should not inspect or create a deck when seating another player', async () => {
      const socket = { data: { playerId: 'player-3' }, id: 'socket-3' } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      match.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);
      match.seatPlayer(new MinPokerPlayer({ id: 'player-2', name: 'Bob' }), 1);
      match.addObserver('player-3', 'Charlie');
      const command: MinPokerSeatCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-3',
        seat: 2,
      };

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-3');

      const result = await service.handleSeatCommand(socket, command);

      expect(result.updatedEvent.players).toHaveLength(3);
      expect(MINPOKER_DECK_REPOSITORY_MOCK.findOne).not.toHaveBeenCalled();
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });

    it('should not deal hands when only 1 player is seated', async () => {
      const socket = { data: { playerId: 'player-1' }, id: 'socket-1' } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      match.addObserver('player-1', 'Alice');
      const command: MinPokerSeatCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        seat: 0,
      };

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      await service.handleSeatCommand(socket, command);

      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });

    it('should reject seat when payload playerId does not match socket playerId', async () => {
      const socket = { data: { playerId: 'player-1' }, id: 'socket-1' } as any;
      const command: MinPokerSeatCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-2',
        seat: 3,
      };
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      await expect(service.handleSeatCommand(socket, command)).rejects.toThrow('Player id mismatch');
    });

    it('should reject invalid participant names before changing the lobby', async () => {
      const socket = { data: { playerId: 'player-1' }, id: 'socket-1' } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Player🙂',
      };
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      await expect(service.handleJoinCommand(socket, command)).rejects.toThrow('Name must be 1-64 characters');

      expect(match.players[0]).toBeNull();
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
      expect(MINPOKER_ROOM_SYSTEM_MOCK.addPlayerToRoom).not.toHaveBeenCalled();
    });

    it('should reject joining a started legacy match before room admission', async () => {
      const socket = { data: { playerId: 'player-1' }, id: 'socket-1' } as any;
      const match = new MinPokerGame({ id: 'match-1', status: MinPokerGameStatus.Active });
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
        playerName: 'Alice',
      };
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      await expect(service.handleJoinCommand(socket, command)).rejects.toThrow(
        'Joining a started tournament is not available in v0.2.0',
      );

      expect(MINPOKER_ROOM_SYSTEM_MOCK.addPlayerToRoom).not.toHaveBeenCalled();
      expect(match.observers.size).toBe(0);
    });
  });

  describe('handleLeaveCommand()', () => {
    it('should remove observer from match and return updated event', () => {
      const socket = { data: { playerId: 'observer-1' }, id: 'socket-1', leave: vi.fn() } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      match.addObserver('observer-1', 'Observer 1');
      match.addObserver('observer-2', 'Observer 2');
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'observer-1',
      };

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('observer-1');

      const result = service.handleLeaveCommand(socket, command);

      expect(result?.observers.map((observer) => observer.id)).toEqual(['observer-2']);
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalled();
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removePlayerFromRoom).toHaveBeenCalledWith(socket, 'match-1');
    });

    it('should remove seated player from match and return updated event', () => {
      const socket = { data: { playerId: 'player-1' }, id: 'socket-1', leave: vi.fn() } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      match.addObserver('observer-1', 'Observer 1');
      match.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      const result = service.handleLeaveCommand(socket, command);

      expect(result?.players).toEqual([]);
      expect(result?.observers.map((observer) => observer.id)).toEqual(['observer-1']);
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalled();
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removePlayerFromRoom).toHaveBeenCalledWith(socket, 'match-1');
    });

    it('should delete match and return null when last participant leaves', () => {
      const socket = { data: { playerId: 'observer-1' }, id: 'socket-1', leave: vi.fn() } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      match.addObserver('observer-1', 'Observer 1');
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'observer-1',
      };

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('observer-1');

      const result = service.handleLeaveCommand(socket, command);

      expect(result).toBeNull();
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('match-1');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).not.toHaveBeenCalledWith(match);
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removePlayerFromRoom).toHaveBeenCalledWith(socket, 'match-1');
    });

    it('should reject leave when payload playerId does not match socket playerId', () => {
      const socket = { data: { playerId: 'observer-1' }, id: 'socket-1' } as any;
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'observer-2',
      };
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('observer-1');

      expect(() => service.handleLeaveCommand(socket, command)).toThrow('Player id mismatch');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.findOne).not.toHaveBeenCalled();
    });

    it('should remove player from room and return null when match is not found', () => {
      const socket = { data: { playerId: 'player-1' }, id: 'socket-1', leave: vi.fn() } as any;
      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'match-1',
        playerId: 'player-1',
      };

      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);
      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');

      const result = service.handleLeaveCommand(socket, command);

      expect(result).toBeNull();
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removePlayerFromRoom).toHaveBeenCalledWith(socket, 'match-1');
    });
  });

  describe('handleDisconnectCommand()', () => {
    it('should preserve participant reservations on disconnect and return an updated event', () => {
      const socket = { id: 'socket-1' } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      match.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);
      match.addObserver('observer-1', 'Observer 1');

      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('match-1');
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const result = service.handleDisconnectCommand(socket);

      expect(result?.disconnectedEvent).toEqual(expect.objectContaining({ matchId: 'match-1', playerId: 'player-1' }));
      expect(result?.updatedEvent).toBeDefined();
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removePlayerFromAllRooms).toHaveBeenCalledWith(socket);
      expect(MINPOKER_PLAYER_ID_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('socket-1');
      expect(match.players[0]?.id).toBe('player-1');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });

    it('should keep the match and reservation when its last participant disconnects', () => {
      const socket = { id: 'socket-1' } as any;
      const match = new MinPokerGame({ id: 'match-1', name: 'Table 1' });
      match.seatPlayer(new MinPokerPlayer({ id: 'player-1', name: 'Alice' }), 0);

      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('match-1');
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const result = service.handleDisconnectCommand(socket);

      expect(result?.disconnectedEvent).toEqual(expect.objectContaining({ matchId: 'match-1', playerId: 'player-1' }));
      expect(result?.updatedEvent).toBeDefined();
      expect(match.players[0]?.id).toBe('player-1');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
      expect(MINPOKER_DECK_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
    });

    it('should return null when disconnected socket has no player id', () => {
      const socket = { data: {}, id: 'socket-2' } as any;

      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue(null);
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue(null);

      const result = service.handleDisconnectCommand(socket);

      expect(result).toBeNull();
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removePlayerFromAllRooms).toHaveBeenCalledWith(socket);
    });

    it('should return disconnectedEvent with null updatedEvent when matchId exists but match is not cached', () => {
      const socket = { id: 'socket-1' } as any;

      MINPOKER_PLAYER_ID_REPOSITORY_MOCK.findOne.mockReturnValue('player-1');
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('match-1');
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);

      const result = service.handleDisconnectCommand(socket);

      expect(result?.disconnectedEvent).toEqual(expect.objectContaining({ matchId: 'match-1', playerId: 'player-1' }));
      expect(result?.updatedEvent).toBeNull();
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });
  });
});
