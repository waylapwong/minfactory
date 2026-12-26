import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { MinRpsMatch } from '../models/domains/minrps-match.js';

@Injectable()
export class MinRpsMatchRepository {
  private readonly logger: LoggerService = new LoggerService(MinRpsMatchRepository.name);

  // Match ID - Match
  private readonly matches: Map<string, MinRpsMatch> = new Map<string, MinRpsMatch>();

  public delete(id: string): void {
    this.logger.debug(`START delete(id: ${id})`);
    this.matches.delete(id);
    this.logger.debug(`END delete(...)`);
  }

  public findOne(id: string): MinRpsMatch | null {
    this.logger.debug(`START findOne(id: ${id})`);
    const result = this.matches.get(id) ?? null;
    this.logger.debug(`END findOne(...)`);
    return result;
  }

  public findOrCreate(id: string): MinRpsMatch {
    this.logger.debug(`START findOrCreate(id: ${id})`);
    let match: MinRpsMatch | null = this.matches.get(id) ?? null;
    if (!match) {
      match = new MinRpsMatch();
      match.id = id;
      this.matches.set(match.id, match);
    }
    this.logger.debug(`END findOrCreate(...)`);
    return match;
  }

  public save(match: MinRpsMatch): MinRpsMatch {
    this.logger.debug(`START save(match: ${match.id})`);
    this.matches.set(match.id, match);
    const result: MinRpsMatch | undefined = this.matches.get(match.id);
    if (!result) {
      throw new Error(`Failed to save minRPS match ${match.id}`);
    }
    this.logger.debug(`END save(...)`);
    return result;
  }
}
