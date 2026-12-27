import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { MinRpsErrorDto, MinRpsGameDto } from '../../../core/generated';
import { LoggerService } from '../../../core/logging/services/logger.service';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper';
import { MinRpsDtoMapper } from '../mapper/minrps-dto.mapper';
import { MinRpsGame } from '../models/domains/minrps-game';
import { MinRpsOverviewFilter } from '../models/enums/minrps-overview-filter.enum';
import { MinRpsOverviewViewModel } from '../models/viewmodels/minrps-overview.viewmodel';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository';
import { nameIncludes } from '../../../shared/utils/name-utils';

export type MinRpsCreateGameResult =
  | { kind: 'created'; gameId: string }
  | { kind: 'name-conflict' }
  | { kind: 'stale' };

@Injectable({
  providedIn: 'root',
})
export class MinRpsGameService {
  private readonly cachedGames: WritableSignal<MinRpsGame[]> = signal([]);
  private readonly searchTermState: WritableSignal<string> = signal('');
  private readonly filterState: WritableSignal<MinRpsOverviewFilter> = signal(MinRpsOverviewFilter.All);
  private readonly isLoadingState: WritableSignal<boolean> = signal(true);
  private readonly hasLoadErrorState: WritableSignal<boolean> = signal(false);
  private readonly isRestOperationInProgressState: WritableSignal<boolean> = signal(false);
  private readonly isWriteLockedState: WritableSignal<boolean> = signal(false);
  private readonly mutationErrorState: WritableSignal<string | null> = signal(null);
  private readonly logger: LoggerService = new LoggerService(MinRpsGameService.name);

  private activeRestOperation: Promise<void> | null = null;
  private contextVersion: number = 0;
  private overviewRequestVersion: number = 0;

  public readonly games: Signal<MinRpsOverviewViewModel[]> = computed(() =>
    this.cachedGames()
      .slice()
      .sort((a: MinRpsGame, b: MinRpsGame) => {
        const playerCountOrder: Record<number, number> = { 0: 1, 1: 0, 2: 2 };
        const playerCountDifference: number = playerCountOrder[a.playerCount] - playerCountOrder[b.playerCount];
        return playerCountDifference || b.createdAt.getTime() - a.createdAt.getTime();
      })
      .map(MinRpsDomainMapper.domainToOverviewViewModel),
  );
  public readonly filteredGames: Signal<MinRpsOverviewViewModel[]> = computed(() => {
    const searchTerm: string = this.searchTermState().trim();
    const filter: MinRpsOverviewFilter = this.filterState();

    return this.games().filter((game: MinRpsOverviewViewModel) => {
      const matchesSearch: boolean = nameIncludes(game.name, searchTerm);
      const matchesFilter: boolean =
        filter === MinRpsOverviewFilter.All ||
        (filter === MinRpsOverviewFilter.AvailableSeats && game.playerCount < 2) ||
        (filter === MinRpsOverviewFilter.Full && game.playerCount === 2) ||
        (filter === MinRpsOverviewFilter.Empty && game.playerCount === 0 && game.observerCount === 0);

      return matchesSearch && matchesFilter;
    });
  });
  public readonly searchTerm: Signal<string> = this.searchTermState.asReadonly();
  public readonly filter: Signal<MinRpsOverviewFilter> = this.filterState.asReadonly();
  public readonly isLoading: Signal<boolean> = this.isLoadingState.asReadonly();
  public readonly hasLoadError: Signal<boolean> = this.hasLoadErrorState.asReadonly();
  public readonly isRestOperationInProgress: Signal<boolean> = this.isRestOperationInProgressState.asReadonly();
  public readonly isWriteLocked: Signal<boolean> = this.isWriteLockedState.asReadonly();
  public readonly mutationError: Signal<string | null> = this.mutationErrorState.asReadonly();
  public readonly canMutate: Signal<boolean> = computed(
    () => !this.isLoading() && !this.hasLoadError() && !this.isRestOperationInProgress() && !this.isWriteLocked(),
  );

  constructor(private readonly gameRepository: MinRpsGameRepository) {}

  public setSearchTerm(value: string): void {
    this.searchTermState.set(value);
  }

  public setFilter(value: MinRpsOverviewFilter): void {
    this.filterState.set(value);
  }

  public async createGame(name: string): Promise<MinRpsCreateGameResult> {
    this.assertCanMutate();
    const requestContextVersion: number = this.contextVersion;

    try {
      const { contextVersion, result }: { contextVersion: number; result: MinRpsGameDto } = await this.runRestOperation(
        () => this.gameRepository.create(name),
      );
      if (contextVersion !== this.contextVersion) {
        return { kind: 'stale' };
      }
      this.cachedGames.update((games: MinRpsGame[]) => [...games, MinRpsDtoMapper.gameDtoToDomain(result)]);
      return { kind: 'created', gameId: result.id };
    } catch (error: unknown) {
      if (requestContextVersion !== this.contextVersion) {
        return { kind: 'stale' };
      }
      if (this.isMinRpsNameConflict(error)) {
        return { kind: 'name-conflict' };
      }
      this.lockWritesAfterFailure(
        requestContextVersion,
        'Die Erstellung konnte nicht bestätigt werden. Aktualisiere die Übersicht manuell, bevor du erneut erstellst oder löschst.',
      );
      throw error;
    }
  }

