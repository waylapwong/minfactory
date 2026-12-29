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
import { MinPokerPauseCommand } from '../models/commands/minpoker-pause.command.js';
import { MinPokerResumeCommand } from '../models/commands/minpoker-resume.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerSyncCommand } from '../models/commands/minpoker-sync.command.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerConfirmedState } from '../models/domains/minpoker-confirmed-state.js';
import { MinPokerPlayer } from '../models/domains/minpoker-player.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerParticipationEntity } from '../models/entities/minpoker-participation.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerParticipantAction } from '../models/enums/minpoker-participant-action.enum.js';
import { MinPokerStartCommand } from '../models/commands/minpoker-start.command.js';
import { MinPokerGamePolicy } from '../policies/minpoker-game.policy.js';
import { MinPokerDeckRepository } from '../repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from '../repositories/minpoker-match.repository.js';
import { MinPokerParticipationRepository } from '../repositories/minpoker-participation.repository.js';
import { MinPokerGameOperationLock } from '../systems/minpoker-game-operation-lock.js';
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
    MINPOKER_GAME_REPOSITORY_MOCK.findAll.mockResolvedValue([]);
    MINPOKER_GAME_REPOSITORY_MOCK.startTournament.mockResolvedValue(1);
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
        MinPokerGameOperationLock,
        { provide: MinPokerRoomSystem, useValue: MINPOKER_ROOM_SYSTEM_MOCK },
      ],
    }).compile();

    service = module.get<MinPokerTournamentService>(MinPokerTournamentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('onModuleInit()', () => {
    it('pauses active tournaments using the last confirmed state', async () => {
      MINPOKER_GAME_REPOSITORY_MOCK.findAll.mockResolvedValue([
        Object.assign(new MinPokerGameEntity(), {
          confirmedState: new MinPokerConfirmedState(),
          id: 'recoverable',
          status: MinPokerGameStatus.Active,
        }),
      ]);

      await service.onModuleInit();

      expect(MINFACTORY_ACCOUNT_DELETION_SERVICE_MOCK.registerCleanup).toHaveBeenCalledOnce();
      expect(MINPOKER_GAME_REPOSITORY_MOCK.updateStatus).toHaveBeenCalledWith(
        'recoverable',
        MinPokerGameStatus.Paused,
        MinPokerGameStatus.Active,
        expect.any(String),
      );
    });

    it('fails startup rather than running an active tournament without a confirmed state', async () => {
      MINPOKER_GAME_REPOSITORY_MOCK.findAll.mockResolvedValue([
        Object.assign(new MinPokerGameEntity(), {
          confirmedState: null,
          id: 'unrecoverable',
          status: MinPokerGameStatus.Active,
        }),
      ]);

      await expect(service.onModuleInit()).rejects.toThrow(
        'Active minPoker tournament unrecoverable has no confirmed state',
      );
      expect(MINPOKER_GAME_REPOSITORY_MOCK.updateStatus).not.toHaveBeenCalled();
    });
  });

  describe('handleStartCommand()', () => {
    it('starts once for the owner when at least two seated participants are connected', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:player-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', principalKey: 'account:player-2', seat: 1 }),
          new MinPokerPlayer({ id: 'player-3', name: 'Carol', principalKey: 'account:player-3', seat: 2 }),
          null,
          null,
          null,
        ],
      });

      const game = Object.assign(new MinPokerGameEntity(), {
        creator: { id: 'owner-1' },
        id: 'game-1',
      });
      const socket = { data: { accountId: 'owner-1' }, id: 'owner-socket' } as any;
      const command: MinPokerStartCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      };
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(game);
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_ROOM_SYSTEM_MOCK.hasActiveConnection.mockImplementation(
        (principalKey: string) => principalKey !== 'account:player-3',
      );

      const event = await service.handleStartCommand(socket, command);

      expect(MINPOKER_GAME_REPOSITORY_MOCK.startTournament).toHaveBeenCalledWith(
        'game-1',
        expect.objectContaining({
          activeTimeMs: 0,
          blindLevel: 1,
          completedHands: 0,
          players: expect.arrayContaining([
            expect.objectContaining({ participantId: 'player-1', stack: 1000 }),
            expect.objectContaining({ participantId: 'player-2', stack: 1000 }),
            expect.objectContaining({ participantId: 'player-3', stack: 1000 }),
          ]),
        }),
        0,
        TEST_CORRELATION_ID,
      );
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).toHaveBeenCalledWith('game-1', expect.anything());
      expect(event.status).toBe(MinPokerGameStatus.Active);
      expect(event.dealerDraw).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ participantId: 'player-1', round: 1 }),
          expect.objectContaining({ participantId: 'player-2', round: 1 }),
        ]),
      );
      expect(event.dealerDraw.filter((draw) => draw.isDealer)).toHaveLength(1);
      expect(
        event.players.every((player) => player.stack === 1000 || player.stack === 995 || player.stack === 990),
      ).toBe(true);
      expect(event.players).toHaveLength(3);
      expect(event.dealerDraw).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ participantId: 'player-1', round: 1 }),
          expect.objectContaining({ participantId: 'player-2', round: 1 }),
          expect.objectContaining({ participantId: 'player-3', round: 1 }),
        ]),
      );
    });

    it('rejects start when fewer than two seated players are connected', async () => {
      const game = Object.assign(new MinPokerGameEntity(), {
        creator: { id: 'owner-1' },
        id: 'game-1',
      });
      const socket = { data: { accountId: 'owner-1' }, id: 'owner-socket' } as any;
      const command: MinPokerStartCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      };
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(game);
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(
        new MinPokerGame({
          id: 'game-1',
          players: [
            new MinPokerPlayer({ id: 'player-1', principalKey: 'account:player-1', seat: 0 }),
            new MinPokerPlayer({ id: 'player-2', principalKey: 'account:player-2', seat: 1 }),
            null,
            null,
            null,
            null,
          ],
        }),
      );
      MINPOKER_ROOM_SYSTEM_MOCK.hasActiveConnection.mockImplementation(
        (principalKey: string) => principalKey === 'account:player-1',
      );

      await expect(service.handleStartCommand(socket, command)).rejects.toThrow(
        'At least 2 connected seated players are required to start',
      );
      expect(MINPOKER_GAME_REPOSITORY_MOCK.startTournament).not.toHaveBeenCalled();
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });

    it('starts from the updated seat state when a seat command is already in progress', async () => {
      const joiningPlayer = new MinPokerPlayer({
        id: 'player-2',
        name: 'Bob',
        principalKey: 'account:player-2',
      });
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        observers: new Map([[joiningPlayer.id, joiningPlayer]]),
        players: [
          new MinPokerPlayer({
            id: 'player-1',
            name: 'Alice',
            principalKey: 'account:player-1',
            seat: 0,
          }),
          null,
          null,
          null,
          null,
          null,
        ],
      });
      const game = Object.assign(new MinPokerGameEntity(), {
        creator: { id: 'owner-1' },
        id: 'game-1',
      });
      const participation = Object.assign(new MinPokerParticipationEntity(), {
        gameId: 'game-1',
        name: 'Bob',
        participantId: joiningPlayer.id,
        principalKey: 'account:player-2',
        seat: null,
      });
      const seatSocket = { data: { principalKey: 'account:player-2' }, id: 'player-2-socket' } as any;
      const ownerSocket = { data: { accountId: 'owner-1' }, id: 'owner-socket' } as any;
      const seatCommand: MinPokerSeatCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
        seat: 1,
      };
      const startCommand: MinPokerStartCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      };
      let markSeatEntered: () => void = () => undefined;
      const seatEntered: Promise<void> = new Promise<void>((resolve) => {
        markSeatEntered = resolve;
      });
      let resolveSeat: (result: MinPokerParticipationEntity) => void = () => undefined;
      const seatResult: Promise<MinPokerParticipationEntity> = new Promise((resolve) => {
        resolveSeat = resolve;
      });
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(game);
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.findByPrincipalKey.mockResolvedValue(participation);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.seat.mockImplementationOnce(() => {
        markSeatEntered();
        return seatResult;
      });
      MINPOKER_ROOM_SYSTEM_MOCK.hasActiveConnection.mockReturnValue(true);

      const seating = service.handleSeatCommand(seatSocket, seatCommand);
      await seatEntered;
      const starting = service.handleStartCommand(ownerSocket, startCommand);
      await Promise.resolve();

      expect(MINPOKER_GAME_REPOSITORY_MOCK.startTournament).not.toHaveBeenCalled();

      resolveSeat(Object.assign(new MinPokerParticipationEntity(), participation, { seat: 1 }));
      await Promise.all([seating, starting]);

      expect(MINPOKER_GAME_REPOSITORY_MOCK.startTournament).toHaveBeenCalledWith(
        'game-1',
        expect.objectContaining({
          players: expect.arrayContaining([expect.objectContaining({ participantId: 'player-2', seat: 1 })]),
        }),
        0,
        TEST_CORRELATION_ID,
      );
    });
  });

  describe('toUpdatedEventForSocket()', () => {
    it('sends hole cards only to the matching seated participant', async () => {
      const player = new MinPokerPlayer({
        hand: ['Ah', 'Ks'],
        id: 'player-1',
        name: 'Alice',
        principalKey: 'account:player-1',
        seat: 0,
      });

      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [player, null, null, null, null, null],
        status: MinPokerGameStatus.Active,
      });
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const playerEvent = await service.toUpdatedEventForSocket('game-1', {
        data: { principalKey: 'account:player-1' },
        id: 'player-socket',
      } as any);
      const spectatorEvent = await service.toUpdatedEventForSocket('game-1', {
        data: { principalKey: 'account:spectator' },
        id: 'spectator-socket',
      } as any);

      expect(playerEvent.hand).toEqual(['Ah', 'Ks']);
      expect(spectatorEvent.hand).toEqual([]);
    });
  });

  describe('handlePauseCommand()', () => {
    it('persists owner pause while preserving the in-memory hand', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        handId: 'hand-1',
        id: 'game-1',
        status: MinPokerGameStatus.Active,
      });
      const game = Object.assign(new MinPokerGameEntity(), {
        creator: { id: 'owner-1' },
        id: 'game-1',
      });
      const socket = { data: { accountId: 'owner-1' }, id: 'owner-socket' } as any;
      const command: MinPokerPauseCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      };
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(game);
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const event = await service.handlePauseCommand(socket, command);

      expect(MINPOKER_GAME_REPOSITORY_MOCK.updateStatus).toHaveBeenCalledWith(
        'game-1',
        MinPokerGameStatus.Paused,
        MinPokerGameStatus.Active,
        TEST_CORRELATION_ID,
      );
      expect(event.status).toBe(MinPokerGameStatus.Paused);
      expect(event.handId).toBe('hand-1');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: MinPokerGameStatus.Paused, handId: 'hand-1' }),
      );
    });
  });

  describe('handleResumeCommand()', () => {
    it('resumes an in-memory paused hand without redealing it', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        handId: 'hand-1',
        id: 'game-1',
        status: MinPokerGameStatus.Paused,
      });
      const game = Object.assign(new MinPokerGameEntity(), {
        creator: { id: 'owner-1' },
        id: 'game-1',
      });
      const socket = { data: { accountId: 'owner-1' }, id: 'owner-socket' } as any;
      const command: MinPokerResumeCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      };
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(game);
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const event = await service.handleResumeCommand(socket, command);

      expect(event.status).toBe(MinPokerGameStatus.Active);
      expect(event.handId).toBe('hand-1');
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).not.toHaveBeenCalled();
    });

    it('deals a new hand from the confirmed dealer when recovering after restart', async () => {
      const confirmedState = new MinPokerConfirmedState({
        activeTimeMs: 12000,
        blindLevel: 1,
        completedHands: 0,
        dealerSeat: 0,
        players: [
          { participantId: 'player-1', seat: 0, stack: 1000, placement: null, exitReason: null },
          { participantId: 'player-2', seat: 1, stack: 1000, placement: null, exitReason: null },
        ],
      });
      const match = new MinPokerGame({
        confirmedState,
        creatorId: 'owner-1',
        dealerSeat: 0,
        id: 'game-1',
        players: [
          new MinPokerPlayer({
            id: 'player-1',
            name: 'Alice',
            principalKey: 'account:player-1',
            seat: 0,
            stack: 1000,
          }),
          new MinPokerPlayer({
            id: 'player-2',
            name: 'Bob',
            principalKey: 'account:player-2',
            seat: 1,
            stack: 1000,
          }),
          null,
          null,
          null,
          null,
        ],
        status: MinPokerGameStatus.Paused,
      });
      const game = Object.assign(new MinPokerGameEntity(), {
        confirmedState,
        creator: { id: 'owner-1' },
        id: 'game-1',
      });
      const socket = { data: { accountId: 'owner-1' }, id: 'owner-socket' } as any;
      const command: MinPokerResumeCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      };
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(game);
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const event = await service.handleResumeCommand(socket, command);

      expect(event.status).toBe(MinPokerGameStatus.Active);
      expect(event.dealerSeat).toBe(0);
      expect(event.players).toHaveLength(2);
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).toHaveBeenCalledWith('game-1', expect.anything());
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
