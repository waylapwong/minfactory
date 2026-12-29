import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SocketAuthenticationService } from '../../../core/socket/services/socket-authentication.service';
import { SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../../core/socket/mocks/socket-authentication.service.mock';
import { MINPOKER_SOCKET_REPOSITORY_MOCK } from '../mocks/minpoker-socket.repository.mock';
import { MinPokerMatchJoinCommand } from '../models/commands/minpoker-match-join.command';
import { MinPokerMatchLeaveCommand } from '../models/commands/minpoker-match-leave.command';
import { MinPokerMatchSeatCommand } from '../models/commands/minpoker-match-seat.command';
import { MinPokerMatchCommand } from '../models/enums/minpoker-match-command.enum';
import { MinPokerMatchEvent } from '../models/enums/minpoker-match-event.enum';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum';
import { MinPokerMatchConnectedEvent } from '../models/events/minpoker-match-connected.event';
import { MinPokerMatchHandDealtEvent } from '../models/events/minpoker-match-hand-dealt.event';
import { MinPokerMatchUnavailableEvent } from '../models/events/minpoker-match-unavailable.event';
import { MinPokerMatchUpdatedEvent } from '../models/events/minpoker-match-updated.event';
import { MinPokerSocketRepository } from '../repositories/minpoker-socket.repository';
import { MinPokerMultiplayerService } from './minpoker-multiplayer.service';

describe('MinPokerMultiplayerService', () => {
  let service: MinPokerMultiplayerService;

  beforeEach(() => {
    MINPOKER_SOCKET_REPOSITORY_MOCK.connect.mockClear();
    MINPOKER_SOCKET_REPOSITORY_MOCK.disconnect.mockClear();
    MINPOKER_SOCKET_REPOSITORY_MOCK.on.mockClear();
    MINPOKER_SOCKET_REPOSITORY_MOCK.off.mockClear();
    MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.connect.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.disconnect.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.connect.mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: MinPokerSocketRepository, useValue: MINPOKER_SOCKET_REPOSITORY_MOCK },
        { provide: SocketAuthenticationService, useValue: SOCKET_AUTHENTICATION_SERVICE_MOCK },
      ],
    });
    service = TestBed.inject(MinPokerMultiplayerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('connect()', () => {
    it('should connect through the shared socket authentication service', async () => {
      await service.connect('Chris');

      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.connect).toHaveBeenCalledWith(MINPOKER_SOCKET_REPOSITORY_MOCK, true);
    });

    it('should include the selected name in the join command', async () => {
      service.setGameId('match-42');
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;

      connectedCb({ playerId: 'player-1' });

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinPokerMatchCommand.Join,
        expect.objectContaining({ matchId: 'match-42', playerId: 'player-1', playerName: 'Chris' }),
      );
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
    it('should not emit Seat command when playerId is missing', () => {
      service.setGameId('match-42');

      service.seatGame(2);

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).not.toHaveBeenCalled();
    });

    it('should not emit Seat command when matchId is missing', async () => {
      const connectedEvent: MinPokerMatchConnectedEvent = { playerId: 'player-1' };
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      service.seatGame(2);

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).not.toHaveBeenCalled();
    });

    it('should emit Seat command', async () => {
      service.setGameId('match-42');
      const connectedEvent: MinPokerMatchConnectedEvent = { playerId: 'player-1' };
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      service.seatGame(2);

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinPokerMatchCommand.Seat,
        expect.any(Object),
      );
    });

    it('should emit Seat command as MinPokerMatchSeatCommand with correct values', async () => {
      service.setGameId('match-42');

      const connectedEvent: MinPokerMatchConnectedEvent = { playerId: 'player-1' };
      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      service.seatGame(2);

      const emitArgs = vi.mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinPokerMatchCommand.Seat);
      expect(emitArgs[1]).toBeInstanceOf(MinPokerMatchSeatCommand);
      expect((emitArgs[1] as MinPokerMatchSeatCommand).seat).toBe(2);
      expect((emitArgs[1] as MinPokerMatchSeatCommand).matchId).toBe('match-42');
      expect((emitArgs[1] as MinPokerMatchSeatCommand).playerId).toBe('player-1');
      expect(emitArgs[1]).not.toHaveProperty('playerName');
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
        creatorId: 'creator-1',
        matchId: 'game-1',
        name: 'Test Table',
        observers: [],
        players: [{ id: 'player-1', name: 'Chris', seat: 0, stack: 200, connected: true }],
        smallBlind: 10,
        status: MinPokerGameStatus.Waiting,
        tableSize: 6,
      };

      await service.connect('Chris');
      const updatedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Updated)![1] as (p: MinPokerMatchUpdatedEvent) => void;
      updatedCb(updatedEvent);

      expect(service.game().gameId).toBe('game-1');
      expect(service.game().seats[0]).toEqual(expect.objectContaining({ name: 'Chris', seat: 0, stack: 200 }));
      expect(service.game().seats[1]).toBeNull();
    });

    it('should preserve hand when match updated event fires', async () => {
      const handDealtEvent: MinPokerMatchHandDealtEvent = { hand: ['Ah', 'Ks'] };
      const updatedEvent: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        creatorId: 'creator-1',
        matchId: 'game-1',
        name: 'Test Table',
        observers: [],
        players: [{ id: 'player-1', name: 'Chris', seat: 0, stack: 200, connected: true }],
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
      updatedCb(updatedEvent);

      expect(service.game().hand).toEqual(['Ah', 'Ks']);
    });

    it('should not preserve hand when updated event is for a different match', async () => {
      const handDealtEvent: MinPokerMatchHandDealtEvent = { hand: ['Ah', 'Ks'] };
      const updatedEventOtherMatch: MinPokerMatchUpdatedEvent = {
        bigBlind: 20,
        creatorId: 'creator-1',
        matchId: 'game-2',
        name: 'Other Table',
        observers: [],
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

    it('should update when connected event fires', async () => {
      const connectedEvent: MinPokerMatchConnectedEvent = { playerId: 'player-123' };

      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);

      expect(service.playerId()).toBe('player-123');
    });
  });

  describe('onMatchConnectedEvent', () => {
    it('should set playerId and emit Join command', async () => {
      const connectedEvent: MinPokerMatchConnectedEvent = { playerId: 'player-42' };
      service.setGameId('game-99');

      await service.connect('Chris');
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);

      expect(service.playerId()).toBe('player-42');
      const emitArgs = vi.mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinPokerMatchCommand.Join);
      expect(emitArgs[1]).toBeInstanceOf(MinPokerMatchJoinCommand);
      expect((emitArgs[1] as MinPokerMatchJoinCommand).playerId).toBe('player-42');
      expect((emitArgs[1] as MinPokerMatchJoinCommand).matchId).toBe('game-99');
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
      connectedCb({ playerId: 'player-1' });
      await Promise.resolve();

      expect(service.errorMessage()).toBe('Diese Partie ist nicht verfügbar. Sie wurde möglicherweise gelöscht.');
    });
  });

  describe('leaveGame()', () => {
    it('should emit Leave command', () => {
      service.leaveGame();

      expect(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinPokerMatchCommand.Leave,
        expect.any(Object),
      );
    });

    it('should emit Leave command as MinPokerMatchLeaveCommand with correct matchId and playerId', async () => {
      service.setGameId('match-42');

      const connectedEvent: MinPokerMatchConnectedEvent = { playerId: 'player-1' };
      await service.connect();
      const connectedCb = vi
        .mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinPokerMatchEvent.Connected)![1] as (p: MinPokerMatchConnectedEvent) => void;
      connectedCb(connectedEvent);
      MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();

      service.leaveGame();

      const emitArgs = vi.mocked(MINPOKER_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinPokerMatchCommand.Leave);
      expect(emitArgs[1]).toBeInstanceOf(MinPokerMatchLeaveCommand);
      expect((emitArgs[1] as MinPokerMatchLeaveCommand).matchId).toBe('match-42');
      expect((emitArgs[1] as MinPokerMatchLeaveCommand).playerId).toBe('player-1');
    });
  });
});
