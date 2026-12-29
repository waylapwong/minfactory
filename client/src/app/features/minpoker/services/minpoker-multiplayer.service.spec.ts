import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthenticationService } from '../../../core/authentication/services/authentication.service';
import { AUTHENTICATION_SERVICE_MOCK } from '../../../core/authentication/mocks/authentication.service.mock';
import { SocketAuthenticationService } from '../../../core/socket/services/socket-authentication.service';
import { SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../../core/socket/mocks/socket-authentication.service.mock';
import { MINPOKER_GUEST_SESSION_REPOSITORY_MOCK } from '../mocks/minpoker-guest-session.repository.mock';
import { MINPOKER_SOCKET_REPOSITORY_MOCK } from '../mocks/minpoker-socket.repository.mock';
import { MinPokerMatchJoinCommand } from '../models/commands/minpoker-match-join.command';
import { MinPokerMatchLeaveCommand } from '../models/commands/minpoker-match-leave.command';
import { MinPokerMatchSeatCommand } from '../models/commands/minpoker-match-seat.command';
import { MinPokerMatchManageParticipantCommand } from '../models/commands/minpoker-match-manage-participant.command';
import { MinPokerMatchSyncCommand } from '../models/commands/minpoker-match-sync.command';
import { MinPokerBetAction } from '../models/enums/minpoker-bet-action.enum';
import { MinPokerMatchCommand } from '../models/enums/minpoker-match-command.enum';
import { MinPokerParticipantAction } from '../models/enums/minpoker-participant-action.enum';
import { MinPokerMatchEvent } from '../models/enums/minpoker-match-event.enum';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum';
import { MinPokerMatchConnectedEvent } from '../models/events/minpoker-match-connected.event';
import { MinPokerMatchHandDealtEvent } from '../models/events/minpoker-match-hand-dealt.event';
import { MinPokerMatchUnavailableEvent } from '../models/events/minpoker-match-unavailable.event';
import { MinPokerMatchUpdatedEvent } from '../models/events/minpoker-match-updated.event';
import { MinPokerSocketRepository } from '../repositories/minpoker-socket.repository';
import { MinPokerGuestSessionRepository } from '../repositories/minpoker-guest-session.repository';
import { MinPokerMultiplayerService } from './minpoker-multiplayer.service';

describe('MinPokerMultiplayerService', () => {
  let service: MinPokerMultiplayerService;

  const emitUpdatedEvent = (
    matchId: string,
    ownParticipantId: string | null,
    overrides: Partial<MinPokerMatchUpdatedEvent> = {},
  ): void => {
    const updatedCb = vi
      .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
      .mock.calls.find((call) => call[0] === MinPokerMatchEvent.Updated)![1] as (
      event: MinPokerMatchUpdatedEvent,
    ) => void;
    updatedCb({
      bigBlind: 0,
      bannedParticipants: [],
      isOwner: false,
      matchId,
      name: 'Table',
      observers: [],
      ownParticipantId,
      players: [],
      smallBlind: 0,
      status: MinPokerGameStatus.Waiting,
      tableSize: 6,
      ...overrides,
    });
  };

  beforeEach(() => {
    MINPOKER_SOCKET_REPOSITORY_MOCK.connect.mockClear();
    MINPOKER_SOCKET_REPOSITORY_MOCK.disconnect.mockClear();
    MINPOKER_SOCKET_REPOSITORY_MOCK.on.mockClear();
    MINPOKER_SOCKET_REPOSITORY_MOCK.off.mockClear();
    MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.connect.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.disconnect.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.connect.mockResolvedValue(undefined);
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue(null);
    MINPOKER_GUEST_SESSION_REPOSITORY_MOCK.ensureSession.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthenticationService, useValue: AUTHENTICATION_SERVICE_MOCK },
        { provide: MinPokerGuestSessionRepository, useValue: MINPOKER_GUEST_SESSION_REPOSITORY_MOCK },
        { provide: MinPokerSocketRepository, useValue: MINPOKER_SOCKET_REPOSITORY_MOCK },
        { provide: SocketAuthenticationService, useValue: SOCKET_AUTHENTICATION_SERVICE_MOCK },
      ],
    });
    service = TestBed.inject(MinPokerMultiplayerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('sends a typed action bound to the current hand and turn, then blocks after an unknown outcome', async () => {
    service.setGameId('match-1');
    await service.connect('Alice');
    emitUpdatedEvent('match-1', 'player-1', {
      handId: 'hand-1',
      legalActions: [MinPokerBetAction.Raise],
      status: MinPokerGameStatus.Active,
      turnId: 7,
    });

    service.betAction(MinPokerBetAction.Raise, 250);
    expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
      MinPokerMatchCommand.BetAction,
      expect.objectContaining({
        action: MinPokerBetAction.Raise,
        handId: 'hand-1',
        matchId: 'match-1',
        totalBet: 250,
        turnId: 7,
      }),
    );
    await vi.waitFor(() => expect(service.actionPending()).toBe(false));

    MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValue({
      status: 'unknown',
      correlationId: 'uncertain-action',
      reason: 'timeout',
    });
    service.betAction(MinPokerBetAction.Raise, 300);
    await vi.waitFor(() => expect(service.needsActionSync()).toBe(true));
    const callsBeforeBlockedAttempt: number = MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mock.calls.length;
    service.betAction(MinPokerBetAction.Raise, 350);
    expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledTimes(callsBeforeBlockedAttempt);

    MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValue({
      status: 'success',
      correlationId: 'manual-sync',
    });
    service.syncGame();
    await vi.waitFor(() => expect(service.needsActionSync()).toBe(false));
  });

  describe('connect()', () => {
    it('should connect through the shared socket authentication service', async () => {
      await service.connect('Chris');

      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.connect).toHaveBeenCalledWith(MINPOKER_SOCKET_REPOSITORY_MOCK, false);
      expect(MINPOKER_GUEST_SESSION_REPOSITORY_MOCK.ensureSession).toHaveBeenCalledOnce();
    });

    it('should include the selected name in the join command', async () => {
      service.setGameId('match-42');
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;

      connectedCb({});

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinPokerMatchCommand.Join,
        expect.objectContaining({ matchId: 'match-42', playerName: 'Chris' }),
      );
    });

    it('joins after an owner switches from management to player participation', async () => {
      service.setGameId('match-42');
      await service.connect('', true);
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb({});
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      await service.connect('Chris');

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinPokerMatchCommand.Join,
        expect.objectContaining({ matchId: 'match-42', playerName: 'Chris' }),
      );
      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.connect).toHaveBeenCalledOnce();
    });

    it('should subscribe to Connected, HandDealt and Updated events', async () => {
      await service.connect('Chris');

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.on).toHaveBeenCalledWith(
        MinPokerMatchEvent.Connected,
        expect.any(Function),
      );
      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.on).toHaveBeenCalledWith(
        MinPokerMatchEvent.HandDealt,
        expect.any(Function),
      );
      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.on).toHaveBeenCalledWith(MinPokerMatchEvent.Updated, expect.any(Function));
    });

    it('should only subscribe once even when called multiple times', async () => {
      await service.connect('Chris');
      await service.connect('Chris');
      await service.connect('Chris');

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.on).toHaveBeenCalledTimes(4);
    });
  });

  describe('disconnect()', () => {
    it('should call socketRepository disconnect', () => {
      service.disconnect();

      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.disconnect).toHaveBeenCalledWith(MINPOKER_SOCKET_REPOSITORY_MOCK);
    });

    it('should unsubscribe from events when connected', async () => {
      await service.connect('Chris');
      service.disconnect();

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.off).toHaveBeenCalledWith(
        MinPokerMatchEvent.Connected,
        expect.any(Function),
      );
      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.off).toHaveBeenCalledWith(
        MinPokerMatchEvent.HandDealt,
        expect.any(Function),
      );
      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.off).toHaveBeenCalledWith(
        MinPokerMatchEvent.Unavailable,
        expect.any(Function),
      );
      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.off).toHaveBeenCalledWith(
        MinPokerMatchEvent.Updated,
        expect.any(Function),
      );
    });

    it('should not unsubscribe if not connected', () => {
      service.disconnect();

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.off).not.toHaveBeenCalled();
    });

    it('should only unsubscribe once for multiple disconnects after connect', async () => {
      await service.connect('Chris');
      service.disconnect();
      service.disconnect();

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.off).toHaveBeenCalledTimes(4);
    });
  });

  describe('seatGame()', () => {
    it('should not emit Seat command without a participation', () => {
      service.setGameId('match-42');

      service.seatGame(2);

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).not.toHaveBeenCalled();
    });

    describe('manageParticipant()', () => {
      it('sends an owner action for a participant', async () => {
        service.setGameId('match-42');
        await service.connect('Chris');
        emitUpdatedEvent('match-42', null);
        const ownerEvent: MinPokerMatchUpdatedEvent = {
          bigBlind: 0,
          bannedParticipants: [],
          isOwner: true,
          matchId: 'match-42',
          name: 'Table',
          observers: [],
          ownParticipantId: null,
          players: [],
          smallBlind: 0,
          status: MinPokerGameStatus.Waiting,
          tableSize: 6,
        };
        const updatedCb = vi
          .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
          .mock.calls.find((call) => call[0] === MinPokerMatchEvent.Updated)![1] as (
          event: MinPokerMatchUpdatedEvent,
        ) => void;
        updatedCb(ownerEvent);
        MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

        service.manageParticipant('participant-1', MinPokerParticipantAction.Ban);

        const [event, command] = vi.mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
        expect(event).toBe(MinPokerMatchCommand.ManageParticipant);
        expect(command).toBeInstanceOf(MinPokerMatchManageParticipantCommand);
        expect(command).toMatchObject({
          action: MinPokerParticipantAction.Ban,
          matchId: 'match-42',
          participantId: 'participant-1',
        });
      });

      it('does not send management commands to non-owners', () => {
        service.setGameId('match-42');

        service.manageParticipant('participant-1', MinPokerParticipantAction.Remove);

        expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).not.toHaveBeenCalled();
      });
    });

    describe('manager sync', () => {
      it('syncs the lobby without joining as a participant', async () => {
        service.setGameId('match-42');
        await service.connect('', true);
        const connectedCb = vi
          .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
          .mock.calls.find((call) => call[0] === MinPokerMatchEvent.Connected)![1] as (
          event: MinPokerMatchConnectedEvent,
        ) => void;
        connectedCb({});

        const [event, command] = vi.mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
        expect(event).toBe(MinPokerMatchCommand.Sync);
        expect(command).toBeInstanceOf(MinPokerMatchSyncCommand);
        expect(command).toMatchObject({ matchId: 'match-42' });
        expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).not.toHaveBeenCalledWith(
          MinPokerMatchCommand.Join,
          expect.anything(),
        );
      });
    });

    it('should not emit Seat command when matchId is missing', async () => {
      const connectedEvent: MinPokerMatchConnectedEvent = {};
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);
      emitUpdatedEvent('match-42', 'participant-1');
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      service.seatGame(2);

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).not.toHaveBeenCalled();
    });

    it('should emit Seat command', async () => {
      service.setGameId('match-42');
      const connectedEvent: MinPokerMatchConnectedEvent = {};
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);
      emitUpdatedEvent('match-42', 'participant-1');
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      service.seatGame(2);

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinPokerMatchCommand.Seat,
        expect.any(Object),
      );
    });

    it('should emit Seat command as MinPokerMatchSeatCommand with correct values', async () => {
      service.setGameId('match-42');

      const connectedEvent: MinPokerMatchConnectedEvent = {};
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);
      emitUpdatedEvent('match-42', 'participant-1');
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      service.seatGame(2);

      const emitArgs = vi.mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinPokerMatchCommand.Seat);
      expect(emitArgs[1]).toBeInstanceOf(MinPokerMatchSeatCommand);
      expect((emitArgs[1] as MinPokerMatchSeatCommand).seat).toBe(2);
      expect((emitArgs[1] as MinPokerMatchSeatCommand).matchId).toBe('match-42');
      expect(emitArgs[1]).not.toHaveProperty('playerName');
    });

    it('should explain a seat conflict while keeping the participant a spectator', async () => {
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValue({
        status: 'rejected',
        correlationId: 'test-id',
        code: 'SEAT_OCCUPIED',
      });
      service.setGameId('match-42');
      await service.connect('Chris');
      emitUpdatedEvent('match-42', 'participant-1');

      service.seatGame(2);
      await Promise.resolve();

      expect(service.statusMessage()).toBe('Der Sitz ist nicht mehr verfügbar. Du bist weiterhin Zuschauer.');
    });
  });

  describe('setGameId()', () => {
    it('should update the game id in the domain', () => {
      service.setGameId('new-game-id');

      expect(service.game().gameId).toBe('new-game-id');
    });

    it('should clear the hand when switching to a different match', async () => {
      service.setGameId('game-1');
      await service.connect('Chris');
      const handDealtCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.HandDealt)![1] as (p: MinPokerMatchHandDealtEvent) => void;
      handDealtCb({ hand: ['Ah', 'Ks'] });
      expect(service.game().hand).toEqual(['Ah', 'Ks']);

      service.setGameId('game-2');

      expect(service.game().hand).toEqual([]);
    });

    it('should not reset match when same game id is set again', async () => {
      service.setGameId('game-1');
      await service.connect('Chris');
      const handDealtCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.HandDealt)![1] as (p: MinPokerMatchHandDealtEvent) => void;
      handDealtCb({ hand: ['Ah', 'Ks'] });

      service.setGameId('game-1');

      expect(service.game().hand).toEqual(['Ah', 'Ks']);
    });
  });

  describe('game signal', () => {
    it('should return initial game view model', () => {
      expect(service.game()).toBeDefined();
    });

    it('should update seats when match updated event fires', async () => {
      const updatedEvent: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        bannedParticipants: [],
        isOwner: false,
        matchId: 'game-1',
        name: 'Test Table',
        observers: [],
        ownParticipantId: 'player-1',
        players: [{ id: 'player-1', name: 'Chris', seat: 0, stack: 200, connected: true }],
        smallBlind: 10,
        status: MinPokerGameStatus.Waiting,
        tableSize: 6,
      };

      await service.connect('Chris');
      service.setGameId('game-1');
      const updatedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Updated)![1] as (p: MinPokerMatchUpdatedEvent) => void;
      updatedCb(updatedEvent);

      expect(service.game().gameId).toBe('game-1');
      expect(service.game().seats[0]).toEqual(expect.objectContaining({ name: 'Chris', seat: 0, stack: 200 }));
      expect(service.game().seats[1]).toBeNull();
    });

    it('should use the recipient-specific hand from a matching game update', async () => {
      const handDealtEvent: MinPokerMatchHandDealtEvent = { hand: ['Ah', 'Ks'] };
      const updatedEvent: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        bannedParticipants: [],
        hand: ['Ah', 'Ks'],
        handId: 'hand-1',
        isOwner: false,
        matchId: 'game-1',
        name: 'Test Table',
        observers: [],
        ownParticipantId: 'player-1',
        players: [{ id: 'player-1', name: 'Chris', seat: 0, stack: 200, connected: true }],
        smallBlind: 10,
        status: MinPokerGameStatus.Waiting,
        tableSize: 6,
      };

      service.setGameId('game-1');
      service.setGameId('game-1');
      await service.connect('Chris');
      const handDealtCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.HandDealt)![1] as (p: MinPokerMatchHandDealtEvent) => void;
      const updatedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Updated)![1] as (p: MinPokerMatchUpdatedEvent) => void;

      handDealtCb(handDealtEvent);
      updatedCb(updatedEvent);

      expect(service.game().hand).toEqual(['Ah', 'Ks']);
    });

    it('should not preserve hand when updated event is for a different match', async () => {
      const handDealtEvent: MinPokerMatchHandDealtEvent = { hand: ['Ah', 'Ks'] };
      const updatedEventOtherMatch: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        bannedParticipants: [],
        isOwner: false,
        matchId: 'game-2',
        name: 'Other Table',
        observers: [],
        ownParticipantId: null,
        players: [],
        smallBlind: 10,
        status: MinPokerGameStatus.Waiting,
        tableSize: 6,
      };

      service.setGameId('game-1');
      await service.connect('Chris');
      const handDealtCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.HandDealt)![1] as (p: MinPokerMatchHandDealtEvent) => void;
      const updatedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Updated)![1] as (p: MinPokerMatchUpdatedEvent) => void;

      handDealtCb(handDealtEvent);
      updatedCb(updatedEventOtherMatch);

      expect(service.game().hand).toEqual([]);
    });
  });

  describe('onMatchHandDealtEvent', () => {
    it('should update the hand in the game view model', async () => {
      const handDealtEvent: MinPokerMatchHandDealtEvent = { hand: ['Ah', 'Ks'] };

      await service.connect('Chris');
      const handDealtCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.HandDealt)![1] as (p: MinPokerMatchHandDealtEvent) => void;
      handDealtCb(handDealtEvent);

      expect(service.game().hand).toEqual(['Ah', 'Ks']);
    });

    it('should return empty hand initially', () => {
      expect(service.game().hand).toEqual([]);
    });
  });

  describe('playerId signal', () => {
    it('should return empty string initially', () => {
      expect(service.playerId()).toBe('');
    });

    it('should update when the match event identifies the participant', async () => {
      const connectedEvent: MinPokerMatchConnectedEvent = {};
      const updatedEvent: MinPokerMatchUpdatedEvent = {
        bigBlind: 0,
        bannedParticipants: [],
        isOwner: false,
        matchId: 'game-1',
        name: 'Table',
        observers: [],
        ownParticipantId: 'participant-123',
        players: [],
        smallBlind: 0,
        status: MinPokerGameStatus.Waiting,
        tableSize: 6,
      };

      service.setGameId('game-1');
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);
      const updatedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Updated)![1] as (p: MinPokerMatchUpdatedEvent) => void;
      updatedCb(updatedEvent);

      expect(service.playerId()).toBe('participant-123');
    });
  });

  describe('onMatchConnectedEvent', () => {
    it('should emit Join command with name, not a client-supplied identity', async () => {
      const connectedEvent: MinPokerMatchConnectedEvent = {};
      service.setGameId('game-99');

      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);

      const emitArgs = vi.mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinPokerMatchCommand.Join);
      expect(emitArgs[1]).toBeInstanceOf(MinPokerMatchJoinCommand);
      expect((emitArgs[1] as MinPokerMatchJoinCommand).matchId).toBe('game-99');
      expect((emitArgs[1] as MinPokerMatchJoinCommand).playerName).toBe('Chris');
    });

    describe('onMatchUnavailableEvent', () => {
      it('shows a return-to-lobby message when the current game is deleted', async () => {
        service.setGameId('deleted-game');
        await service.connect('Chris');
        const unavailableCb = vi
          .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
          .mock.calls.find((call) => call[0] === MinPokerMatchEvent.Unavailable)![1] as (
          event: MinPokerMatchUnavailableEvent,
        ) => void;

        unavailableCb({ matchId: 'deleted-game' });

        expect(service.errorMessage()).toBe(
          'Diese Partie ist nicht mehr verfügbar. Du kannst zur öffentlichen Übersicht zurückkehren.',
        );
      });

      it('ignores deletion events for other games', async () => {
        service.setGameId('current-game');
        await service.connect('Chris');
        const unavailableCb = vi
          .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
          .mock.calls.find((call) => call[0] === MinPokerMatchEvent.Unavailable)![1] as (
          event: MinPokerMatchUnavailableEvent,
        ) => void;

        unavailableCb({ matchId: 'other-game' });

        expect(service.errorMessage()).toBe('');
      });
    });

    it('shows an unavailable-link message when the server rejects the join', async () => {
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValue({
        status: 'rejected',
        correlationId: 'test-id',
        code: 'NOT_FOUND',
      });
      service.setGameId('deleted-game');

      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb({});
      await Promise.resolve();

      expect(service.errorMessage()).toBe('Diese Partie ist nicht verfügbar. Sie wurde möglicherweise gelöscht.');

      service.setGameId('deleted-game');

      expect(service.errorMessage()).toBe('');
    });

    it('explains a join conflict without hiding creator management', async () => {
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValue({
        status: 'unknown',
        correlationId: 'test-id',
        reason: 'server',
        code: 'CONFLICT',
      });
      service.setGameId('game-99');
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;

      connectedCb({});
      await vi.waitFor(() => expect(service.statusMessage()).toContain('Erstellerverwaltung bleibt verfügbar'));

      expect(service.errorMessage()).toBe('');
      expect(service.statusMessage()).toContain('bereits an einer anderen Partie teilnimmst');
    });
  });

  describe('leaveGame()', () => {
    it('should not emit Leave command without an active participation', () => {
      service.leaveGame();

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).not.toHaveBeenCalled();
    });

    it('should emit Leave command with the current match id', async () => {
      service.setGameId('match-42');

      await service.connect();
      emitUpdatedEvent('match-42', 'participant-1');
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      service.leaveGame();

      const emitArgs = vi.mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinPokerMatchCommand.Leave);
      expect(emitArgs[1]).toBeInstanceOf(MinPokerMatchLeaveCommand);
      expect((emitArgs[1] as MinPokerMatchLeaveCommand).matchId).toBe('match-42');
    });
  });
});
