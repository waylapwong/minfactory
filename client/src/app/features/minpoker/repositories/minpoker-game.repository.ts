import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  MinPokerApiService,
  MinPokerCreateGameDto,
  MinPokerGameDto,
  MinPokerGameVisibility,
} from '../../../core/generated';
import { LoggerService } from '../../../core/logging/services/logger.service';

@Injectable({
  providedIn: 'root',
})
export class MinPokerGameRepository {
  private readonly logger: LoggerService = new LoggerService(MinPokerGameRepository.name);

  constructor(private readonly apiService: MinPokerApiService) {}

  public async create(name: string): Promise<MinPokerGameDto> {
    this.logger.debug(`START create(name: ${name})`);
    try {
      const dto: MinPokerCreateGameDto = { name, visibility: MinPokerGameVisibility.Public };
      return await firstValueFrom(this.apiService.createMinPokerGame('', dto));
    } finally {
      this.logger.debug(`END create(...)`);
    }
  }

  public async delete(id: string): Promise<void> {
    this.logger.debug(`START delete(id: ${id})`);
    try {
      return await firstValueFrom(this.apiService.deleteMinPokerGame('', id));
    } finally {
      this.logger.debug(`END delete(...)`);
    }
  }

  public async getPublic(): Promise<MinPokerGameDto[]> {
    this.logger.debug('START getPublic()');
    try {
      return await firstValueFrom(this.apiService.getAllMinPokerGames('', MinPokerGameVisibility.Public));
    } finally {
      this.logger.debug('END getPublic(...)');
    }
  }

  public async getMine(): Promise<MinPokerGameDto[]> {
    this.logger.debug('START getMine()');
    try {
      return await firstValueFrom(this.apiService.getAllMinPokerGames('', MinPokerGameVisibility.Private));
    } finally {
      this.logger.debug('END getMine(...)');
    }
  }
}
