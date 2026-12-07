import { signal } from '@angular/core';
import { MinRpsMultiplayerViewModel } from '../models/viewmodels/minrps-multiplayer.viewmodel';

const createInitialViewModel = (): MinRpsMultiplayerViewModel => {
  const vm = new MinRpsMultiplayerViewModel();
  vm.gameId = 'test-id';
  return vm;
};

const gameSignal = signal(createInitialViewModel());

export const MINRPS_MULTIPLAYER_SERVICE_MOCK = {
  connect: vi.fn().mockName('connect'),
  disconnect: vi.fn().mockName('disconnect'),
  joinGame: vi.fn().mockName('joinGame'),
  leaveGame: vi.fn().mockName('leaveGame'),
  seatGame: vi.fn().mockName('seatGame'),
  selectMove: vi.fn().mockName('selectMove'),
  setGameId: vi.fn().mockName('setGameId'),
  playGame: vi.fn().mockName('playGame'),
  game: gameSignal,
};
