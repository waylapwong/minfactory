import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthorizationService } from '@nestjs/authorization';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { MinPokerDomainMapper } from '../mapper/minpoker-domain.mapper.js';
import { MinPokerDtoMapper } from '../mapper/minpoker-dto.mapper.js';
import { MinPokerEntityMapper } from '../mapper/minpoker-entity.mapper.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerCreateGameDto } from '../models/dtos/minpoker-create-game.dto.js';
import { MinPokerGameDto } from '../models/dtos/minpoker-game.dto.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerGameVisibility } from '../models/enums/minpoker-game-visibility.enum.js';
import { MinPokerGamePolicy } from '../policies/minpoker-game.policy.js';
import { MinPokerDeckRepository } from '../repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from '../repositories/minpoker-match.repository.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';
import { MinFactoryNameValidator } from '../../../shared/validators/minfactory-name.validator.js';

@Injectable()
export class MinPokerGameService {
  private readonly logger: LoggerService = new LoggerService(MinPokerGameService.name);

  constructor(
    private readonly gameRepository: MinPokerGameRepository,
    private readonly authorizationService: AuthorizationService,
    private readonly matchRepository: MinPokerMatchRepository,
    private readonly deckRepository: MinPokerDeckRepository,
    private readonly roomSystem: MinPokerRoomSystem,
  ) {}

  public async createGame(
    dto: MinPokerCreateGameDto,
    user: MinFactoryUser,
    requestId: string,
  ): Promise<MinPokerGameDto> {
    this.logger.debug(`START createGame(dto: ${JSON.stringify(dto)}, userId: ${user.id})`, requestId);
    const domain: MinPokerGame = MinPokerDtoMapper.toDomain(dto);
    domain.name = MinFactoryNameValidator.normalize(domain.name);
    domain.creatorId = user.id;
    const entity: MinPokerGameEntity = MinPokerDomainMapper.toEntity(domain);
    const savedEntity: MinPokerGameEntity = await this.gameRepository.save(entity, requestId);
    const savedDomain: MinPokerGame = MinPokerEntityMapper.toDomain(savedEntity);
    const savedDto: MinPokerGameDto = MinPokerDomainMapper.toDto(savedDomain);
    this.logger.debug(`END createGame(...)`, requestId);
    return savedDto;
  }

  public async deleteGame(id: string, user: MinFactoryUser, requestId: string): Promise<void> {
    this.logger.debug(`START deleteGame(id: ${id}, userId: ${user.id})`, requestId);
    const gameEntity: MinPokerGameEntity = await this.gameRepository.findOne(id, requestId);
    await this.authorizationService.authorize(MinPokerGamePolicy, 'delete', user, gameEntity.creator.id);
    const match = this.matchRepository.findOne(id);
    if ((match?.status ?? gameEntity.status) !== MinPokerGameStatus.Waiting) {
      throw new ConflictException('Only waiting games can be deleted');
    }

    await this.gameRepository.delete(id, requestId);
    this.matchRepository.delete(id);
    this.deckRepository.delete(id);
    this.roomSystem.removeRoom(id);
    this.logger.debug(`END deleteGame(...)`, requestId);
  }

  public async getPublicGames(requestId: string): Promise<MinPokerGameDto[]> {
    this.logger.debug('START getPublicGames()', requestId);
    const entities: MinPokerGameEntity[] = await this.gameRepository.findAllPublic(requestId);
    const dtos: MinPokerGameDto[] = entities
      .map((entity: MinPokerGameEntity) => this.toCurrentGame(entity))
      .filter((dto: MinPokerGameDto) => dto.status === MinPokerGameStatus.Waiting);
    this.logger.debug('END getPublicGames(...)', requestId);
    return dtos;
  }

  public async getOwnGames(creatorId: string, requestId: string): Promise<MinPokerGameDto[]> {
    this.logger.debug(`START getOwnGames(creatorId: ${creatorId})`, requestId);
    const entities: MinPokerGameEntity[] = await this.gameRepository.findAllByCreator(creatorId, requestId);
    const dtos: MinPokerGameDto[] = entities.map((entity: MinPokerGameEntity) => this.toCurrentGame(entity));
    this.logger.debug('END getOwnGames(...)', requestId);
    return dtos;
  }

  public async getAllGames(
    user: MinFactoryUser | undefined,
    visibility: MinPokerGameVisibility,
    requestId: string,
  ): Promise<MinPokerGameDto[]> {
    if (visibility === MinPokerGameVisibility.Public) {
      return this.getPublicGames(requestId);
    }
    if (!user) {
      throw new UnauthorizedException('Authentication is required to list your games');
    }
    return this.getOwnGames(user.id, requestId);
  }

  private toCurrentGame(entity: MinPokerGameEntity): MinPokerGameDto {
    const domain: MinPokerGame = this.matchRepository.findOne(entity.id) ?? MinPokerEntityMapper.toDomain(entity);
    return MinPokerDomainMapper.toDto(domain);
  }
}
