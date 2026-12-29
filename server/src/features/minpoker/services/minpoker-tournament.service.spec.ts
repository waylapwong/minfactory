import { ForbiddenException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MINFACTORY_ACCOUNT_DELETION_SERVICE_MOCK } from '../../minfactory/mocks/minfactory-account-deletion.service.mock.js';
import { MinFactoryAccountDeletionService } from '../../minfactory/services/minfactory-account-deletion.service.js';
import { MINPOKER_DECK_REPOSITORY_MOCK } from '../mocks/minpoker-deck.repository.mock.js';
import { MINPOKER_GAME_REPOSITORY_MOCK } from '../mocks/minpoker-game.repository.mock.js';
import { MINPOKER_MATCH_REPOSITORY_MOCK } from '../mocks/minpoker-match.repository.mock.js';
import { MINPOKER_PARTICIPATION_REPOSITORY_MOCK } from '../mocks/minpoker-participation.repository.mock.js';
import { MINPOKER_ROOM_SYSTEM_MOCK } from '../mocks/minpoker-room.system.mock.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerManageParticipantCommand } from '../models/commands/minpoker-manage-participant.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerSyncCommand } from '../models/commands/minpoker-sync.command.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerPlayer } from '../models/domains/minpoker-player.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerParticipationEntity } from '../models/entities/minpoker-participation.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerParticipantAction } from '../models/enums/minpoker-participant-action.enum.js';
import { MinPokerGamePolicy } from '../policies/minpoker-game.policy.js';
import { MinPokerDeckRepository } from '../repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from '../repositories/minpoker-match.repository.js';
import { MinPokerParticipationRepository } from '../repositories/minpoker-participation.repository.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';
import { MinPokerTournamentService } from './minpoker-tournament.service.js';

const TEST_CORRELATION_ID: string = '00000000-0000-4000-8000-000000000001';

