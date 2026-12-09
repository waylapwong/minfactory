import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinRpsMove, MinRpsResult } from '../../../core/generated';
import { MinRpsMatchCommand } from '../models/enums/minrps-match-command.enum';
import { MinRpsMatchEvent } from '../models/enums/minrps-match-event.enum';
import { MinRpsMatchConnectedPayload } from '../models/payloads/minrps-match-connected.payload';
import { MinRpsMatchLeavePayload } from '../models/payloads/minrps-match-leave.payload';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload';
import { SocketAuthenticationService } from '../../../core/socket/services/socket-authentication.service';
import { SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../../core/socket/mocks/socket-authentication.service.mock';
import { MinRpsSocketRepository } from '../repositories/minrps-socket.repository';
import { MINRPS_SOCKET_REPOSITORY_MOCK } from '../mocks/minrps-socket.repository.mock';
import { MinRpsMultiplayerService } from './minrps-multiplayer.service';

describe('MinRpsMultiplayerService', () => {
  let service: MinRpsMultiplayerService;

  beforeEach(() => {
    MINRPS_SOCKET_REPOSITORY_MOCK.connect.mockClear();
    MINRPS_SOCKET_REPOSITORY_MOCK.disconnect.mockClear();
    MINRPS_SOCKET_REPOSITORY_MOCK.on.mockClear();
    MINRPS_SOCKET_REPOSITORY_MOCK.off.mockClear();
    MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.connect.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.disconnect.mockClear();
    SOCKET_AUTHENTICATION_SERVICE_MOCK.connect.mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: MinRpsSocketRepository, useValue: MINRPS_SOCKET_REPOSITORY_MOCK },
        { provide: SocketAuthenticationService, useValue: SOCKET_AUTHENTICATION_SERVICE_MOCK },
      ],
    });
    service = TestBed.inject(MinRpsMultiplayerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('connect()', () => {
    it('should connect through the shared socket authentication service', () => {
      service.connect();

      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.connect).toHaveBeenCalledWith(MINRPS_SOCKET_REPOSITORY_MOCK, false);
    });

    it('should subscribe to Connected and Updated events', () => {
      service.connect();

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.on).toHaveBeenCalledWith(MinRpsMatchEvent.Connected, expect.any(Function));
      expect(MINRPS_SOCKET_REPOSITORY_MOCK.on).toHaveBeenCalledWith(MinRpsMatchEvent.Updated, expect.any(Function));
    });

    it('should only subscribe once even when called multiple times', () => {
      service.connect();
      service.connect();
      service.connect();

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.on).toHaveBeenCalledTimes(2);
    });

    it('should delegate every connect request', () => {
      service.connect();
      service.connect();
      service.connect();

      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.connect).toHaveBeenCalledTimes(3);
    });
  });

  describe('disconnect()', () => {
    it('should disconnect through the shared socket authentication service', () => {
      service.disconnect();

      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.disconnect).toHaveBeenCalledWith(MINRPS_SOCKET_REPOSITORY_MOCK);
    });

    it('should unsubscribe from events when connected', () => {
      service.connect();
      service.disconnect();

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.off).toHaveBeenCalledWith(MinRpsMatchEvent.Connected, expect.any(Function));
      expect(MINRPS_SOCKET_REPOSITORY_MOCK.off).toHaveBeenCalledWith(MinRpsMatchEvent.Updated, expect.any(Function));
    });

    it('should not unsubscribe if not connected', () => {
      service.disconnect();

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.off).not.toHaveBeenCalled();
    });

    it('should call disconnect multiple times if called multiple times', () => {
      service.disconnect();
      service.disconnect();

      expect(SOCKET_AUTHENTICATION_SERVICE_MOCK.disconnect).toHaveBeenCalledTimes(2);
    });

    it('should only unsubscribe once for multiple disconnects after connect', () => {
      service.connect();
      service.disconnect();
      service.disconnect();

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.off).toHaveBeenCalledTimes(2);
    });
  });

  describe('leaveGame()', () => {
    it('should emit Leave command', () => {
      service.leaveGame();

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinRpsMatchCommand.Leave,
        expect.any(Object),
      );
    });

    it('should emit Leave command as MinRpsMatchLeavePayload', () => {
      service.leaveGame();

      const emitArgs = vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinRpsMatchCommand.Leave);
      expect(emitArgs[1]).toBeInstanceOf(MinRpsMatchLeavePayload);
    });
  });

  describe('playGame()', () => {
    it('should emit Play command', () => {
      service.playGame(MinRpsMove.Rock);

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinRpsMatchCommand.Play,
        expect.any(Object),
      );
    });

    it('should emit Play command as MinRpsMatchPlayPayload', () => {
      service.playGame(MinRpsMove.Rock);

      const emitArgs = vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinRpsMatchCommand.Play);
      expect(emitArgs[1]).toBeInstanceOf(MinRpsMatchPlayPayload);
    });
  });

  describe('seatGame()', () => {
    it('should emit Seat command', () => {
      service.seatGame('player-1', 1);

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinRpsMatchCommand.Seat,
        expect.any(Object),
      );
    });

    it('should emit Seat command as MinRpsMatchSeatPayload', () => {
      service.seatGame('player-1', 1);

      const emitArgs = vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinRpsMatchCommand.Seat);
      expect(emitArgs[1]).toBeInstanceOf(MinRpsMatchSeatPayload);
    });
  });

  describe('syncGame()', () => {
    it('requests a snapshot and replaces the cached game from the acknowledgement', async () => {
      const snapshot: MinRpsMatchUpdatedPayload = {
        matchId: 'match-1',
        observers: [],
        player1HasSelectedMove: false,
        player1Id: '',
        player1Move: MinRpsMove.None,
        player1Name: '',
        player2HasSelectedMove: false,
        player2Id: '',
        player2Move: MinRpsMove.None,
        player2Name: '',
        resultHistory: [MinRpsResult.Player1],
        result: MinRpsResult.Player1,
      };
      service.setGameId('match-1');
      MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockResolvedValueOnce({
        status: 'success',
        correlationId: 'test-id',
        data: snapshot,
      });

      await service.syncGame();

      expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinRpsMatchCommand.Sync,
        expect.any(MinRpsMatchSyncPayload),
      );
      expect(service.game().gameId).toBe('match-1');
      expect(service.game().resultHistory).toEqual([MinRpsResult.Player1]);
    });
  });

  describe('game signal', () => {
    it('should return initial multiplayer viewmodel', () => {
      const game = service.game();

      expect(game).toBeDefined();
    });

    it('should update game signal when match updated event fires', () => {
      const updatedPayload: MinRpsMatchUpdatedPayload = {
        matchId: 'game-1',
        observers: [],
        player1HasSelectedMove: true,
        player1Id: 'player-1',
        player1Move: MinRpsMove.Rock,
        player1Name: 'Player 1',
        player2HasSelectedMove: true,
        player2Id: 'player-2',
        player2Move: MinRpsMove.Scissors,
        player2Name: 'Player 2',
        resultHistory: [MinRpsResult.Player1],
        result: MinRpsResult.Player1,
      };

      service.connect();

      const updatedCb = vi
        .mocked(MINRPS_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinRpsMatchEvent.Updated)![1];
      updatedCb(updatedPayload);

      expect(service.game().result).toBe(MinRpsResult.Player1);
      expect(service.game().resultHistory).toEqual([MinRpsResult.Player1]);
    });
  });

  describe('playerId signal', () => {
    it('should return empty string initially', () => {
      expect(service.playerId()).toBe('');
    });

    it('should update when connected event fires', () => {
      const connectedPayload: MinRpsMatchConnectedPayload = { playerId: 'player-123' } as MinRpsMatchConnectedPayload;

      service.connect();

      const connectedCb = vi
        .mocked(MINRPS_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinRpsMatchEvent.Connected)![1];
      connectedCb(connectedPayload);

      expect(service.playerId()).toBe('player-123');
    });
  });

  describe('onMatchConnectedEvent', () => {
    it('should set playerId and call joinGame on connected event', () => {
      const connectedPayload: MinRpsMatchConnectedPayload = { playerId: 'player-42' } as MinRpsMatchConnectedPayload;
      service.setGameId('match-42');

      service.connect();

      const connectedCb = vi
        .mocked(MINRPS_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinRpsMatchEvent.Connected)![1];
      connectedCb(connectedPayload);

      expect(service.playerId()).toBe('player-42');
      expect(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).toHaveBeenCalledWith(
        MinRpsMatchCommand.Join,
        expect.objectContaining({
          matchId: 'match-42',
          playerId: 'player-42',
        }),
      );
    });
  });

  describe('onMatchUpdatedEvent', () => {
    it('should update game state on updated event', () => {
      const updatedPayload: MinRpsMatchUpdatedPayload = {
        matchId: 'game-xyz',
        observers: ['obs-1', 'obs-2'],
        player1HasSelectedMove: true,
        player1Id: 'p1',
        player1Move: MinRpsMove.Paper,
        player1Name: 'Alice',
        player2HasSelectedMove: true,
        player2Id: 'p2',
        player2Move: MinRpsMove.Scissors,
        player2Name: 'Bob',
        resultHistory: [MinRpsResult.Player2, MinRpsResult.Draw],
        result: MinRpsResult.Player2,
      };

      service.connect();

      const updatedCb = vi
        .mocked(MINRPS_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinRpsMatchEvent.Updated)![1];
      updatedCb(updatedPayload);

      expect(service.game().result).toBe(MinRpsResult.Player2);
      expect(service.game().resultHistory).toEqual([MinRpsResult.Player2, MinRpsResult.Draw]);
    });
  });

  describe('setGameId()', () => {
    it('should update the game id', () => {
      service.setGameId('new-game-id');
      expect(service.game().gameId).toBe('new-game-id');
    });
  });

  describe('playGame() with player2', () => {
    it('should emit Play command using player2 id when player is player2', () => {
      const updatedPayload: MinRpsMatchUpdatedPayload = {
        matchId: 'game-1',
        observers: [],
        player1HasSelectedMove: false,
        player1Id: 'player-1',
        player1Move: MinRpsMove.None,
        player1Name: 'Player 1',
        player2HasSelectedMove: false,
        player2Id: 'player-2',
        player2Move: MinRpsMove.None,
        player2Name: 'Player 2',
        resultHistory: [],
        result: MinRpsResult.None,
      };

      const connectedPayload: MinRpsMatchConnectedPayload = { playerId: 'player-2' } as MinRpsMatchConnectedPayload;

      service.connect();

      const connectedCb = vi
        .mocked(MINRPS_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinRpsMatchEvent.Connected)![1];
      connectedCb(connectedPayload);

      const updatedCb = vi
        .mocked(MINRPS_SOCKET_REPOSITORY_MOCK.on)
        .mock.calls.find((c) => c[0] === MinRpsMatchEvent.Updated)![1];
      updatedCb(updatedPayload);

      MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand.mockClear();
      service.playGame(MinRpsMove.Rock);

      const emitArgs = vi.mocked(MINRPS_SOCKET_REPOSITORY_MOCK.sendCommand).mock.lastCall!;
      expect(emitArgs[0]).toBe(MinRpsMatchCommand.Play);
      const payload = emitArgs[1] as MinRpsMatchPlayPayload;
      expect(payload.playerId).toBe('player-2');
    });
  });
});
