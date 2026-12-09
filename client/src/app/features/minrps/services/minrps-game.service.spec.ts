import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinRpsGameDto } from '../../../core/generated';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository';
import { MINRPS_GAME_REPOSITORY_MOCK } from '../mocks/minrps-game.repository.mock';
import { MinRpsGameService } from './minrps-game.service';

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

  beforeEach(() => {
    MINRPS_GAME_REPOSITORY_MOCK.create.mockClear();
    MINRPS_GAME_REPOSITORY_MOCK.delete.mockClear();
    MINRPS_GAME_REPOSITORY_MOCK.get.mockClear();
    MINRPS_GAME_REPOSITORY_MOCK.getAll.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinRpsGameService,
        { provide: MinRpsGameRepository, useValue: MINRPS_GAME_REPOSITORY_MOCK },
      ],
    });
    service = TestBed.inject(MinRpsGameService);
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

      await expect(service.createGame('Test Game')).resolves.toBe(true);

      expect(MINRPS_GAME_REPOSITORY_MOCK.create).toHaveBeenCalledWith('Test Game');
      expect(service.games().length).toBe(1);
    });

    it('should return false for the name conflict response without changing cached games', async () => {
      MINRPS_GAME_REPOSITORY_MOCK.create.mockRejectedValue(
        new HttpErrorResponse({
          status: HttpStatusCode.Conflict,
          error: { errorCode: 'MINRPS_NAME_CONFLICT' },
        }),
      );

      await expect(service.createGame('Test Game')).resolves.toBe(false);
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
      await service.deleteGame('test-id');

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
      await service.deleteGame('test-id-2');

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
      await service.deleteGame('test-id');

      expect(MINRPS_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('test-id');
      expect(service.games().length).toBe(0);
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
  });
});