  public async deleteGame(id: string): Promise<boolean> {
    this.assertCanMutate();
    const requestContextVersion: number = this.contextVersion;

    try {
      await this.runRestOperation(() => this.gameRepository.delete(id));
      if (requestContextVersion === this.contextVersion) {
        this.cachedGames.update((games: MinRpsGame[]) => games.filter((game: MinRpsGame) => game.id !== id));
      }
      return true;
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.NotFound) {
        this.lockWritesAfterFailure(
          requestContextVersion,
          'Das Spiel wurde bereits gelöscht. Aktualisiere die Übersicht, bevor du erneut erstellst oder löschst.',
        );
        return false;
      }
      if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.Conflict) {
        this.lockWritesAfterFailure(
          requestContextVersion,
          'Das Spiel ist nicht mehr leer und kann nicht gelöscht werden. Aktualisiere die Übersicht, bevor du erneut erstellst oder löschst.',
        );
        return false;
      }
      this.lockWritesAfterFailure(
        requestContextVersion,
        'Der Löschvorgang konnte nicht bestätigt werden. Aktualisiere die Übersicht manuell, bevor du erneut erstellst oder löschst.',
      );
      throw error;
    }
  }

  public async gameExistByID(id: string): Promise<boolean> {
    try {
      const dto: MinRpsGameDto = await this.gameRepository.get(id);
      return !!dto;
    } catch (error: unknown) {
      if (this.handleHttpError(error, id)) {
        return false;
      }
      throw error;
    }
  }

  public async refreshGames(): Promise<void> {
    const requestContextVersion: number = this.contextVersion;
    const requestVersion: number = this.overviewRequestVersion;
    this.isLoadingState.set(true);
    this.hasLoadErrorState.set(false);

    try {
      const { contextVersion, result }: { contextVersion: number; result: MinRpsGameDto[] } =
        await this.runRestOperation(
          () => this.gameRepository.getAll(),
          true,
          () => requestVersion === this.overviewRequestVersion,
        );
      if (contextVersion !== this.contextVersion || requestVersion !== this.overviewRequestVersion) {
        return;
      }

      const domains: MinRpsGame[] = result.map(MinRpsDtoMapper.gameDtoToDomain);
      this.cachedGames.set(domains);
      this.isWriteLockedState.set(false);
      this.mutationErrorState.set(null);
    } catch {
      if (requestContextVersion === this.contextVersion && requestVersion === this.overviewRequestVersion) {
        this.hasLoadErrorState.set(true);
        this.logger.error('Failed to load the minRPS game overview.');
      }
    } finally {
      if (requestContextVersion === this.contextVersion && requestVersion === this.overviewRequestVersion) {
        this.isLoadingState.set(false);
      }
    }
  }

  public invalidatePendingOverviewRequests(): void {
    this.overviewRequestVersion++;
    this.isLoadingState.set(false);
  }

  public reset(): void {
    this.contextVersion++;
    this.overviewRequestVersion++;
    this.cachedGames.set([]);
    this.searchTermState.set('');
    this.filterState.set(MinRpsOverviewFilter.All);
    this.isLoadingState.set(false);
    this.hasLoadErrorState.set(false);
    this.isWriteLockedState.set(false);
    this.mutationErrorState.set(null);
  }

  private async runRestOperation<T>(
    operation: () => Promise<T>,
    waitForActiveOperation: boolean = false,
    isRequestCurrent: () => boolean = () => true,
  ): Promise<{ contextVersion: number; result: T }> {
    const requestContextVersion: number = this.contextVersion;

    while (this.activeRestOperation !== null) {
      if (!waitForActiveOperation) {
        throw new Error('A minRPS REST operation is already in progress.');
      }
      await this.activeRestOperation;
      if (requestContextVersion !== this.contextVersion || !isRequestCurrent()) {
        throw new Error('The minRPS overview request is no longer current.');
      }
    }

    if (requestContextVersion !== this.contextVersion || !isRequestCurrent()) {
      throw new Error('The minRPS overview request is no longer current.');
    }

    let completeOperation: () => void = () => undefined;
    const operationCompleted: Promise<void> = new Promise<void>((resolve) => {
      completeOperation = resolve;
    });
    this.activeRestOperation = operationCompleted;
    this.isRestOperationInProgressState.set(true);

    try {
      const result: T = await operation();
      return { contextVersion: requestContextVersion, result };
    } finally {
      if (this.activeRestOperation === operationCompleted) {
        this.activeRestOperation = null;
        this.isRestOperationInProgressState.set(false);
      }
      completeOperation();
    }
  }

  private assertCanMutate(): void {
    if (this.isWriteLocked()) {
      throw new Error('Mutations are locked until the game overview has been refreshed successfully.');
    }
    if (this.isLoading() || this.hasLoadError()) {
      throw new Error('Mutations are unavailable until the game overview has loaded successfully.');
    }
    if (this.isRestOperationInProgress()) {
      throw new Error('A minRPS REST operation is already in progress.');
    }
  }

  private lockWritesAfterFailure(contextVersion: number, message: string): void {
    if (contextVersion !== this.contextVersion) {
      return;
    }
    this.isWriteLockedState.set(true);
    this.mutationErrorState.set(message);
    this.logger.error(message);
  }

  private handleHttpError(error: unknown, id: string): boolean {
    if (!(error instanceof HttpErrorResponse)) {
      return false;
    }
    if (!this.isMinRpsErrorDto(error.error)) {
      return false;
    }
    if (error.error.statusCode !== HttpStatusCode.NotFound) {
      return false;
    }
    this.logger.error(`Game with ID ${id} does not exist.`);
    return true;
  }

  private isMinRpsErrorDto(error: unknown): error is MinRpsErrorDto {
    return (
      typeof error === 'object' &&
      error !== null &&
      'statusCode' in error &&
      typeof (error as MinRpsErrorDto).statusCode === 'number'
    );
  }

  private isMinRpsNameConflict(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse) || error.status !== HttpStatusCode.Conflict) {
      return false;
    }

    const body: unknown = error.error;
    return (
      typeof body === 'object' && body !== null && 'errorCode' in body && body.errorCode === 'MINRPS_NAME_CONFLICT'
    );
  }
}
