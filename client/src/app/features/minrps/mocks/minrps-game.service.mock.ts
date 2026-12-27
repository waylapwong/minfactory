import { signal } from '@angular/core';
import { MinRpsOverviewFilter } from '../models/enums/minrps-overview-filter.enum';
import { MinRpsOverviewViewModel } from '../models/viewmodels/minrps-overview.viewmodel';

const gamesSignal = signal<MinRpsOverviewViewModel[]>([]);
const searchTermSignal = signal('');
const filterSignal = signal(MinRpsOverviewFilter.All);
const isLoadingSignal = signal(false);
const hasLoadErrorSignal = signal(false);
const isRestOperationInProgressSignal = signal(false);
const isWriteLockedSignal = signal(false);
const mutationErrorSignal = signal<string | null>(null);
const canMutateSignal = signal(true);

export const MINRPS_GAME_SERVICE_MOCK = {
  setupNewGame: vi.fn().mockName('setupNewGame'),
  startGame: vi.fn().mockName('startGame').mockResolvedValue(undefined),
  gameExistByID: vi.fn().mockName('gameExistByID').mockResolvedValue(true),
  createGame: vi.fn().mockName('createGame').mockResolvedValue({ kind: 'created', gameId: 'test-id' }),
  deleteGame: vi.fn().mockName('deleteGame').mockResolvedValue(undefined),
  refreshGames: vi.fn().mockName('refreshGames').mockResolvedValue(undefined),
  games: gamesSignal.asReadonly(),
  filteredGames: gamesSignal.asReadonly(),
  searchTerm: searchTermSignal.asReadonly(),
  filter: filterSignal.asReadonly(),
  isLoading: isLoadingSignal.asReadonly(),
  hasLoadError: hasLoadErrorSignal.asReadonly(),
  isRestOperationInProgress: isRestOperationInProgressSignal.asReadonly(),
  isWriteLocked: isWriteLockedSignal.asReadonly(),
  mutationError: mutationErrorSignal.asReadonly(),
  canMutate: canMutateSignal.asReadonly(),
  setSearchTerm: vi.fn((value: string) => searchTermSignal.set(value)),
  setFilter: vi.fn((value: MinRpsOverviewFilter) => filterSignal.set(value)),
  setGames: (games: MinRpsOverviewViewModel[]) => gamesSignal.set(games),
  setIsRestOperationInProgress: (value: boolean) => isRestOperationInProgressSignal.set(value),
  setMutationError: (value: string | null) => mutationErrorSignal.set(value),
  invalidatePendingOverviewRequests: vi.fn(() => isLoadingSignal.set(false)),
  reset: vi.fn(() => {
    gamesSignal.set([]);
    searchTermSignal.set('');
    filterSignal.set(MinRpsOverviewFilter.All);
    isLoadingSignal.set(false);
    hasLoadErrorSignal.set(false);
    isRestOperationInProgressSignal.set(false);
    isWriteLockedSignal.set(false);
    mutationErrorSignal.set(null);
    canMutateSignal.set(true);
  }),
};
