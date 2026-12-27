import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinRpsGameDto } from '../../../core/generated';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository';
import { MINRPS_GAME_REPOSITORY_MOCK } from '../mocks/minrps-game.repository.mock';
import { MinRpsOverviewFilter } from '../models/enums/minrps-overview-filter.enum';
import { MinRpsCreateGameResult, MinRpsGameService } from './minrps-game.service';

describe('MinRpsGameService', () => {
  let service: MinRpsGameService;

  const createNotFoundError = (): HttpErrorResponse =>
    new HttpErrorResponse({
      status: HttpStatusCode.NotFound,
      error: {
        statusCode: HttpStatusCode.NotFound,
      },
    });

  const createInternalServerError = (): HttpErrorResponse =>
    new HttpErrorResponse({
      status: HttpStatusCode.InternalServerError,
      error: {
        statusCode: HttpStatusCode.InternalServerError,
      },
    });

  beforeEach(async () => {
    MINRPS_GAME_REPOSITORY_MOCK.create.mockReset();
    MINRPS_GAME_REPOSITORY_MOCK.delete.mockReset();
    MINRPS_GAME_REPOSITORY_MOCK.get.mockReset();
    MINRPS_GAME_REPOSITORY_MOCK.getAll.mockReset().mockResolvedValue([]);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinRpsGameService,
        { provide: MinRpsGameRepository, useValue: MINRPS_GAME_REPOSITORY_MOCK },
      ],
    });
    service = TestBed.inject(MinRpsGameService);
    expect(service.isLoading()).toBe(true);
    expect(service.canMutate()).toBe(false);
    await service.refreshGames();
    MINRPS_GAME_REPOSITORY_MOCK.getAll.mockClear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('createGame()', () => {
    it('should create a game and update cached games', async () => {
      const mockDto: MinRpsGameDto = {
        id: 'test-id',
        name: 'Test Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      MINRPS_GAME_REPOSITORY_MOCK.create.mockResolvedValue(mockDto);

      await expect(service.createGame('Test Game')).resolves.toEqual({ kind: 'created', gameId: 'test-id' });

      expect(MINRPS_GAME_REPOSITORY_MOCK.create).toHaveBeenCalledWith('Test Game');
      expect(service.games().length).toBe(1);
    });

    it('should return a name conflict without changing cached games', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.create.mockRejectedValue(
        new HttpErrorResponse({
          status: HttpStatusCode.Conflict,
          error: { errorCode: 'MINRPS_NAME_CONFLICT' },
        }),
      );

      await expect(service.createGame('Test Game')).resolves.toEqual({ kind: 'name-conflict' });
      expect(service.games()).toEqual([]);
    });

    it('should rethrow conflicts with another error code', async () => {
      const error = new HttpErrorResponse({
        status: HttpStatusCode.Conflict,
        error: { errorCode: 'OTHER_CONFLICT' },
      });
      MINRPS_GAME_REPOSITORY_MOCK.create.mockRejectedValue(error);

      await expect(service.createGame('Test Game')).rejects.toBe(error);
    });

    it('should ignore a successful response after the service is reset', async () => {
      let resolveCreate!: (game: MinRpsGameDto) => void;
      MINRPS_GAME_REPOSITORY_MOCK.create.mockImplementation(
        () =>
          new Promise<MinRpsGameDto>((resolve) => {
            resolveCreate = resolve;
          }),
      );

      const createPromise: Promise<MinRpsCreateGameResult> = service.createGame('Test Game');
      service.reset();
      resolveCreate({
        id: 'test-id',
        name: 'Test Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      });

      await expect(createPromise).resolves.toEqual({ kind: 'stale' });
      expect(service.games()).toEqual([]);
      expect(service.isWriteLocked()).toBe(false);
    });

    it('should ignore a failed response after the service is reset', async () => {
      let rejectCreate!: (error: Error) => void;
      MINRPS_GAME_REPOSITORY_MOCK.create.mockImplementation(
        () =>
          new Promise<MinRpsGameDto>((_resolve, reject) => {
            rejectCreate = reject;
          }),
      );

      const createPromise: Promise<MinRpsCreateGameResult> = service.createGame('Test Game');
      service.reset();
      rejectCreate(new Error('Request failed'));

      await expect(createPromise).resolves.toEqual({ kind: 'stale' });
      expect(service.games()).toEqual([]);
      expect(service.isWriteLocked()).toBe(false);
    });

    it('should sort games by creation date descending when adding multiple games', async () => {
      const mockDto1: MinRpsGameDto = {
        id: 'test-id-1',
        name: 'Test Game 1',
        createdAt: new Date('2024-01-01').toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      const mockDto2: MinRpsGameDto = {
        id: 'test-id-2',
        name: 'Test Game 2',
        createdAt: new Date('2024-01-02').toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      MINRPS_GAME_REPOSITORY_MOCK.create
        .mockReturnValueOnce(Promise.resolve(mockDto1))
        .mockReturnValueOnce(Promise.resolve(mockDto2));

      await service.createGame('Test Game 1');
      await service.createGame('Test Game 2');

      const games = service.games();
      expect(games.length).toBe(2);
      expect(games[0].id).toBe('test-id-2');
      expect(games[1].id).toBe('test-id-1');
    });
  });

  describe('deleteGame()', () => {
    it('should delete a game and update cached games', async () => {
      const mockDto: MinRpsGameDto = {
        id: 'test-id',
        name: 'Test Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      MINRPS_GAME_REPOSITORY_MOCK.create.mockResolvedValue(mockDto);
      MINRPS_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);

      await service.createGame('Test Game');
      await expect(service.deleteGame('test-id')).resolves.toBe(true);

      expect(MINRPS_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('test-id');
      expect(service.games().length).toBe(0);
    });

    it('should maintain sort order after deleting a game', async () => {
      const mockDto1: MinRpsGameDto = {
        id: 'test-id-1',
        name: 'Test Game 1',
        createdAt: new Date('2024-01-01').toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      const mockDto2: MinRpsGameDto = {
        id: 'test-id-2',
        name: 'Test Game 2',
        createdAt: new Date('2024-01-02').toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      const mockDto3: MinRpsGameDto = {
        id: 'test-id-3',
        name: 'Test Game 3',
        createdAt: new Date('2024-01-03').toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      MINRPS_GAME_REPOSITORY_MOCK.create
        .mockReturnValueOnce(Promise.resolve(mockDto1))
        .mockReturnValueOnce(Promise.resolve(mockDto2))
        .mockReturnValueOnce(Promise.resolve(mockDto3));
      MINRPS_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);

      await service.createGame('Test Game 1');
      await service.createGame('Test Game 2');
      await service.createGame('Test Game 3');
      await expect(service.deleteGame('test-id-2')).resolves.toBe(true);

      const games = service.games();
      expect(games.length).toBe(2);
      expect(games[0].id).toBe('test-id-3');
      expect(games[1].id).toBe('test-id-1');
    });

    it('should handle not found errors in the catch branch', async () => {
      const mockDto: MinRpsGameDto = {
        id: 'test-id',
        name: 'Test Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      MINRPS_GAME_REPOSITORY_MOCK.create.mockResolvedValue(mockDto);
      MINRPS_GAME_REPOSITORY_MOCK.delete.mockRejectedValue(createNotFoundError());

      await service.createGame('Test Game');
      await expect(service.deleteGame('test-id')).resolves.toBe(false);

      expect(MINRPS_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('test-id');
      expect(service.games().length).toBe(1);
      expect(service.isWriteLocked()).toBe(true);
    });

    it('should rethrow non-not-found errors', async () => {
      const mockDto: MinRpsGameDto = {
        id: 'test-id',
        name: 'Test Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      MINRPS_GAME_REPOSITORY_MOCK.create.mockResolvedValue(mockDto);
      MINRPS_GAME_REPOSITORY_MOCK.delete.mockRejectedValue(createInternalServerError());

      await service.createGame('Test Game');

      await expect(service.deleteGame('test-id')).rejects.toThrow();
      expect(service.games().length).toBe(1);
    });
  });

  describe('gameExistByID()', () => {
    it('should return true if game exists', async () => {
      const mockDto: MinRpsGameDto = {
        id: 'test-id',
        name: 'Test Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      };
      MINRPS_GAME_REPOSITORY_MOCK.get.mockResolvedValue(mockDto);

      const exists = await service.gameExistByID('test-id');

      expect(exists).toBe(true);
    });

    it('should return false if game does not exist', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.get.mockRejectedValue(createNotFoundError());

      const exists = await service.gameExistByID('test-id');

      expect(exists).toBe(false);
    });

    it('should rethrow non-not-found errors', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.get.mockRejectedValue(createInternalServerError());

      await expect(service.gameExistByID('test-id')).rejects.toThrow();
    });
  });

  describe('refreshGames()', () => {
    it('should refresh games from repository', async () => {
      const mockDtos: MinRpsGameDto[] = [
        {
          id: 'test-id-1',
          name: 'Test Game 1',
          createdAt: new Date().toISOString(),
          observerCount: 0,
          playerCount: 0,
        },
        {
          id: 'test-id-2',
          name: 'Test Game 2',
          createdAt: new Date().toISOString(),
          observerCount: 0,
          playerCount: 0,
        },
      ];
      MINRPS_GAME_REPOSITORY_MOCK.getAll.mockResolvedValue(mockDtos);

      await service.refreshGames();

      expect(MINRPS_GAME_REPOSITORY_MOCK.getAll).toHaveBeenCalled();
      expect(service.games().length).toBe(2);
    });

    it('should keep cached games unchanged and expose a page error when refresh fails', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.create.mockResolvedValue({
        id: 'existing-id',
        name: 'Existing Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      });
      await service.createGame('Existing Game');
      MINRPS_GAME_REPOSITORY_MOCK.getAll.mockRejectedValue(createInternalServerError());

      await service.refreshGames();

      expect(service.hasLoadError()).toBe(true);
      expect(service.games()).toHaveLength(1);
      expect(service.isLoading()).toBe(false);
    });

    it('should clear the write lock only after a successful refresh', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.create.mockRejectedValue(createInternalServerError());
      await expect(service.createGame('Unknown Outcome')).rejects.toThrow();
      expect(service.isWriteLocked()).toBe(true);

      MINRPS_GAME_REPOSITORY_MOCK.getAll.mockResolvedValue([
        {
          id: 'refreshed-id',
          name: 'Refreshed Game',
          createdAt: new Date().toISOString(),
          observerCount: 0,
          playerCount: 0,
        },
      ]);
      await service.refreshGames();

      expect(service.games().map((game) => game.id)).toEqual(['refreshed-id']);
      expect(service.isWriteLocked()).toBe(false);
      expect(service.mutationError()).toBeNull();
    });

    it('should ignore a response after the overview is left without resetting search state', async () => {
      let resolveGames!: (games: MinRpsGameDto[]) => void;
      MINRPS_GAME_REPOSITORY_MOCK.getAll.mockImplementation(
        () =>
          new Promise<MinRpsGameDto[]>((resolve) => {
            resolveGames = resolve;
          }),
      );

      const refreshPromise: Promise<void> = service.refreshGames();
      service.setSearchTerm('retained');
      service.invalidatePendingOverviewRequests();
      resolveGames([
        {
          id: 'stale-id',
          name: 'Stale Game',
          createdAt: new Date().toISOString(),
          observerCount: 0,
          playerCount: 0,
        },
      ]);
      await refreshPromise;

      expect(service.games()).toEqual([]);
      expect(service.hasLoadError()).toBe(false);
      expect(service.isLoading()).toBe(false);
      expect(service.searchTerm()).toBe('retained');
    });
  });

  describe('REST operation state', () => {
    it('should prevent another write while an overview operation is active', async () => {
      let resolveCreate!: (game: MinRpsGameDto) => void;
      MINRPS_GAME_REPOSITORY_MOCK.create.mockImplementation(
        () =>
          new Promise<MinRpsGameDto>((resolve) => {
            resolveCreate = resolve;
          }),
      );

      const createPromise: Promise<MinRpsCreateGameResult> = service.createGame('Test Game');

      expect(service.isRestOperationInProgress()).toBe(true);
      await expect(service.deleteGame('test-id')).rejects.toThrow('already in progress');

      resolveCreate({
        id: 'test-id',
        name: 'Test Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      });
      await createPromise;

      expect(service.isRestOperationInProgress()).toBe(false);
    });

    it('should lock writes after an unknown create outcome', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.create.mockRejectedValue(createInternalServerError());

      await expect(service.createGame('Test Game')).rejects.toThrow();

      expect(service.isWriteLocked()).toBe(true);
      expect(service.mutationError()).toContain('Erstellung konnte nicht bestätigt werden');
      expect(service.canMutate()).toBe(false);
    });

    it('should lock writes after a delete conflict without removing the cached game', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.create.mockResolvedValue({
        id: 'test-id',
        name: 'Test Game',
        createdAt: new Date().toISOString(),
        observerCount: 0,
        playerCount: 0,
      });
      await service.createGame('Test Game');
      MINRPS_GAME_REPOSITORY_MOCK.delete.mockRejectedValue(
        new HttpErrorResponse({
          status: HttpStatusCode.Conflict,
          error: { statusCode: HttpStatusCode.Conflict },
        }),
      );

      await expect(service.deleteGame('test-id')).resolves.toBe(false);

      expect(service.isWriteLocked()).toBe(true);
      expect(service.games()).toHaveLength(1);
      expect(service.mutationError()).toContain('nicht mehr leer');
    });
  });

  describe('filteredGames', () => {
    it('should apply case-insensitive search, occupancy filters, and required sorting', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.getAll.mockResolvedValue([
        {
          id: 'empty',
          name: 'Empty Room',
          createdAt: new Date('2024-01-03').toISOString(),
          observerCount: 0,
          playerCount: 0,
        },
        {
          id: 'available-old',
          name: 'Rock Match',
          createdAt: new Date('2024-01-01').toISOString(),
          observerCount: 0,
          playerCount: 1,
        },
        {
          id: 'available-new',
          name: 'Rock Rematch',
          createdAt: new Date('2024-01-04').toISOString(),
          observerCount: 1,
          playerCount: 1,
        },
        {
          id: 'full',
          name: 'Full Match',
          createdAt: new Date('2024-01-05').toISOString(),
          observerCount: 0,
          playerCount: 2,
        },
      ]);
      await service.refreshGames();

      expect(service.games().map((game) => game.id)).toEqual(['available-new', 'available-old', 'empty', 'full']);

      service.setSearchTerm('rOcK');
      service.setFilter(MinRpsOverviewFilter.AvailableSeats);
      expect(service.filteredGames().map((game) => game.id)).toEqual(['available-new', 'available-old']);

      service.setSearchTerm('');
      service.setFilter(MinRpsOverviewFilter.Empty);
      expect(service.filteredGames().map((game) => game.id)).toEqual(['empty']);
    });

    it('should use the shared Unicode search semantics', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.getAll.mockResolvedValue([
        {
          id: 'canonical-name',
          name: 'Élodie',
          createdAt: new Date('2024-01-01').toISOString(),
          observerCount: 0,
          playerCount: 1,
        },
        {
          id: 'different-accent',
          name: 'Elodie',
          createdAt: new Date('2024-01-02').toISOString(),
          observerCount: 0,
          playerCount: 1,
        },
      ]);
      await service.refreshGames();

      service.setSearchTerm('E\u0301LO');

      expect(service.filteredGames().map((game) => game.id)).toEqual(['canonical-name']);
    });

    it('should preserve search and filter across a manual refresh', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.getAll.mockResolvedValue([
        {
          id: 'available',
          name: 'Rock Match',
          createdAt: new Date('2024-01-01').toISOString(),
          observerCount: 0,
          playerCount: 1,
        },
        {
          id: 'full',
          name: 'Rock Match',
          createdAt: new Date('2024-01-02').toISOString(),
          observerCount: 0,
          playerCount: 2,
        },
      ]);
      service.setSearchTerm('ROCK');
      service.setFilter(MinRpsOverviewFilter.AvailableSeats);

      await service.refreshGames();

      expect(service.searchTerm()).toBe('ROCK');
      expect(service.filter()).toBe(MinRpsOverviewFilter.AvailableSeats);
      expect(service.filteredGames().map((game) => game.id)).toEqual(['available']);
    });

    it('should clear search and filter state on reset', () => {
      service.setSearchTerm('match');
      service.setFilter(MinRpsOverviewFilter.Full);

      service.reset();

      expect(service.searchTerm()).toBe('');
      expect(service.filter()).toBe(MinRpsOverviewFilter.All);
      expect(service.games()).toEqual([]);
    });
  });
});
