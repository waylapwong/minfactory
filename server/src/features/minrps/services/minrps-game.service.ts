import { Injectable } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { MinRpsGameNotEmptyException } from '../errors/exceptions/minrps-game-not-empty.exception.js';
import { MinRpsGameSaveFailedException } from '../errors/exceptions/minrps-game-save-failed.exceptions.js';
import { MinRpsGameNotFoundException } from '../errors/exceptions/minrps-game-not-found.exceptions.js';
import { MinRpsNameConflictException } from '../errors/exceptions/minrps-name-conflict.exceptions.js';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper.js';
import { MinRpsDtoMapper } from '../mapper/minrps-dto.mapper.js';
import { MinRpsEntityMapper } from '../mapper/minrps-entity.mapper.js';
import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsCreateGameDto } from '../models/dtos/minrps-create-game.dto.js';
import { MinRpsGameDto } from '../models/dtos/minrps-game.dto.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository.js';
import { MinRpsMatchRepository } from '../repositories/minrps-match.repository.js';
import { MinRpsGameOperationLock } from '../systems/minrps-game-operation-lock.js';

@Injectable()
export class MinRpsGameService {
  private readonly logger: LoggerService = new LoggerService(MinRpsGameService.name);

  constructor(
    private readonly gameRepository: MinRpsGameRepository,
    private readonly matchRepository: MinRpsMatchRepository,
    private readonly gameOperationLock: MinRpsGameOperationLock,
  ) {}

  public async createGame(dto: MinRpsCreateGameDto, requestId: string): Promise<MinRpsGameDto> {
    // Log start
    this.logger.debug(`START createGame(dto: ${JSON.stringify(dto)})`, requestId);
    // Map to Domain
    const domain: MinRpsGame = MinRpsDtoMapper.createDtoToDomain(dto);
    // Map to Entity
    const entity: MinRpsGameEntity = MinRpsDomainMapper.toEntity(domain);
    // Save to DB
    let savedEntity: MinRpsGameEntity;
    try {
      savedEntity = await this.gameRepository.save(entity, requestId);
    } catch (error: unknown) {
      if (this.isNameUniqueConstraintViolation(error)) {
        throw new MinRpsNameConflictException(requestId);
      }

      throw new MinRpsGameSaveFailedException(entity.id, requestId);
    }
    // Map saved Entity to Domain
    const savedDomain: MinRpsGame = MinRpsEntityMapper.toDomain(savedEntity);
    // Map saved Domain to DTO
    const savedDto: MinRpsGameDto = MinRpsDomainMapper.toDto(savedDomain);
    // Log end
    this.logger.debug(`END createGame(...)`, requestId);
    // Return saved DTO
    return savedDto;
  }

  public async deleteGame(id: string, requestId: string): Promise<void> {
    this.logger.debug(`START deleteGame(id: ${id})`, requestId);
    const gameId: string = id.toLowerCase();
    await this.gameOperationLock.runExclusive(gameId, async () => {
      const entity: MinRpsGameEntity | null = await this.gameRepository.findOne(gameId, requestId);
      if (!entity) {
        throw new MinRpsGameNotFoundException(gameId, requestId);
      }

      const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
      if (match && !match.isEmpty()) {
        throw new MinRpsGameNotEmptyException(gameId, requestId);
      }

      const deleted: boolean = await this.gameRepository.delete(gameId, requestId);
      if (!deleted) {
        throw new MinRpsGameNotFoundException(gameId, requestId);
      }

      this.matchRepository.delete(gameId);
    });
    this.logger.debug(`END deleteGame(...)`, requestId);
  }

  public async getAllGames(requestId: string): Promise<MinRpsGameDto[]> {
    // Log start
    this.logger.debug(`START getAllGames()`, requestId);
    // Get entities from DB
    const entities: MinRpsGameEntity[] = await this.gameRepository.findAll(requestId);
    // Map entities to Domains
    let domains: MinRpsGame[] = entities.map((entity: MinRpsGameEntity) => MinRpsEntityMapper.toDomain(entity));
    // Apply Match State
    domains = domains.map((domain: MinRpsGame) => this.applyMatchState(domain));
    // Map domains to DTOs
    const dtos: MinRpsGameDto[] = domains.map((domain: MinRpsGame) => MinRpsDomainMapper.toDto(domain));
    // Log end
    this.logger.debug(`END getAllGames(...)`, requestId);
    // Return DTOs
    return dtos;
  }

  public async getGame(id: string, requestId: string): Promise<MinRpsGameDto> {
    // Log start
    this.logger.debug(`START getGame(id: ${id})`, requestId);
    const gameId: string = id.toLowerCase();
    const dto: MinRpsGameDto = await this.gameOperationLock.runExclusive(gameId, async () => {
      const entity: MinRpsGameEntity | null = await this.gameRepository.findOne(gameId, requestId);
      if (!entity) {
        throw new MinRpsGameNotFoundException(gameId, requestId);
      }

      let domain: MinRpsGame = MinRpsEntityMapper.toDomain(entity);
      domain = this.applyMatchState(domain);
      return MinRpsDomainMapper.toDto(domain);
    });
    // Log end
    this.logger.debug(`END getGame(...)`, requestId);
    // Return DTO
    return dto;
  }

  private applyMatchState(domain: MinRpsGame): MinRpsGame {
    const match: MinRpsGame | null = this.matchRepository.findOne(domain.id);
    if (!match) {
      return domain;
    }

    domain.observers = match.observers;
    domain.player1 = match.player1;
    domain.player2 = match.player2;

    return domain;
  }

  private isNameUniqueConstraintViolation(error: unknown): boolean {
    if (!(error instanceof QueryFailedError)) {
      return false;
    }

    const driverError: unknown = error.driverError;
    if (typeof driverError !== 'object' || driverError === null) {
      return false;
    }

    const isDuplicateEntry =
      ('code' in driverError && driverError.code === 'ER_DUP_ENTRY') ||
      ('errno' in driverError && driverError.errno === 1062);
    const message =
      ('sqlMessage' in driverError && typeof driverError.sqlMessage === 'string' && driverError.sqlMessage) ||
      ('message' in driverError && typeof driverError.message === 'string' && driverError.message) ||
      '';

    return isDuplicateEntry && message.toLowerCase().includes('uq_minrps_games_name');
  }
}
