import { signal } from '@angular/core';
import { MinRpsMultiplayerConnectionState } from '../models/enums/minrps-multiplayer-connection-state.enum';
import { MinRpsMultiplayerViewModel } from '../models/viewmodels/minrps-multiplayer.viewmodel';

const createInitialViewModel = (): MinRpsMultiplayerViewModel => {
  const vm = new MinRpsMultiplayerViewModel();
  vm.gameId = 'test-id';
  return vm;
};

const gameSignal = signal(createInitialViewModel());
const connectionStateSignal = signal(MinRpsMultiplayerConnectionState.Joined);
const connectionErrorSignal = signal<string | null>(null);

export const MINRPS_MULTIPLAYER_SERVICE_MOCK = {
  joinGame: vi.fn().mockName('joinGame'),
  disconnect: vi.fn().mockName('disconnect'),
  seatGame: vi.fn().mockName('seatGame'),
  selectMove: vi.fn().mockName('selectMove'),
  setGameId: vi.fn().mockName('setGameId'),
  playGame: vi.fn().mockName('playGame'),
  game: gameSignal,
  connectionState: connectionStateSignal,
  connectionError: connectionErrorSignal,
};