describe('MinPokerTournamentService', () => {
  let service: MinPokerTournamentService;

  beforeEach(async () => {
    vi.clearAllMocks();
    MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(null);
    MINPOKER_MATCH_REPOSITORY_MOCK.save.mockImplementation((match: MinPokerGame) => match);
    MINPOKER_GAME_REPOSITORY_MOCK.findAllByCreator.mockResolvedValue([]);
    MINPOKER_PARTICIPATION_REPOSITORY_MOCK.findAllByGameId.mockResolvedValue([]);
    MINPOKER_PARTICIPATION_REPOSITORY_MOCK.findAllBansByGameId.mockResolvedValue([]);
    MINPOKER_PARTICIPATION_REPOSITORY_MOCK.findByPrincipalKey.mockResolvedValue(null);
    MINPOKER_PARTICIPATION_REPOSITORY_MOCK.deleteByPrincipalKey.mockResolvedValue([]);
    MINPOKER_ROOM_SYSTEM_MOCK.hasActiveConnection.mockReturnValue(false);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinPokerTournamentService,
        { provide: MinFactoryAccountDeletionService, useValue: MINFACTORY_ACCOUNT_DELETION_SERVICE_MOCK },
        { provide: MinPokerDeckRepository, useValue: MINPOKER_DECK_REPOSITORY_MOCK },
        { provide: MinPokerGameRepository, useValue: MINPOKER_GAME_REPOSITORY_MOCK },
        { provide: MinPokerMatchRepository, useValue: MINPOKER_MATCH_REPOSITORY_MOCK },
        { provide: MinPokerParticipationRepository, useValue: MINPOKER_PARTICIPATION_REPOSITORY_MOCK },
        MinPokerGamePolicy,
        { provide: MinPokerRoomSystem, useValue: MINPOKER_ROOM_SYSTEM_MOCK },
      ],
    }).compile();

    service = module.get<MinPokerTournamentService>(MinPokerTournamentService);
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

  describe('handleJoinCommand()', () => {
    it('persists the socket-bound participant using the validated join name', async () => {
      const match = new MinPokerGame({ creatorId: 'owner-1', id: 'game-1' });
      const socket = {
        data: { principalKey: 'account:user-1' },
        id: 'socket-1',
        join: vi.fn(),
        leave: vi.fn(),
      } as any;
      const command: MinPokerJoinCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
        playerName: '  Alice  ',
      };
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const event = await service.handleJoinCommand(socket, command);

      expect(MINPOKER_PARTICIPATION_REPOSITORY_MOCK.add).toHaveBeenCalledWith(
        'game-1',
        'account:user-1',
        'Alice',
        'alice',
      );
      expect(event.observers).toEqual([expect.objectContaining({ id: 'participant-1', name: 'Alice' })]);
      expect(socket.data.participantId).toBe('participant-1');
      expect(MINPOKER_ROOM_SYSTEM_MOCK.addPlayerToRoom).toHaveBeenCalledWith(socket, 'game-1');
    });

    it('does not change runtime participation when persistent join rejects a changed name', async () => {
      const match = new MinPokerGame({ creatorId: 'owner-1', id: 'game-1' });
      const socket = { data: { principalKey: 'account:user-1' }, id: 'socket-1' } as any;
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.add.mockRejectedValueOnce(
        new Error('A participant cannot change their name'),
      );

      await expect(
        service.handleJoinCommand(socket, {
          correlationId: TEST_CORRELATION_ID,
          matchId: 'game-1',
          playerName: 'Bob',
        }),
      ).rejects.toThrow('A participant cannot change their name');

      expect(match.hasParticipants()).toBe(false);
      expect(MINPOKER_ROOM_SYSTEM_MOCK.addPlayerToRoom).not.toHaveBeenCalled();
    });
  });

  describe('handleSeatCommand()', () => {
    it('persists the selected seat and applies it to the participant snapshot', async () => {
      const participant = new MinPokerPlayer({
        id: 'participant-1',
        name: 'Alice',
        principalKey: 'account:user-1',
      });
      const match = new MinPokerGame({ id: 'game-1', observers: new Map([[participant.id, participant]]) });
      const participation = Object.assign(new MinPokerParticipationEntity(), {
        gameId: 'game-1',
        name: 'Alice',
        participantId: 'participant-1',
        principalKey: 'account:user-1',
        seat: null,
      });
      const socket = { data: { principalKey: 'account:user-1' }, id: 'socket-1' } as any;
      const command: MinPokerSeatCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
        seat: 2,
      };
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.findByPrincipalKey.mockResolvedValue(participation);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.seat.mockResolvedValue({ ...participation, seat: 2 });

      const result = await service.handleSeatCommand(socket, command);

      expect(MINPOKER_PARTICIPATION_REPOSITORY_MOCK.seat).toHaveBeenCalledWith('game-1', 'participant-1', 2);
      expect(result.updatedEvent.players).toEqual([expect.objectContaining({ id: 'participant-1', seat: 2 })]);
      expect(result.updatedEvent.observers).toEqual([]);
    });
  });

  describe('handleManageParticipantCommand()', () => {
    it('allows only the game owner to ban a participant and evicts that participant', async () => {
      const game = Object.assign(new MinPokerGameEntity(), { creator: { id: 'owner-1' }, id: 'game-1' });
      const target = new MinPokerPlayer({
        id: 'participant-1',
        name: 'Alice',
        principalKey: 'account:user-1',
      });
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        observers: new Map([[target.id, target]]),
      });
      const socket = { data: { accountId: 'owner-1', principalKey: 'account:owner-1' }, id: 'owner-socket' } as any;
      const command: MinPokerManageParticipantCommand = {
        action: MinPokerParticipantAction.Ban,
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
        participantId: 'participant-1',
      };
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(game);
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.ban.mockResolvedValue({
        name: 'Alice',
        participantId: 'participant-1',
        principalKey: 'account:user-1',
      });

      const event = await service.handleManageParticipantCommand(socket, command);

      expect(event.observers).toEqual([]);
      expect(MINPOKER_PARTICIPATION_REPOSITORY_MOCK.ban).toHaveBeenCalledWith('game-1', 'participant-1');
      expect(MINPOKER_ROOM_SYSTEM_MOCK.disconnectPlayerById).toHaveBeenCalledWith('account:user-1');
    });

    it('keeps owner management rights independent from a participant seat', async () => {
      const game = new MinPokerGame({ creatorId: 'owner-1', id: 'game-1' });
      const socket = { data: { accountId: 'owner-1', principalKey: 'account:owner-1' }, id: 'owner-socket' } as any;
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(game);
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(
        Object.assign(new MinPokerGameEntity(), { creator: { id: 'owner-1' }, id: 'game-1' }),
      );

      const event = await service.toUpdatedEventForSocket('game-1', socket);

      expect(event.isOwner).toBe(true);
      expect(event.ownParticipantId).toBeNull();
    });

    it('rejects participant management from a non-owner', async () => {
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(
        Object.assign(new MinPokerGameEntity(), { creator: { id: 'owner-1' }, id: 'game-1' }),
      );

      await expect(
        service.handleManageParticipantCommand(
          { data: { accountId: 'other-user', principalKey: 'account:other-user' }, id: 'socket-2' } as any,
          {
            action: MinPokerParticipantAction.Remove,
            correlationId: TEST_CORRELATION_ID,
            matchId: 'game-1',
            participantId: 'participant-1',
          },
        ),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });

  describe('handleDisconnectCommand()', () => {
    it('keeps the durable participation and reserved seat after a disconnect', () => {
      const participant = new MinPokerPlayer({
        id: 'participant-1',
        name: 'Alice',
        principalKey: 'account:user-1',
        seat: 2,
      });
      const match = new MinPokerGame({
        id: 'game-1',
        players: [null, null, participant, null, null, null],
      });
      const socket = {
        data: { matchId: 'game-1', participantId: 'participant-1', principalKey: 'account:user-1' },
        id: 'socket-1',
      } as any;
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('game-1');

      const result = service.handleDisconnectCommand(socket);

      expect(result?.updatedEvent?.players).toEqual([expect.objectContaining({ id: 'participant-1', seat: 2 })]);
      expect(MINPOKER_PARTICIPATION_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
      expect(MINPOKER_ROOM_SYSTEM_MOCK.removePlayerFromAllRooms).toHaveBeenCalledWith(socket);
    });
  });

  describe('deleteUserResources()', () => {
    it('releases waiting participation and anonymizes started participants on account deletion', async () => {
      const waitingParticipant = new MinPokerPlayer({
        id: 'waiting-participant',
        name: 'Waiting',
        principalKey: 'account:user-1',
      });
      const startedParticipant = new MinPokerPlayer({
        id: 'started-participant',
        name: 'Started',
        principalKey: 'account:user-1',
        seat: 1,
      });
      const waitingGame = new MinPokerGame({
        id: 'waiting-game',
        observers: new Map([[waitingParticipant.id, waitingParticipant]]),
      });
      const startedGame = new MinPokerGame({
        id: 'started-game',
        players: [null, startedParticipant, null, null, null, null],
        status: MinPokerGameStatus.Active,
      });
      MINPOKER_MATCH_REPOSITORY_MOCK.findAll.mockReturnValue([waitingGame, startedGame]);

      await service.deleteUserResources('user-1', TEST_CORRELATION_ID);

      expect(waitingGame.hasParticipants()).toBe(false);
      expect(startedParticipant.name).toBe('');
      expect(startedParticipant.principalKey).toBe('');
      expect(MINPOKER_PARTICIPATION_REPOSITORY_MOCK.deleteByPrincipalKey).toHaveBeenCalledWith('account:user-1');
      expect(MINPOKER_ROOM_SYSTEM_MOCK.disconnectPlayerById).toHaveBeenCalledWith('account:user-1');
    });
  });

  it('rejects seating a participant into an occupied durable seat', async () => {
    const participant = new MinPokerPlayer({
      id: 'participant-1',
      name: 'Alice',
      principalKey: 'account:user-1',
    });
    const match = new MinPokerGame({
      id: 'game-1',
      players: [new MinPokerPlayer({ id: 'other', name: 'Bob', seat: 2 }), null, null, null, null, null],
      observers: new Map([[participant.id, participant]]),
    });
    const participation = Object.assign(new MinPokerParticipationEntity(), {
      gameId: 'game-1',
      name: 'Alice',
      participantId: 'participant-1',
      principalKey: 'account:user-1',
      seat: null,
    });
    const socket = { data: { principalKey: 'account:user-1' }, id: 'socket-1' } as any;
    MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
    MINPOKER_PARTICIPATION_REPOSITORY_MOCK.findByPrincipalKey.mockResolvedValue(participation);
    MINPOKER_PARTICIPATION_REPOSITORY_MOCK.seat.mockRejectedValueOnce(new Error('Seat is already occupied'));

    await expect(
      service.handleSeatCommand(socket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
        seat: 2,
      }),
    ).rejects.toThrow('Seat is already occupied');

    expect(participant.seat).toBe(-1);
    expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
  });
});
