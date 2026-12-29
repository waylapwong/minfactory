import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinPokerGameDto, MinPokerGameStatus } from '../../../core/generated';
import { MINPOKER_GAME_REPOSITORY_MOCK } from '../mocks/minpoker-game.repository.mock';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository';
import { MinPokerGameService } from './minpoker-game.service';

describe('MinPokerGameService', () => {
  let service: MinPokerGameService;

  beforeEach(() => {
    MINPOKER_GAME_REPOSITORY_MOCK.getPublic.mockClear();
    MINPOKER_GAME_REPOSITORY_MOCK.getMine.mockClear();
    MINPOKER_GAME_REPOSITORY_MOCK.create.mockClear();
    MINPOKER_GAME_REPOSITORY_MOCK.delete.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinPokerGameService,
        { provide: MinPokerGameRepository, useValue: MINPOKER_GAME_REPOSITORY_MOCK },
      ],
    });

    service = TestBed.inject(MinPokerGameService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('loadPublicGames()', () => {
    it('should refresh and map games from repository', async () => {
      const mockDtos: MinPokerGameDto[] = [
        {
          bigBlind: 20,
          createdAt: new Date('2026-01-01T18:00:00.000Z').toISOString(),
          creatorId: 'creator-id',
          id: 'id-1',
          tableSize: 6,
          name: 'Game 1',
          observerCount: 0,
          playerCount: 2,
          smallBlind: 10,
          status: MinPokerGameStatus.Waiting,
        },
        {
          bigBlind: 50,
          createdAt: new Date('2026-01-02T18:00:00.000Z').toISOString(),
          creatorId: 'creator-id',
          id: 'id-2',
          tableSize: 6,
          name: 'Game 2',
          observerCount: 1,
          playerCount: 4,
          smallBlind: 25,
          status: MinPokerGameStatus.Waiting,
        },
      ];

      MINPOKER_GAME_REPOSITORY_MOCK.getPublic.mockResolvedValue(mockDtos);

      await service.loadPublicGames();

      expect(MINPOKER_GAME_REPOSITORY_MOCK.getPublic).toHaveBeenCalled();
      expect(service.publicGamesVm().games.length).toBe(2);
      expect(service.publicGamesVm().games[0].id).toBe('id-2');
      expect(service.publicGamesVm().games[1].id).toBe('id-1');
      expect(service.publicGamesVm().games[0].smallBlind).toBe(25);
      expect(service.publicGamesVm().games[0].bigBlind).toBe(50);
    });
  });

  describe('createGame()', () => {
    it('should create a game and update cached games', async () => {
      const mockDto: MinPokerGameDto = {
        bigBlind: 50,
        createdAt: new Date().toISOString(),
        creatorId: 'creator-id',
        id: 'new-id',
        tableSize: 6,
        name: 'New Game',
        observerCount: 0,
        playerCount: 1,
        smallBlind: 25,
        status: MinPokerGameStatus.Waiting,
      };

      MINPOKER_GAME_REPOSITORY_MOCK.create.mockResolvedValue(mockDto);

      await service.createGame('New Game');

      expect(MINPOKER_GAME_REPOSITORY_MOCK.create).toHaveBeenCalledWith('New Game');
      expect(service.myGamesVm().games.length).toBe(1);
      expect(service.myGamesVm().games[0].id).toBe('new-id');
    });

    it('should sort created game against already cached games', async () => {
      MINPOKER_GAME_REPOSITORY_MOCK.getMine.mockResolvedValue([
        {
          bigBlind: 20,
          createdAt: new Date('2026-01-01T18:00:00.000Z').toISOString(),
          creatorId: 'creator-id',
          id: 'older-id',
          tableSize: 6,
          name: 'Older Game',
          observerCount: 0,
          playerCount: 2,
          smallBlind: 10,
          status: MinPokerGameStatus.Waiting,
        },
      ]);
      MINPOKER_GAME_REPOSITORY_MOCK.create.mockResolvedValue({
        bigBlind: 50,
        createdAt: new Date('2026-01-02T18:00:00.000Z').toISOString(),
        creatorId: 'creator-id',
        id: 'newer-id',
        tableSize: 6,
        name: 'Newer Game',
        observerCount: 0,
        playerCount: 1,
        smallBlind: 25,
        status: MinPokerGameStatus.Waiting,
      });

      await service.loadMyGames();
      await service.createGame('Newer Game');

      expect(service.myGamesVm().games.map((game) => game.id)).toEqual(['newer-id', 'older-id']);
    });
  });

  describe('deleteGame()', () => {
    it('should delete a game and remove it from cached games', async () => {
      const mockDtos: MinPokerGameDto[] = [
        {
          bigBlind: 20,
          createdAt: new Date('2026-01-01T18:00:00.000Z').toISOString(),
          creatorId: 'creator-id',
          id: 'id-1',
          tableSize: 6,
          name: 'Game 1',
          observerCount: 0,
          playerCount: 2,
          smallBlind: 10,
          status: MinPokerGameStatus.Waiting,
        },
        {
          bigBlind: 50,
          createdAt: new Date('2026-01-02T18:00:00.000Z').toISOString(),
          creatorId: 'creator-id',
          id: 'id-2',
          tableSize: 6,
          name: 'Game 2',
          observerCount: 1,
          playerCount: 4,
          smallBlind: 25,
          status: MinPokerGameStatus.Waiting,
        },
      ];

      MINPOKER_GAME_REPOSITORY_MOCK.getPublic.mockResolvedValue(mockDtos);
      MINPOKER_GAME_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);

      await service.loadPublicGames();
      await service.deleteGame('id-1');

      expect(MINPOKER_GAME_REPOSITORY_MOCK.delete).toHaveBeenCalledWith('id-1');
      expect(service.publicGamesVm().games.length).toBe(1);
      expect(service.publicGamesVm().games[0].id).toBe('id-2');
    });
  });
});
