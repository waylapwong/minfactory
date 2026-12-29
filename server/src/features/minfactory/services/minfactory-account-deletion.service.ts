import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../../core/logging/services/logger.service.js';

type AccountDeletionCleanup = (userId: string, requestId: string) => Promise<void>;

@Injectable()
export class MinFactoryAccountDeletionService {
  private readonly cleanups: Map<string, AccountDeletionCleanup> = new Map<string, AccountDeletionCleanup>();
  private readonly logger: LoggerService = new LoggerService(MinFactoryAccountDeletionService.name);

  public registerCleanup(feature: string, cleanup: AccountDeletionCleanup): void {
    if (this.cleanups.has(feature)) {
      throw new Error(`Account deletion cleanup already registered for ${feature}`);
    }

    this.cleanups.set(feature, cleanup);
  }

  public async deleteUserResources(userId: string, requestId: string): Promise<void> {
    for (const [feature, cleanup] of this.cleanups) {
      this.logger.debug(`START deleteUserResources(feature: ${feature}, userId: ${userId})`, requestId);
      await cleanup(userId, requestId);
      this.logger.debug(`END deleteUserResources(feature: ${feature})`, requestId);
    }
  }
}
