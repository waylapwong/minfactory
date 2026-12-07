import { signal } from '@angular/core';
import { MinRpsSingleplayerViewModel } from '../models/viewmodels/minrps-singleplayer.viewmodel';

const gameSignal = signal(new MinRpsSingleplayerViewModel());

export const MINRPS_SINGLEPLAYER_SERVICE_MOCK = {
  playGame: vi.fn().mockName('playGame'),
  selectMove: vi.fn().mockName('selectMove'),
  setupNewGame: vi.fn().mockName('setupNewGame'),
  game: gameSignal.asReadonly(),
};
