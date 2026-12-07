import { signal } from '@angular/core';
import { MinRpsOverviewViewModel } from '../models/viewmodels/minrps-overview.viewmodel';

const gamesSignal = signal<MinRpsOverviewViewModel[]>([]);

export const MINRPS_GAME_SERVICE_MOCK = {
  setupNewGame: vi.fn().mockName('setupNewGame'),
  startGame: vi.fn().mockName('startGame').mockResolvedValue(undefined),
  gameExistByID: vi.fn().mockName('gameExistByID').mockResolvedValue(true),
  createGame: vi.fn().mockName('createGame').mockResolvedValue(undefined),
  deleteGame: vi.fn().mockName('deleteGame').mockResolvedValue(undefined),
  refreshGames: vi.fn().mockName('refreshGames'),
  games: gamesSignal.asReadonly(),
};
