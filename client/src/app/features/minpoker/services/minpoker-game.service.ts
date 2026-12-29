import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { MinPokerGameDto } from '../../../core/generated';
import { LoggerService } from '../../../core/logging/services/logger.service';
import { MinFactoryNameValidator } from '../../../shared/validators/minfactory-name.validator';
import { MinPokerDomainMapper } from '../mapper/minpoker-domain.mapper';
import { MinPokerDtoMapper } from '../mapper/minpoker-dto.mapper';
import { MinPokerGame } from '../models/domains/minpoker-game';
import { MinPokerPublicGamesVm } from '../models/viewmodels/minpoker-public-games.vm';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository';

@Injectable({
  providedIn: 'root',
})
export class MinPokerGameService {
  private readonly cachedMyGames: WritableSignal<MinPokerGame[]> = signal([]);
  private readonly cachedPublicGames: WritableSignal<MinPokerGame[]> = signal([]);
  private readonly logger: LoggerService = new LoggerService(MinPokerGameService.name);

  public myGamesVm: Signal<MinPokerPublicGamesVm> = computed(() =>
    MinPokerDomainMapper.toPublicGamesVm(this.cachedMyGames()),
  );
  public publicGamesVm: Signal<MinPokerPublicGamesVm> = computed(() =>
    MinPokerDomainMapper.toPublicGamesVm(this.cachedPublicGames()),
  );

  constructor(private readonly gameRepository: MinPokerGameRepository) {}

  public async createGame(name: string): Promise<void> {
    this.logger.debug(`START createGame(name: ${name})`);
    try {
      const dto: MinPokerGameDto = await this.gameRepository.create(MinFactoryNameValidator.normalize(name));
      const domain: MinPokerGame = MinPokerDtoMapper.toDomain(dto);
      this.cachedMyGames.update((games: MinPokerGame[]) =>
        [domain, ...games].sort((a: MinPokerGame, b: MinPokerGame) => b.createdAt.getTime() - a.createdAt.getTime()),
      );
      this.cachedPublicGames.update((games: MinPokerGame[]) =>
        [domain, ...games].sort((a: MinPokerGame, b: MinPokerGame) => b.createdAt.getTime() - a.createdAt.getTime()),
      );
    } finally {
      this.logger.debug(`END createGame(...)`);
    }
  }

  public async deleteGame(id: string): Promise<void> {
    this.logger.debug(`START deleteGame(id: ${id})`);
    try {
      await this.gameRepository.delete(id);
      const sortFn = (a: MinPokerGame, b: MinPokerGame) => b.createdAt.getTime() - a.createdAt.getTime();
      this.cachedMyGames.update((games: MinPokerGame[]) =>
        games.filter((game: MinPokerGame) => game.id !== id).sort(sortFn),
      );
      this.cachedPublicGames.update((games: MinPokerGame[]) =>
        games.filter((game: MinPokerGame) => game.id !== id).sort(sortFn),
      );
    } finally {
      this.logger.debug(`END deleteGame(...)`);
    }
  }

  public async loadPublicGames(): Promise<void> {
    await this.loadGames(true);
  }

  public async loadMyGames(): Promise<void> {
    await this.loadGames(false);
  }

  private async loadGames(isPublic: boolean): Promise<void> {
    this.logger.debug(`START loadGames(isPublic: ${isPublic})`);
    try {
      const dtos: MinPokerGameDto[] = isPublic
        ? await this.gameRepository.getPublic()
        : await this.gameRepository.getMine();
      const domains: MinPokerGame[] = dtos
        .map(MinPokerDtoMapper.toDomain)
        .sort((a: MinPokerGame, b: MinPokerGame) => b.createdAt.getTime() - a.createdAt.getTime());
      if (isPublic) {
        this.cachedPublicGames.set(domains);
      } else {
        this.cachedMyGames.set(domains);
      }
    } finally {
      this.logger.debug('END loadGames(...)');
    }
  }
}
