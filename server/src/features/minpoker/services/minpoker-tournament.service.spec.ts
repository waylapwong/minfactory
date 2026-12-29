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
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerManageParticipantCommand } from '../models/commands/minpoker-manage-participant.command.js';
import { MinPokerPauseCommand } from '../models/commands/minpoker-pause.command.js';
import { MinPokerResumeCommand } from '../models/commands/minpoker-resume.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerSyncCommand } from '../models/commands/minpoker-sync.command.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerDeck } from '../models/domains/minpoker-deck.js';
import { MinPokerBetAction } from '../models/enums/minpoker-bet-action.enum.js';
import { MinPokerBettingStreet } from '../models/enums/minpoker-betting-street.enum.js';
import { MinPokerConfirmedState } from '../models/domains/minpoker-confirmed-state.js';
import { MinPokerPlayer } from '../models/domains/minpoker-player.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerParticipationEntity } from '../models/entities/minpoker-participation.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerParticipantAction } from '../models/enums/minpoker-participant-action.enum.js';
import { MinPokerUpdatedEvent } from '../models/events/minpoker-updated.event.js';
import { MinPokerStartCommand } from '../models/commands/minpoker-start.command.js';
import { MinPokerBetActionCommand } from '../models/commands/minpoker-bet-action.command.js';
import { MinPokerGamePolicy } from '../policies/minpoker-game.policy.js';
import { MinPokerDeckRepository } from '../repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from '../repositories/minpoker-match.repository.js';
import { MinPokerParticipationRepository } from '../repositories/minpoker-participation.repository.js';
import { MinPokerGameOperationLock } from '../systems/minpoker-game-operation-lock.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';
import { MinPokerTournamentService } from './minpoker-tournament.service.js';
import { createMinPokerSocketMock } from '../mocks/minpoker-socket.mock.js';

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
    MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState.mockResolvedValue(2);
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

  afterEach(() => {
    service.onModuleDestroy();
    vi.clearAllTimers();
    vi.useRealTimers();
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

  describe('handleBetActionCommand()', () => {
    it('advances to the flop once and returns the stored receipt for an exact retry', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:user-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', principalKey: 'account:user-2', seat: 1 }),
          null,
          null,
          null,
          null,
        ],
      });
      const deck = new MinPokerDeck();
      match.start(new MinPokerDeck(['As', 'Kd']), deck, 1000);
      let latestMatch: MinPokerGame = match;
      const firstSocket = createMinPokerSocketMock();
      firstSocket.data.principalKey = 'account:user-1';
      const secondSocket = createMinPokerSocketMock();
      secondSocket.data.principalKey = 'account:user-2';
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockImplementation(() => latestMatch);
      MINPOKER_MATCH_REPOSITORY_MOCK.save.mockImplementation((updatedMatch: MinPokerGame) => {
        latestMatch = updatedMatch;
        return updatedMatch;
      });
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('game-1');
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockReturnValue(deck);

      const callCommand: MinPokerBetActionCommand = {
        action: MinPokerBetAction.Call,
        correlationId: TEST_CORRELATION_ID,
        handId: match.handId!,
        matchId: 'game-1',
        totalBet: 0,
        turnId: match.turnId,
      };
      await service.handleBetActionCommand(firstSocket, callCommand);

      const transitionCommand: MinPokerBetActionCommand = {
        action: MinPokerBetAction.Check,
        correlationId: '00000000-0000-4000-8000-000000000002',
        handId: match.handId!,
        matchId: 'game-1',
        totalBet: 0,
        turnId: latestMatch.turnId,
      };
      const firstResult = await service.handleBetActionCommand(secondSocket, transitionCommand);
      const retryResult = await service.handleBetActionCommand(secondSocket, transitionCommand);

      expect(retryResult).toBe(firstResult);
      expect(firstResult.bettingStreet).toBe(MinPokerBettingStreet.Flop);
      expect(firstResult.board).toHaveLength(3);
      expect(firstResult.pot).toBe(20);
      expect(latestMatch.board).toEqual(firstResult.board);
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledTimes(2);
      expect(MINPOKER_DECK_REPOSITORY_MOCK.save).toHaveBeenCalledTimes(2);
    });

    it('advances from the flop to the turn once and projects actions only to the current player', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', principalKey: 'account:user-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', principalKey: 'account:user-2', seat: 1 }),
          new MinPokerPlayer({ id: 'player-3', principalKey: 'account:user-3', seat: 2 }),
          null,
          null,
          null,
        ],
      });
      const dealerDrawDeck: MinPokerDeck = new MinPokerDeck(['As', 'Kd', 'Qh']);
      const deck: MinPokerDeck = new MinPokerDeck();
      match.start(dealerDrawDeck, deck, 1000);
      let latestMatch: MinPokerGame = match;
      let storedDeck: MinPokerDeck = deck;
      const playerSockets = [1, 2, 3].map((playerNumber: number) => {
        const socket = createMinPokerSocketMock(`socket-${playerNumber}`);
        socket.data.principalKey = `account:user-${playerNumber}`;
        return socket;
      });
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockImplementation(() => latestMatch);
      MINPOKER_MATCH_REPOSITORY_MOCK.save.mockImplementation((updatedMatch: MinPokerGame) => {
        latestMatch = updatedMatch;
        return updatedMatch;
      });
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockImplementation(() => storedDeck);
      MINPOKER_DECK_REPOSITORY_MOCK.save.mockImplementation((_matchId: string, updatedDeck: MinPokerDeck) => {
        storedDeck = updatedDeck;
        return updatedDeck;
      });
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('game-1');

      const actions: Array<{ playerIndex: number; action: MinPokerBetAction }> = [
        { playerIndex: 0, action: MinPokerBetAction.Call },
        { playerIndex: 1, action: MinPokerBetAction.Call },
        { playerIndex: 2, action: MinPokerBetAction.Check },
        { playerIndex: 1, action: MinPokerBetAction.Check },
        { playerIndex: 2, action: MinPokerBetAction.Check },
        { playerIndex: 0, action: MinPokerBetAction.Check },
      ];
      let transitionCommand: MinPokerBetActionCommand | null = null;
      let transitionEvent: MinPokerUpdatedEvent | null = null;
      let flop: string[] = [];
      for (const [index, action] of actions.entries()) {
        const command: MinPokerBetActionCommand = {
          action: action.action,
          correlationId: `00000000-0000-4000-8000-${(index + 1).toString().padStart(12, '0')}`,
          handId: match.handId!,
          matchId: 'game-1',
          totalBet: 0,
          turnId: latestMatch.turnId,
        };
        const event: MinPokerUpdatedEvent = await service.handleBetActionCommand(
          playerSockets[action.playerIndex],
          command,
        );
        if (index === 2) {
          flop = [...(event.board ?? [])];
        }
        if (index === actions.length - 1) {
          transitionCommand = command;
          transitionEvent = event;
        }
      }

      const retryEvent = await service.handleBetActionCommand(playerSockets[0], transitionCommand!);
      const currentPlayerEvent = await service.toUpdatedEventForSocket('game-1', playerSockets[1]);
      const otherPlayerEvent = await service.toUpdatedEventForSocket('game-1', playerSockets[2]);

      expect(transitionEvent?.bettingStreet).toBe(MinPokerBettingStreet.Turn);
      expect(transitionEvent?.board).toHaveLength(4);
      expect(transitionEvent?.board?.slice(0, 3)).toEqual(flop);
      expect(transitionEvent?.handId).toBe(match.handId);
      expect(transitionEvent?.pot).toBe(30);
      expect(latestMatch.players.slice(0, 3).map((player) => player?.handContribution)).toEqual([10, 10, 10]);
      expect(latestMatch.players.slice(0, 3).map((player) => player?.bet)).toEqual([0, 0, 0]);
      expect(latestMatch.currentTurnSeat).toBe(1);
      expect(retryEvent).toBe(transitionEvent);
      expect(currentPlayerEvent.bettingStreet).toBe(MinPokerBettingStreet.Turn);
      expect(currentPlayerEvent.board).toHaveLength(4);
      expect(currentPlayerEvent.legalActions).toContain(MinPokerBetAction.Check);
      expect(otherPlayerEvent.legalActions).toEqual([]);
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledTimes(actions.length);
    });

    it('commits a regular river showdown once and returns the receipt for a repeated final action', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:user-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', principalKey: 'account:user-2', seat: 1 }),
          null,
          null,
          null,
          null,
        ],
      });
      const deck: MinPokerDeck = new MinPokerDeck();
      match.start(new MinPokerDeck(['As', 'Kd']), deck, 1000);
      let latestMatch: MinPokerGame = match;
      let storedDeck: MinPokerDeck = deck;
      const playerSockets = [1, 2].map((playerNumber: number) => {
        const socket = createMinPokerSocketMock(`socket-${playerNumber}`);
        socket.data.principalKey = `account:user-${playerNumber}`;
        return socket;
      });
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockImplementation(() => latestMatch);
      MINPOKER_MATCH_REPOSITORY_MOCK.save.mockImplementation((updatedMatch: MinPokerGame) => {
        latestMatch = updatedMatch;
        return updatedMatch;
      });
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockImplementation(() => storedDeck);
      MINPOKER_DECK_REPOSITORY_MOCK.save.mockImplementation((_matchId: string, updatedDeck: MinPokerDeck) => {
        storedDeck = updatedDeck;
        return updatedDeck;
      });
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('game-1');

      const actions: Array<{ playerIndex: number; action: MinPokerBetAction }> = [
        { playerIndex: 0, action: MinPokerBetAction.Call },
        { playerIndex: 1, action: MinPokerBetAction.Check },
        { playerIndex: 1, action: MinPokerBetAction.Check },
        { playerIndex: 0, action: MinPokerBetAction.Check },
        { playerIndex: 1, action: MinPokerBetAction.Check },
        { playerIndex: 0, action: MinPokerBetAction.Check },
        { playerIndex: 1, action: MinPokerBetAction.Check },
        { playerIndex: 0, action: MinPokerBetAction.Check },
      ];
      let finalCommand: MinPokerBetActionCommand | null = null;
      let finalEvent: MinPokerUpdatedEvent | null = null;
      for (const [index, action] of actions.entries()) {
        const command: MinPokerBetActionCommand = {
          action: action.action,
          correlationId: `00000000-0000-4000-8000-${(index + 1).toString().padStart(12, '0')}`,
          handId: match.handId!,
          matchId: 'game-1',
          totalBet: 0,
          turnId: latestMatch.turnId,
        };
        const event: MinPokerUpdatedEvent = await service.handleBetActionCommand(
          playerSockets[action.playerIndex],
          command,
        );
        if (index === actions.length - 1) {
          finalCommand = command;
          finalEvent = event;
        }
      }

      const retryEvent = await service.handleBetActionCommand(playerSockets[0], finalCommand!);

      expect(latestMatch.bettingStreet).toBe(MinPokerBettingStreet.Complete);
      expect(finalEvent?.board).toHaveLength(5);
      expect(finalEvent?.pot).toBe(0);
      expect(latestMatch.confirmedState?.completedHands).toBe(1);
      expect(MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState).toHaveBeenCalledOnce();
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledTimes(actions.length);
      expect(retryEvent).toBe(finalEvent);

      await expect(
        service.handleBetActionCommand(playerSockets[0], {
          ...finalCommand!,
          correlationId: '00000000-0000-4000-8000-999999999999',
        }),
      ).rejects.toThrow('There is no active betting round');
      expect(MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState).toHaveBeenCalledOnce();
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledTimes(actions.length);
    });

    it('serializes competing actions so only the current turn can be applied', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:user-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', principalKey: 'account:user-2', seat: 1 }),
          new MinPokerPlayer({ id: 'player-3', name: 'Cara', principalKey: 'account:user-3', seat: 2 }),
          null,
          null,
          null,
        ],
      });
      const deck = new MinPokerDeck();
      match.start(new MinPokerDeck(['As', 'Kd', 'Qh']), deck, 1000);
      let latestMatch: MinPokerGame = match;
      const socket = createMinPokerSocketMock();
      socket.data.principalKey = 'account:user-1';
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockImplementation(() => latestMatch);
      MINPOKER_MATCH_REPOSITORY_MOCK.save.mockImplementation((updatedMatch: MinPokerGame) => {
        latestMatch = updatedMatch;
        return updatedMatch;
      });
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('game-1');
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockReturnValue(deck);

      const command: MinPokerBetActionCommand = {
        action: MinPokerBetAction.Call,
        correlationId: TEST_CORRELATION_ID,
        handId: match.handId!,
        matchId: 'game-1',
        totalBet: 0,
        turnId: match.turnId,
      };
      const competingCommand: MinPokerBetActionCommand = {
        ...command,
        action: MinPokerBetAction.Fold,
        correlationId: '00000000-0000-4000-8000-000000000002',
      };

      const results = await Promise.allSettled([
        service.handleBetActionCommand(socket, command),
        service.handleBetActionCommand(socket, competingCommand),
      ]);

      expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
      expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);
      expect(latestMatch.players[0]).toEqual(expect.objectContaining({ bet: 10, stack: 990, folded: false }));
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledOnce();
    });

    it('rejects reusing a command identifier with a different poker action', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:user-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', principalKey: 'account:user-2', seat: 1 }),
          null,
          null,
          null,
          null,
        ],
      });
      const deck = new MinPokerDeck();
      match.start(new MinPokerDeck(['As', 'Kd']), deck, 1000);
      const socket = createMinPokerSocketMock();
      socket.data.principalKey = 'account:user-1';
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('game-1');
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockReturnValue(deck);
      const command: MinPokerBetActionCommand = {
        action: MinPokerBetAction.Call,
        correlationId: TEST_CORRELATION_ID,
        handId: match.handId!,
        matchId: 'game-1',
        totalBet: 0,
        turnId: match.turnId,
      };
      await service.handleBetActionCommand(socket, command);

      await expect(
        service.handleBetActionCommand(socket, { ...command, action: MinPokerBetAction.Fold }),
      ).rejects.toThrow('already used for a different poker action');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledOnce();
    });

    it('confirms a completed hand before publishing its updated in-memory state', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:user-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', principalKey: 'account:user-2', seat: 1 }),
          null,
          null,
          null,
          null,
        ],
      });
      const deck = new MinPokerDeck();
      match.start(new MinPokerDeck(['As', 'Kd']), deck, 1000);
      const socket = createMinPokerSocketMock();
      socket.data.principalKey = 'account:user-1';
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('game-1');
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockReturnValue(deck);

      const result = await service.handleBetActionCommand(socket, {
        action: MinPokerBetAction.Fold,
        correlationId: TEST_CORRELATION_ID,
        handId: match.handId!,
        matchId: 'game-1',
        totalBet: 0,
        turnId: match.turnId,
      });

      expect(MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState).toHaveBeenCalledWith(
        'game-1',
        expect.objectContaining({
          completedHands: 1,
          players: expect.arrayContaining([expect.objectContaining({ participantId: 'player-2', stack: 1005 })]),
        }),
        0,
        TEST_CORRELATION_ID,
      );
      expect(result.handWinnerId).toBe('player-2');
      expect(MINPOKER_MATCH_REPOSITORY_MOCK.save).toHaveBeenCalledOnce();
    });

    it('publishes each timed all-in runout stage and commits the hand after the river', async () => {
      vi.useFakeTimers();
      let currentMatch: MinPokerGame = new MinPokerGame({
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', principalKey: 'account:user-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', principalKey: 'account:user-2', seat: 1 }),
          new MinPokerPlayer({ id: 'player-3', principalKey: 'account:user-3', seat: 2 }),
          null,
          null,
          null,
        ],
      });
      const deck: MinPokerDeck = new MinPokerDeck();
      currentMatch.start(new MinPokerDeck(['As', 'Kd', 'Qh']), deck);
      currentMatch.players[0]!.stack = 10;
      currentMatch.players[1]!.stack = 5;
      let storedDeck: MinPokerDeck = deck;
      const runoutEvents: MinPokerUpdatedEvent[] = [];
      service.setRunoutUpdateHandler((event: MinPokerUpdatedEvent) => {
        runoutEvents.push(event);
        return Promise.resolve();
      });
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockImplementation(() => currentMatch);
      MINPOKER_MATCH_REPOSITORY_MOCK.save.mockImplementation((match: MinPokerGame) => {
        currentMatch = match;
        return match;
      });
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockImplementation(() => storedDeck);
      MINPOKER_DECK_REPOSITORY_MOCK.save.mockImplementation((_matchId: string, nextDeck: MinPokerDeck) => {
        storedDeck = nextDeck;
        return nextDeck;
      });
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue('game-1');

      const actions: Array<{ playerIndex: number; action: MinPokerBetAction }> = [
        { playerIndex: 0, action: MinPokerBetAction.Call },
        { playerIndex: 1, action: MinPokerBetAction.Call },
        { playerIndex: 2, action: MinPokerBetAction.Check },
      ];
      for (const [index, action] of actions.entries()) {
        const playerSocket = createMinPokerSocketMock(`socket-${index}`);
        playerSocket.data.principalKey = `account:user-${action.playerIndex + 1}`;
        await service.handleBetActionCommand(playerSocket, {
          action: action.action,
          correlationId: `00000000-0000-4000-8000-00000000000${index + 1}`,
          handId: currentMatch.handId!,
          matchId: 'game-1',
          totalBet: 0,
          turnId: currentMatch.turnId,
        });
      }

      expect(currentMatch.bettingStreet).toBe(MinPokerBettingStreet.Runout);
      await vi.advanceTimersByTimeAsync(3000);

      expect(runoutEvents.map((event) => event.board?.length)).toEqual([3, 4, 5]);
      expect(runoutEvents.map((event) => event.bettingStreet)).toEqual([
        MinPokerBettingStreet.Runout,
        MinPokerBettingStreet.Runout,
        MinPokerBettingStreet.Complete,
      ]);
      expect(currentMatch.revealedHands).toHaveLength(3);
      expect(MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState).toHaveBeenCalledOnce();
      expect(currentMatch.confirmedState?.completedHands).toBe(1);
    });

    it('pauses a runout after a failed hand commit and resumes it explicitly', async () => {
      vi.useFakeTimers();
      let currentMatch: MinPokerGame = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', principalKey: 'account:user-1', seat: 0 }),
          new MinPokerPlayer({ id: 'player-2', principalKey: 'account:user-2', seat: 1 }),
          new MinPokerPlayer({ id: 'player-3', principalKey: 'account:user-3', seat: 2 }),
          null,
          null,
          null,
        ],
      });
      const deck: MinPokerDeck = new MinPokerDeck();
      currentMatch.start(new MinPokerDeck(['As', 'Kd', 'Qh']), deck);
      currentMatch.players[0]!.stack = 10;
      currentMatch.players[1]!.stack = 5;
      let storedDeck: MinPokerDeck = deck;
      const runoutEvents: MinPokerUpdatedEvent[] = [];
      const game = Object.assign(new MinPokerGameEntity(), {
        creator: { id: 'owner-1' },
        id: 'game-1',
        status: MinPokerGameStatus.Active,
      });
      const socket = { data: { accountId: 'owner-1' }, id: 'owner-socket' } as any;
      service.setRunoutUpdateHandler((event: MinPokerUpdatedEvent) => {
        runoutEvents.push(event);
        return Promise.resolve();
      });
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockImplementation(() => currentMatch);
      MINPOKER_MATCH_REPOSITORY_MOCK.save.mockImplementation((match: MinPokerGame) => {
        currentMatch = match;
        return match;
      });
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockImplementation(() => storedDeck);
      MINPOKER_DECK_REPOSITORY_MOCK.save.mockImplementation((_matchId: string, nextDeck: MinPokerDeck) => {
        storedDeck = nextDeck;
        return nextDeck;
      });
      MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState.mockRejectedValueOnce(new Error('write failed'));
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(game);
      MINPOKER_GAME_REPOSITORY_MOCK.updateStatus.mockImplementation((_matchId: string, status: MinPokerGameStatus) => {
        game.status = status;
        return Promise.resolve();
      });

      const actions: Array<{ playerIndex: number; action: MinPokerBetAction }> = [
        { playerIndex: 0, action: MinPokerBetAction.Call },
        { playerIndex: 1, action: MinPokerBetAction.Call },
        { playerIndex: 2, action: MinPokerBetAction.Check },
      ];
      for (const [index, action] of actions.entries()) {
        const playerSocket = createMinPokerSocketMock(`socket-${index}`);
        playerSocket.data.principalKey = `account:user-${action.playerIndex + 1}`;
        await service.handleBetActionCommand(playerSocket, {
          action: action.action,
          correlationId: `00000000-0000-4000-8000-00000000000${index + 1}`,
          handId: currentMatch.handId!,
          matchId: 'game-1',
          totalBet: 0,
          turnId: currentMatch.turnId,
        });
      }

      await vi.advanceTimersByTimeAsync(3000);

      expect(currentMatch.status).toBe(MinPokerGameStatus.Paused);
      expect(currentMatch.bettingStreet).toBe(MinPokerBettingStreet.Runout);
      expect(currentMatch.board).toHaveLength(4);
      expect(runoutEvents.at(-1)?.status).toBe(MinPokerGameStatus.Paused);

      await service.handleResumeCommand(socket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      });
      await vi.advanceTimersByTimeAsync(0);

      expect(currentMatch.status).toBe(MinPokerGameStatus.Active);
      expect(currentMatch.bettingStreet).toBe(MinPokerBettingStreet.Complete);
      expect(currentMatch.board).toHaveLength(5);
      expect(currentMatch.confirmedState?.completedHands).toBe(1);
    });
  });

  describe('handleLeaveCommand()', () => {
    it('removes a participant between hands and records their voluntary exit', async () => {
      const confirmedState = new MinPokerConfirmedState({
        completedHands: 2,
        players: [
          { participantId: 'player-1', seat: 0, stack: 400, placement: null, exitReason: null },
          { participantId: 'player-2', seat: 1, stack: 1600, placement: null, exitReason: null },
        ],
      });
      const match = new MinPokerGame({
        bettingStreet: MinPokerBettingStreet.Complete,
        confirmedState,
        confirmedStateVersion: 1,
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:user-1', seat: 0, stack: 400 }),
          new MinPokerPlayer({ id: 'player-2', name: 'Bob', principalKey: 'account:user-2', seat: 1, stack: 1600 }),
          null,
          null,
          null,
          null,
        ],
        status: MinPokerGameStatus.Active,
      });
      const participation = Object.assign(new MinPokerParticipationEntity(), {
        gameId: 'game-1',
        participantId: 'player-1',
        principalKey: 'account:user-1',
        seat: 0,
      });
      const socket = createMinPokerSocketMock();
      socket.data.accountId = 'user-1';
      socket.data.participantId = 'player-1';
      socket.data.principalKey = 'account:user-1';
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.findByPrincipalKey.mockResolvedValue(participation);

      const command: MinPokerLeaveCommand = {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      };
      await service.handleLeaveCommand(socket, command);

      const updatedMatch: MinPokerGame = MINPOKER_MATCH_REPOSITORY_MOCK.save.mock.calls[0][0];
      expect(updatedMatch.players[0]).toBeNull();
      expect(updatedMatch.confirmedState?.players).toContainEqual(
        expect.objectContaining({
          exitReason: 'voluntary',
          participantId: 'player-1',
          placement: 2,
          stack: 400,
        }),
      );
      expect(updatedMatch.confirmedState?.removedChips).toBe(400);
      expect(MINPOKER_PARTICIPATION_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('game-1', 'player-1');
      expect(MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState).toHaveBeenCalledOnce();
    });

    it('keeps an all-in participant until the active hand is settled', async () => {
      const match = new MinPokerGame({
        bettingStreet: MinPokerBettingStreet.Preflop,
        confirmedState: new MinPokerConfirmedState({
          players: [
            { participantId: 'player-1', seat: 0, stack: 0, placement: null, exitReason: null },
            { participantId: 'player-2', seat: 1, stack: 1000, placement: null, exitReason: null },
          ],
        }),
        confirmedStateVersion: 1,
        creatorId: 'owner-1',
        currentBet: 100,
        currentTurnSeat: 1,
        handId: 'hand-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({
            allIn: true,
            bet: 100,
            handContribution: 100,
            id: 'player-1',
            name: 'Alice',
            principalKey: 'account:user-1',
            seat: 0,
            stack: 0,
          }),
          new MinPokerPlayer({
            bet: 100,
            handContribution: 100,
            id: 'player-2',
            name: 'Bob',
            principalKey: 'account:user-2',
            seat: 1,
            stack: 900,
          }),
          null,
          null,
          null,
          null,
        ],
        status: MinPokerGameStatus.Active,
      });
      const participation = Object.assign(new MinPokerParticipationEntity(), {
        gameId: 'game-1',
        participantId: 'player-1',
        principalKey: 'account:user-1',
        seat: 0,
      });
      const socket = createMinPokerSocketMock();
      socket.data.accountId = 'user-1';
      socket.data.participantId = 'player-1';
      socket.data.principalKey = 'account:user-1';
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.findByPrincipalKey.mockResolvedValue(participation);
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockReturnValue(new MinPokerDeck());

      await service.handleLeaveCommand(socket, { correlationId: TEST_CORRELATION_ID, matchId: 'game-1' });

      const updatedMatch: MinPokerGame = MINPOKER_MATCH_REPOSITORY_MOCK.save.mock.calls[0][0];
      expect(updatedMatch.players[0]).toBeNull();
      expect(updatedMatch.departedPlayers[0]).toEqual(expect.objectContaining({ allIn: true, folded: false }));
      expect(updatedMatch.confirmedState?.players[0].exitReason).toBe('voluntary_pending');
      expect(MINPOKER_PARTICIPATION_REPOSITORY_MOCK.delete).not.toHaveBeenCalled();
      expect(MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState).toHaveBeenCalledOnce();
    });
  });

  describe('handleSyncCommand()', () => {
    it('allows a participant to request a lobby snapshot', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:user-1', seat: 0 }),
          null,
          null,
          null,
          null,
          null,
        ],
      });
      const socket = createMinPokerSocketMock();
      socket.data.principalKey = 'account:user-1';
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_ROOM_SYSTEM_MOCK.getPlayerRoomName.mockReturnValue(null);

      const event = await service.handleSyncCommand(socket, {
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
      });

      expect(MINPOKER_ROOM_SYSTEM_MOCK.addPlayerToRoom).toHaveBeenCalledWith(socket, 'game-1');
      expect(socket.data.participantId).toBe('player-1');
      expect(event.matchId).toBe('game-1');
    });

    it('rejects synchronization requests from non-participants and non-owners', async () => {
      const match = new MinPokerGame({
        creatorId: 'owner-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({ id: 'player-1', name: 'Alice', principalKey: 'account:user-1', seat: 0 }),
          null,
          null,
          null,
          null,
          null,
        ],
      });
      const socket = createMinPokerSocketMock();
      socket.data.principalKey = 'account:outsider';
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      await expect(
        service.handleSyncCommand(socket, {
          correlationId: TEST_CORRELATION_ID,
          matchId: 'game-1',
        }),
      ).rejects.toThrow(ForbiddenException);

      expect(MINPOKER_ROOM_SYSTEM_MOCK.addPlayerToRoom).not.toHaveBeenCalled();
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

    it('provides legal betting actions only to the participant whose turn it is', async () => {
      const player = new MinPokerPlayer({
        hand: ['Ah', 'Ks'],
        id: 'player-1',
        name: 'Alice',
        principalKey: 'account:player-1',
        seat: 0,
        stack: 100,
      });
      const opponent = new MinPokerPlayer({
        id: 'player-2',
        name: 'Bob',
        principalKey: 'account:player-2',
        seat: 1,
        stack: 100,
      });
      const match = new MinPokerGame({
        bettingStreet: MinPokerBettingStreet.Preflop,
        creatorId: 'owner-1',
        currentBet: 10,
        currentTurnSeat: 0,
        handId: 'hand-1',
        id: 'game-1',
        players: [player, opponent, null, null, null, null],
        status: MinPokerGameStatus.Active,
        turnId: 1,
      });
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);

      const playerEvent = await service.toUpdatedEventForSocket('game-1', {
        data: { principalKey: 'account:player-1' },
        id: 'player-socket',
      } as any);

      expect(playerEvent.legalActions).toEqual([
        MinPokerBetAction.Fold,
        MinPokerBetAction.Call,
        MinPokerBetAction.Raise,
      ]);
      expect(playerEvent.callAmount).toBe(10);
      expect(playerEvent.minRaiseTo).toBe(20);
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

    it('advances and settles the hand when the owner removes the player whose turn it is', async () => {
      const confirmedState = new MinPokerConfirmedState({
        players: [
          { participantId: 'participant-1', seat: 0, stack: 990, placement: null, exitReason: null },
          { participantId: 'player-2', seat: 1, stack: 990, placement: null, exitReason: null },
        ],
      });
      const match = new MinPokerGame({
        bettingStreet: MinPokerBettingStreet.Preflop,
        confirmedState,
        confirmedStateVersion: 1,
        creatorId: 'owner-1',
        currentBet: 10,
        currentTurnSeat: 0,
        handId: 'hand-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({
            bet: 10,
            handContribution: 10,
            id: 'participant-1',
            name: 'Alice',
            principalKey: 'account:user-1',
            seat: 0,
            stack: 990,
          }),
          new MinPokerPlayer({
            bet: 10,
            handContribution: 10,
            id: 'player-2',
            name: 'Bob',
            principalKey: 'account:user-2',
            seat: 1,
            stack: 990,
          }),
          null,
          null,
          null,
          null,
        ],
        status: MinPokerGameStatus.Active,
      });
      const socket = {
        data: { accountId: 'owner-1', principalKey: 'account:owner-1' },
        id: 'owner-socket',
      } as any;
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(
        Object.assign(new MinPokerGameEntity(), { creator: { id: 'owner-1' }, id: 'game-1' }),
      );
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.delete.mockResolvedValue(
        Object.assign(new MinPokerParticipationEntity(), {
          gameId: 'game-1',
          participantId: 'participant-1',
          principalKey: 'account:user-1',
        }),
      );
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockReturnValue(new MinPokerDeck());

      const event = await service.handleManageParticipantCommand(socket, {
        action: MinPokerParticipantAction.Remove,
        correlationId: TEST_CORRELATION_ID,
        matchId: 'game-1',
        participantId: 'participant-1',
      });

      const updatedMatch: MinPokerGame = MINPOKER_MATCH_REPOSITORY_MOCK.save.mock.calls[0][0];
      expect(updatedMatch.handWinnerId).toBe('player-2');
      expect(updatedMatch.players[0]).toBeNull();
      expect(updatedMatch.players[1]?.stack).toBe(1010);
      expect(updatedMatch.currentTurnSeat).toBeNull();
      expect(updatedMatch.confirmedState?.players).toContainEqual(
        expect.objectContaining({ exitReason: 'removed', participantId: 'participant-1', placement: 2 }),
      );
      expect(event.handWinnerId).toBe('player-2');
      expect(MINPOKER_GAME_REPOSITORY_MOCK.saveConfirmedState).toHaveBeenCalledOnce();
    });

    it('keeps a folded removed player contribution in the pot until the hand resolves', async () => {
      const match = new MinPokerGame({
        bettingStreet: MinPokerBettingStreet.Flop,
        confirmedState: new MinPokerConfirmedState({
          players: [
            { participantId: 'participant-1', seat: 0, stack: 995, placement: null, exitReason: null },
            { participantId: 'player-2', seat: 1, stack: 990, placement: null, exitReason: null },
            { participantId: 'player-3', seat: 2, stack: 990, placement: null, exitReason: null },
          ],
        }),
        confirmedStateVersion: 1,
        creatorId: 'owner-1',
        currentBet: 10,
        currentTurnSeat: 1,
        handId: 'hand-1',
        id: 'game-1',
        players: [
          new MinPokerPlayer({
            bet: 5,
            folded: true,
            handContribution: 5,
            id: 'participant-1',
            name: 'Alice',
            principalKey: 'account:user-1',
            seat: 0,
            stack: 995,
          }),
          new MinPokerPlayer({
            bet: 10,
            handContribution: 10,
            id: 'player-2',
            name: 'Bob',
            principalKey: 'account:user-2',
            seat: 1,
            stack: 990,
          }),
          new MinPokerPlayer({
            bet: 10,
            handContribution: 10,
            id: 'player-3',
            name: 'Carol',
            principalKey: 'account:user-3',
            seat: 2,
            stack: 990,
          }),
          null,
          null,
          null,
        ],
        status: MinPokerGameStatus.Active,
      });
      MINPOKER_GAME_REPOSITORY_MOCK.findOne.mockResolvedValue(
        Object.assign(new MinPokerGameEntity(), { creator: { id: 'owner-1' }, id: 'game-1' }),
      );
      MINPOKER_MATCH_REPOSITORY_MOCK.findOne.mockReturnValue(match);
      MINPOKER_PARTICIPATION_REPOSITORY_MOCK.delete.mockResolvedValue(
        Object.assign(new MinPokerParticipationEntity(), {
          gameId: 'game-1',
          participantId: 'participant-1',
          principalKey: 'account:user-1',
        }),
      );
      MINPOKER_DECK_REPOSITORY_MOCK.findOne.mockReturnValue(new MinPokerDeck());

      await service.handleManageParticipantCommand(
        { data: { accountId: 'owner-1', principalKey: 'account:owner-1' }, id: 'owner-socket' } as any,
        {
          action: MinPokerParticipantAction.Remove,
          correlationId: TEST_CORRELATION_ID,
          matchId: 'game-1',
          participantId: 'participant-1',
        },
      );

      const updatedMatch: MinPokerGame = MINPOKER_MATCH_REPOSITORY_MOCK.save.mock.calls[0][0];
      expect(updatedMatch.players[0]).toBeNull();
      expect(updatedMatch.departedPlayers[0]).toEqual(expect.objectContaining({ exitReason: 'removed_pending' }));
      expect(updatedMatch.getPot()).toBe(25);
      expect(updatedMatch.confirmedState?.players[0].exitReason).toBe('removed_pending');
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
        revealedHands: [{ participantId: 'started-participant', name: 'Started', cards: ['As', 'Kd'] }],
        status: MinPokerGameStatus.Active,
      });
      MINPOKER_MATCH_REPOSITORY_MOCK.findAll.mockReturnValue([waitingGame, startedGame]);

      await service.deleteUserResources('user-1', TEST_CORRELATION_ID);

      expect(waitingGame.hasParticipants()).toBe(false);
      expect(startedParticipant.name).toBe('');
      expect(startedParticipant.principalKey).toBe('');
      expect(startedGame.revealedHands).toEqual([
        { participantId: startedParticipant.id, name: '', cards: ['As', 'Kd'] },
      ]);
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
