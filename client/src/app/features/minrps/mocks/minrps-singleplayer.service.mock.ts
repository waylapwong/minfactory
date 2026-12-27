import { signal } from '@angular/core';
import { MinRpsMove } from '../../../core/generated';
import { MinRpsSingleplayerViewModel } from '../models/viewmodels/minrps-singleplayer.viewmodel';

const gameSignal = signal(new MinRpsSingleplayerViewModel());
const selectedMoveSignal = signal(MinRpsMove.None);
const isUnavailableSignal = signal(false);
const isAvailabilityCheckPendingSignal = signal(false);
const availabilityErrorSignal = signal<string | null>(null);
const isCompatibilityErrorSignal = signal(false);

export const MINRPS_SINGLEPLAYER_SERVICE_MOCK = {
  playGame: vi.fn().mockName('playGame'),
  checkAvailability: vi.fn().mockName('checkAvailability'),
  selectMove: vi.fn((move: MinRpsMove) => selectedMoveSignal.set(move)).mockName('selectMove'),
  setupNewGame: vi.fn().mockName('setupNewGame'),
  game: gameSignal.asReadonly(),
  selectedMove: selectedMoveSignal.asReadonly(),
  isUnavailable: isUnavailableSignal.asReadonly(),
  isAvailabilityCheckPending: isAvailabilityCheckPendingSignal.asReadonly(),
  availabilityError: availabilityErrorSignal.asReadonly(),
  isCompatibilityError: isCompatibilityErrorSignal.asReadonly(),
};
