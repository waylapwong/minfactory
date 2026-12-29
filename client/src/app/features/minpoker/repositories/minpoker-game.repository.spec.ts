import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { MinPokerApiService, MinPokerGameDto, MinPokerGameStatus } from '../../../core/generated';
import { MINPOKER_API_SERVICE_MOCK } from '../mocks/minpoker-api.service.mock';
import { MinPokerGameRepository } from './minpoker-game.repository';

describe('MinPokerGameRepository', () => {
  let repository: MinPokerGameRepository;

  beforeEach(() => {
    MINPOKER_API_SERVICE_MOCK.getPublicMinPokerGames.mockClear();
    MINPOKER_API_SERVICE_MOCK.getMyMinPokerGames.mockClear();
    MINPOKER_API_SERVICE_MOCK.createMinPokerGame.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinPokerGameRepository,
        { provide: MinPokerApiService, useValue: MINPOKER_API_SERVICE_MOCK },
      ],
    });

    repository = TestBed.inject(MinPokerGameRepository);
  });

  it('should be created', () => {
    expect(repository).toBeTruthy();
  });

  describe('getPublic()', () => {
    it('should get public games via API service', async () => {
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

      MINPOKER_API_SERVICE_MOCK.getPublicMinPokerGames.mockReturnValue(of(mockDtos) as any);

      const result = await repository.getPublic();

      expect(result).toEqual(mockDtos);
      expect(MINPOKER_API_SERVICE_MOCK.getPublicMinPokerGames).toHaveBeenCalledWith('');
    });
  });

  describe('getMine()', () => {
    it('should get the current user’s games via API service', async () => {
      MINPOKER_API_SERVICE_MOCK.getMyMinPokerGames.mockReturnValue(of([]));

      await repository.getMine();

      expect(MINPOKER_API_SERVICE_MOCK.getMyMinPokerGames).toHaveBeenCalledWith('');
    });
  });

  describe('create()', () => {
    it('should call API create and return dto', async () => {
      const mockDto: MinPokerGameDto = {
        bigBlind: 20,
        createdAt: new Date().toISOString(),
        creatorId: 'creator-id',
        id: 'new-id',
        tableSize: 6,
        name: 'New Game',
        observerCount: 0,
        playerCount: 1,
        smallBlind: 10,
        status: MinPokerGameStatus.Waiting,
      };

      MINPOKER_API_SERVICE_MOCK.createMinPokerGame.mockReturnValue(of(mockDto) as any);

      const result = await repository.create('New Game');

      expect(MINPOKER_API_SERVICE_MOCK.createMinPokerGame).toHaveBeenCalled();
      expect(result).toEqual(mockDto);
    });
  });

  describe('delete()', () => {
    it('should call API delete with game id', async () => {
      MINPOKER_API_SERVICE_MOCK.deleteMinPokerGame.mockReturnValue(of(undefined) as any);

      await repository.delete('game-id-1');

      expect(MINPOKER_API_SERVICE_MOCK.deleteMinPokerGame).toHaveBeenCalledWith('', 'game-id-1');
    });
  });
});
