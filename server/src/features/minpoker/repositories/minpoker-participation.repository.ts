import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import { DataSource, EntityManager, QueryFailedError, Repository } from 'typeorm';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerParticipationEntity } from '../models/entities/minpoker-participation.entity.js';
import { MinPokerBanEntity } from '../models/entities/minpoker-ban.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';

@Injectable()
export class MinPokerParticipationRepository {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(MinPokerParticipationEntity)
    private readonly participationRepository: Repository<MinPokerParticipationEntity>,
    @InjectRepository(MinPokerBanEntity)
    private readonly banRepository: Repository<MinPokerBanEntity>,
  ) {}

  public async add(
    gameId: string,
    principalKey: string,
    name: string,
    normalizedName: string,
  ): Promise<MinPokerParticipationEntity> {
    try {
      return await this.dataSource.transaction(async (manager: EntityManager) => {
        await this.lockJoinableGame(manager, gameId);

        const banned: MinPokerBanEntity | null = await manager.getRepository(MinPokerBanEntity).findOne({
          where: { gameId, principalKey },
        });
        if (banned) {
          throw new ConflictException('You are blocked from this game');
        }

        const existing: MinPokerParticipationEntity | null = await manager
          .getRepository(MinPokerParticipationEntity)
          .findOne({ where: { principalKey } });
        if (existing) {
          if (existing.gameId !== gameId) {
            throw new ConflictException('You are already participating in another game');
          }
          if (existing.name !== name) {
            throw new ConflictException('A participant cannot change their name');
          }
          return existing;
        }

        const participation: MinPokerParticipationEntity = manager.getRepository(MinPokerParticipationEntity).create({
          gameId,
          name,
          normalizedName,
          participantId: randomUUID(),
          principalKey,
          seat: null,
        });
        return await manager.getRepository(MinPokerParticipationEntity).save(participation);
      });
    } catch (error: unknown) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('The name or participation is no longer available');
      }
      throw error;
    }
  }

  public async ban(gameId: string, participantId: string): Promise<MinPokerBanEntity> {
    try {
      return await this.dataSource.transaction(async (manager: EntityManager) => {
        await this.lockWaitingGame(manager, gameId);
        const participations: Repository<MinPokerParticipationEntity> =
          manager.getRepository(MinPokerParticipationEntity);
        const participation: MinPokerParticipationEntity | null = await participations.findOne({
          where: { gameId, participantId },
        });
        if (!participation) {
          throw new NotFoundException('Participant not found');
        }

        const ban: MinPokerBanEntity = manager.getRepository(MinPokerBanEntity).create({
          gameId,
          name: participation.name,
          participantId: participation.participantId,
          principalKey: participation.principalKey,
        });
        const savedBan: MinPokerBanEntity = await manager.getRepository(MinPokerBanEntity).save(ban);
        await participations.remove(participation);
        return savedBan;
      });
    } catch (error: unknown) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Participant is already blocked');
      }
      throw error;
    }
  }

  public async delete(gameId: string, participantId: string): Promise<MinPokerParticipationEntity | null> {
    return await this.dataSource.transaction(async (manager: EntityManager) => {
      await this.lockWaitingGame(manager, gameId);
      const repository: Repository<MinPokerParticipationEntity> = manager.getRepository(MinPokerParticipationEntity);
      const participation: MinPokerParticipationEntity | null = await repository.findOne({
        where: { gameId, participantId },
      });
      if (participation) {
        await repository.remove(participation);
      }
      return participation;
    });
  }

  public async deleteByPrincipalKey(principalKey: string): Promise<MinPokerParticipationEntity[]> {
    return await this.dataSource.transaction(async (manager: EntityManager) => {
      const repository: Repository<MinPokerParticipationEntity> = manager.getRepository(MinPokerParticipationEntity);
      const participations: MinPokerParticipationEntity[] = await repository.find({
        where: { principalKey },
        relations: ['game'],
      });
      const removed: MinPokerParticipationEntity[] = [];
      for (const participation of participations) {
        if (participation.game.status === MinPokerGameStatus.Waiting) {
          await repository.remove(participation);
          removed.push(participation);
        } else {
          participation.principalKey = `deleted:${randomUUID()}`;
          await repository.save(participation);
        }
      }
      await manager.getRepository(MinPokerBanEntity).delete({ principalKey });
      return removed;
    });
  }

  public async findAllByGameId(gameId: string): Promise<MinPokerParticipationEntity[]> {
    return await this.participationRepository.find({ where: { gameId }, order: { createdAt: 'ASC' } });
  }

  public async findAllBansByGameId(gameId: string): Promise<MinPokerBanEntity[]> {
    return await this.banRepository.find({ where: { gameId }, order: { createdAt: 'ASC' } });
  }

  public async findByPrincipalKey(principalKey: string): Promise<MinPokerParticipationEntity | null> {
    return await this.participationRepository.findOne({ where: { principalKey } });
  }

  public async seat(gameId: string, participantId: string, seat: number): Promise<MinPokerParticipationEntity> {
    try {
      return await this.dataSource.transaction(async (manager: EntityManager) => {
        const game: MinPokerGameEntity = await this.lockWaitingGame(manager, gameId);
        if (seat < 0 || seat >= game.tableSize) {
          throw new ConflictException('Seat does not exist');
        }

        const repository: Repository<MinPokerParticipationEntity> = manager.getRepository(MinPokerParticipationEntity);
        const participation: MinPokerParticipationEntity | null = await repository.findOne({
          where: { gameId, participantId },
        });
        if (!participation) {
          throw new NotFoundException('Participant not found');
        }
        if (participation.seat !== null && participation.seat !== seat) {
          throw new ConflictException('A seated participant cannot change seats');
        }

        const occupant: MinPokerParticipationEntity | null = await repository.findOne({
          where: { gameId, seat },
        });
        if (occupant && occupant.participantId !== participantId) {
          throw new ConflictException('Seat is already occupied');
        }

        participation.seat = seat;
        return await repository.save(participation);
      });
    } catch (error: unknown) {
      if (this.isDuplicateKeyError(error)) {
        throw new ConflictException('Seat is already occupied');
      }
      throw error;
    }
  }

  public async unban(gameId: string, participantId: string): Promise<void> {
    await this.dataSource.transaction(async (manager: EntityManager) => {
      await this.lockWaitingGame(manager, gameId);
      const result = await manager.getRepository(MinPokerBanEntity).delete({ gameId, participantId });
      if (result.affected !== 1) {
        throw new NotFoundException('Blocked participant not found');
      }
    });
  }

  private async lockWaitingGame(manager: EntityManager, gameId: string): Promise<MinPokerGameEntity> {
    const game: MinPokerGameEntity = await this.lockGame(manager, gameId);
    if (game.status !== MinPokerGameStatus.Waiting) {
      throw new ConflictException('Lobby changes are not available after the tournament starts');
    }
    return game;
  }

  private async lockJoinableGame(manager: EntityManager, gameId: string): Promise<MinPokerGameEntity> {
    const game: MinPokerGameEntity = await this.lockGame(manager, gameId);
    if (
      game.status !== MinPokerGameStatus.Waiting &&
      game.status !== MinPokerGameStatus.Active &&
      game.status !== MinPokerGameStatus.Paused
    ) {
      throw new ConflictException('Joining is not available for this game');
    }
    return game;
  }

  private async lockGame(manager: EntityManager, gameId: string): Promise<MinPokerGameEntity> {
    const game: MinPokerGameEntity | null = await manager.getRepository(MinPokerGameEntity).findOne({
      where: { id: gameId },
      lock: { mode: 'pessimistic_write' },
    });
    if (!game) {
      throw new NotFoundException('Game not found');
    }
    return game;
  }

  private isDuplicateKeyError(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError: unknown = error.driverError;
    return (
      typeof driverError === 'object' &&
      driverError !== null &&
      'code' in driverError &&
      driverError.code === 'ER_DUP_ENTRY'
    );
  }
}
