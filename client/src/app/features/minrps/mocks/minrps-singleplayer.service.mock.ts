import { signal } from '@angular/core';
import { MinRpsMove } from '../../../core/generated';
import { MinRpsSingleplayerViewModel } from '../models/viewmodels/minrps-singleplayer.viewmodel';

const gameSignal = signal(new MinRpsSingleplayerViewModel());
const selectedMoveSignal = signal(MinRpsMove.None);

export const MINRPS_SINGLEPLAYER_SERVICE_MOCK = {
  playGame: vi.fn().mockName('playGame'),
  selectMove: vi.fn((move: MinRpsMove) => selectedMoveSignal.set(move)).mockName('selectMove'),
  setupNewGame: vi.fn().mockName('setupNewGame'),
  game: gameSignal.asReadonly(),
  selectedMove: selectedMoveSignal.asReadonly(),
};
