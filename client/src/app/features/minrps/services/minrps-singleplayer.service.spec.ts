import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { MinRpsMove, MinRpsPlayResultDto, MinRpsResult } from '../../../core/generated';
import { MINFACTORY_HEALTH_REPOSITORY_MOCK } from '../../minfactory/mocks/minfactory-health.repository.mock';
import { MinFactoryHealthRepository } from '../../minfactory/repositories/minfactory-health.repository';
import { MinRpsPlayRepository } from '../repositories/minrps-play.repository';
import { MINRPS_PLAY_REPOSITORY_MOCK } from '../mocks/minrps-play.repository.mock';
import { MinRpsSingleplayerService } from './minrps-singleplayer.service';

describe('MinRpsSingleplayerService', () => {
  let service: MinRpsSingleplayerService;
  const PUFFER_TIME = 3000;

  beforeEach(() => {
    MINRPS_PLAY_REPOSITORY_MOCK.play.mockClear();
    MINFACTORY_HEALTH_REPOSITORY_MOCK.check.mockReset().mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinRpsSingleplayerService,
        { provide: MinRpsPlayRepository, useValue: MINRPS_PLAY_REPOSITORY_MOCK },
        { provide: MinFactoryHealthRepository, useValue: MINFACTORY_HEALTH_REPOSITORY_MOCK },
      ],
    });
    service = TestBed.inject(MinRpsSingleplayerService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('game signal', () => {
    it('should return initial game state as viewmodel', () => {
      const game = service.game();

      expect(game).toBeDefined();
      expect(game.player1Move).toBe(MinRpsMove.None);
      expect(game.player2Move).toBe(MinRpsMove.None);
      expect(game.resultHistory).toEqual([]);
      expect(game.result).toBe(MinRpsResult.None);
    });
  });

  describe('setupNewGame()', () => {
    it('should reset game to initial state', () => {
      service.setupNewGame();

      const game = service.game();
      expect(game.player1Move).toBe(MinRpsMove.None);
      expect(game.player2Move).toBe(MinRpsMove.None);
      expect(game.resultHistory).toEqual([]);
      expect(game.result).toBe(MinRpsResult.None);
    });

    it('should create a new game instance', () => {
      const game1 = service.game();
      service.setupNewGame();
      const game2 = service.game();

      expect(game1).not.toBe(game2);
    });

    it('should reset result history when requested', async () => {
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue({
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Scissors,
        result: MinRpsResult.Player1,
      });

      await service.playGame(MinRpsMove.Rock);
      service.setupNewGame(true);

      expect(service.game().resultHistory).toEqual([]);
    });

    it('stores an unconfirmed move in the service and clears it on context reset', () => {
      service.selectMove(MinRpsMove.Rock);
      expect(service.selectedMove()).toBe(MinRpsMove.Rock);

      service.setupNewGame(true);

      expect(service.selectedMove()).toBe(MinRpsMove.None);
    });

    it('ignores a response from a previous encounter', async () => {
      let resolvePlay: (result: MinRpsPlayResultDto) => void = () => undefined;
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockReturnValueOnce(
        new Promise((resolve) => {
          resolvePlay = resolve;
        }),
      );
      const playPromise: Promise<void> = service.playGame(MinRpsMove.Rock);
      service.setupNewGame(true);
      resolvePlay({
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Scissors,
        result: MinRpsResult.Player1,
      });

      await playPromise;

      expect(service.game().result).toBe(MinRpsResult.None);
      expect(service.game().resultHistory).toEqual([]);
    });
  });

  describe('playGame()', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should set player1Move from player1SelectedMove', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Scissors,
        result: MinRpsResult.Player1,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Rock);

      const game = service.game();
      expect(game.player1Move).toBe(MinRpsMove.Rock);
    });

    it('should call repository with correct DTO', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Paper,
        player2Move: MinRpsMove.Rock,
        result: MinRpsResult.Player1,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Paper);

      expect(MINRPS_PLAY_REPOSITORY_MOCK.play).toHaveBeenCalledWith({
        player1Move: MinRpsMove.Paper,
      });
    });

    it('should update game with result from repository', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Scissors,
        player2Move: MinRpsMove.Paper,
        result: MinRpsResult.Player1,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Scissors);

      const game = service.game();
      expect(game.player1Move).toBe(MinRpsMove.Scissors);
      expect(game.player2Move).toBe(MinRpsMove.Paper);
      expect(game.resultHistory).toEqual([MinRpsResult.Player1]);
      expect(game.result).toBe(MinRpsResult.Player1);
    });

    it('should handle Player2 win result', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Paper,
        result: MinRpsResult.Player2,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Rock);

      const game = service.game();
      expect(game.resultHistory).toEqual([MinRpsResult.Player2]);
      expect(game.result).toBe(MinRpsResult.Player2);
    });

    it('should handle Draw result', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Rock,
        result: MinRpsResult.Draw,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Rock);

      const game = service.game();
      expect(game.resultHistory).toEqual([MinRpsResult.Draw]);
      expect(game.result).toBe(MinRpsResult.Draw);
    });

    it('should reset game after PUFFER_TIME', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Scissors,
        result: MinRpsResult.Player1,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Rock);

      expect(service.game().result).toBe(MinRpsResult.Player1);

      vi.advanceTimersByTime(PUFFER_TIME);

      const game = service.game();
      expect(game.player1Move).toBe(MinRpsMove.None);
      expect(game.player2Move).toBe(MinRpsMove.None);
      expect(game.resultHistory).toEqual([MinRpsResult.Player1]);
      expect(game.result).toBe(MinRpsResult.None);
    });

    it('should not reset game before PUFFER_TIME elapses', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Scissors,
        result: MinRpsResult.Player1,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Rock);

      vi.advanceTimersByTime(PUFFER_TIME - 100);

      const game = service.game();
      expect(game.result).toBe(MinRpsResult.Player1);
      expect(game.player1Move).toBe(MinRpsMove.Rock);
    });

    it('should keep only the last 10 results', async () => {
      const mockResults: MinRpsPlayResultDto[] = [
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Scissors, result: MinRpsResult.Player1 },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Rock, result: MinRpsResult.Draw },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Paper, result: MinRpsResult.Player2 },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Scissors, result: MinRpsResult.Player1 },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Rock, result: MinRpsResult.Draw },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Paper, result: MinRpsResult.Player2 },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Scissors, result: MinRpsResult.Player1 },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Rock, result: MinRpsResult.Draw },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Paper, result: MinRpsResult.Player2 },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Scissors, result: MinRpsResult.Player1 },
        { player1Move: MinRpsMove.Rock, player2Move: MinRpsMove.Rock, result: MinRpsResult.Draw },
      ];
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockImplementation(async () => mockResults.shift() as MinRpsPlayResultDto);

      for (let i = 0; i < 11; i++) {
        await service.playGame(MinRpsMove.Rock);
        vi.advanceTimersByTime(PUFFER_TIME);
      }

      expect(service.game().resultHistory).toEqual([
        MinRpsResult.Draw,
        MinRpsResult.Player2,
        MinRpsResult.Player1,
        MinRpsResult.Draw,
        MinRpsResult.Player2,
        MinRpsResult.Player1,
        MinRpsResult.Draw,
        MinRpsResult.Player2,
        MinRpsResult.Player1,
        MinRpsResult.Draw,
      ]);
    });

    it('should handle all moves: Rock vs Paper', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Paper,
        result: MinRpsResult.Player2,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Rock);

      const game = service.game();
      expect(game.player1Move).toBe(MinRpsMove.Rock);
      expect(game.player2Move).toBe(MinRpsMove.Paper);
      expect(game.result).toBe(MinRpsResult.Player2);
    });

    it('should handle all moves: Paper vs Scissors', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Paper,
        player2Move: MinRpsMove.Scissors,
        result: MinRpsResult.Player2,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Paper);

      const game = service.game();
      expect(game.player1Move).toBe(MinRpsMove.Paper);
      expect(game.player2Move).toBe(MinRpsMove.Scissors);
      expect(game.result).toBe(MinRpsResult.Player2);
    });

    it('should handle all moves: Scissors vs Rock', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Scissors,
        player2Move: MinRpsMove.Rock,
        result: MinRpsResult.Player2,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Scissors);

      const game = service.game();
      expect(game.player1Move).toBe(MinRpsMove.Scissors);
      expect(game.player2Move).toBe(MinRpsMove.Rock);
      expect(game.result).toBe(MinRpsResult.Player2);
    });

    it('should not add to history when result is None', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.None,
        player2Move: MinRpsMove.None,
        result: MinRpsResult.None,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Rock);

      expect(service.game().resultHistory).toEqual([]);
      expect(service.isCompatibilityError()).toBe(true);
    });

    it('keeps a rejected move and blocks another play until a successful manual health check', async () => {
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockRejectedValueOnce(new HttpErrorResponse({ status: 400 }));

      await service.playGame(MinRpsMove.Rock);

      expect(service.isUnavailable()).toBe(true);
      expect(service.selectedMove()).toBe(MinRpsMove.Rock);
      expect(service.game().player1Move).toBe(MinRpsMove.None);

      await service.playGame(MinRpsMove.Rock);
      expect(MINRPS_PLAY_REPOSITORY_MOCK.play).toHaveBeenCalledOnce();

      await service.checkAvailability();
      expect(MINFACTORY_HEALTH_REPOSITORY_MOCK.check).toHaveBeenCalledOnce();
      expect(service.isUnavailable()).toBe(false);
      expect(service.selectedMove()).toBe(MinRpsMove.Rock);
    });

    it('discards an unknown round but preserves known history until manual health succeeds', async () => {
      MINRPS_PLAY_REPOSITORY_MOCK.play
        .mockResolvedValueOnce({
          player1Move: MinRpsMove.Rock,
          player2Move: MinRpsMove.Scissors,
          result: MinRpsResult.Player1,
        })
        .mockRejectedValueOnce(new HttpErrorResponse({ status: 0 }));

      await service.playGame(MinRpsMove.Rock);
      await vi.advanceTimersByTimeAsync(PUFFER_TIME);
      service.selectMove(MinRpsMove.Paper);
      await service.playGame(MinRpsMove.Paper);

      expect(service.isUnavailable()).toBe(true);
      expect(service.selectedMove()).toBe(MinRpsMove.None);
      expect(service.game().player1Move).toBe(MinRpsMove.None);
      expect(service.game().resultHistory).toEqual([MinRpsResult.Player1]);

      await service.checkAvailability();

      expect(service.isUnavailable()).toBe(false);
      expect(service.game().resultHistory).toEqual([MinRpsResult.Player1]);
      expect(service.selectedMove()).toBe(MinRpsMove.None);
    });

    it('does not unlock an incompatible play endpoint after a health check', async () => {
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockRejectedValueOnce(new HttpErrorResponse({ status: 404 }));

      await service.playGame(MinRpsMove.Rock);
      await service.checkAvailability();

      expect(service.isCompatibilityError()).toBe(true);
      expect(service.isUnavailable()).toBe(true);
      expect(MINFACTORY_HEALTH_REPOSITORY_MOCK.check).not.toHaveBeenCalled();
    });

    it('keeps actions blocked when the manual health check fails', async () => {
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockRejectedValueOnce(new HttpErrorResponse({ status: 0 }));
      MINFACTORY_HEALTH_REPOSITORY_MOCK.check.mockRejectedValueOnce(new Error('offline'));

      await service.playGame(MinRpsMove.Rock);
      await service.checkAvailability();

      expect(service.isUnavailable()).toBe(true);
      expect(service.isAvailabilityCheckPending()).toBe(false);
      expect(MINRPS_PLAY_REPOSITORY_MOCK.play).toHaveBeenCalledOnce();
    });
  });

  describe('setupNewGame() without reset', () => {
    it('should keep result history when called without true', async () => {
      const mockResult: MinRpsPlayResultDto = {
        player1Move: MinRpsMove.Rock,
        player2Move: MinRpsMove.Scissors,
        result: MinRpsResult.Player1,
      };
      MINRPS_PLAY_REPOSITORY_MOCK.play.mockResolvedValue(mockResult);

      await service.playGame(MinRpsMove.Rock);

      service.setupNewGame();

      expect(service.game().resultHistory).toEqual([MinRpsResult.Player1]);
    });
  });
});
