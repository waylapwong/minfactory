import { signal } from '@angular/core';
import { MinRpsMove } from '../../../core/generated';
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
const mutationPendingSignal = signal(false);
const syncRequiredSignal = signal(false);
const syncPendingSignal = signal(false);
const commandErrorSignal = signal<string | null>(null);
const selectedMoveSignal = signal(MinRpsMove.None);
const participantChangeSignal = signal<{ type: 'player-joined' | 'player-left' } | null>(null);

export const MINRPS_MULTIPLAYER_SERVICE_MOCK = {
  joinGame: vi.fn().mockName('joinGame'),
  disconnect: vi.fn().mockName('disconnect'),
  seatGame: vi.fn().mockName('seatGame'),
  releaseSeat: vi.fn().mockName('releaseSeat'),
  selectMove: vi.fn((move: MinRpsMove) => selectedMoveSignal.set(move)).mockName('selectMove'),
  setGameId: vi.fn().mockName('setGameId'),
  playGame: vi.fn().mockName('playGame'),
  syncGame: vi.fn().mockName('syncGame'),
  game: gameSignal,
  connectionState: connectionStateSignal,
  connectionError: connectionErrorSignal,
  mutationPending: mutationPendingSignal,
  syncRequired: syncRequiredSignal,
  syncPending: syncPendingSignal,
  commandError: commandErrorSignal,
  participantChange: participantChangeSignal,
  selectedMove: selectedMoveSignal.asReadonly(),
};
