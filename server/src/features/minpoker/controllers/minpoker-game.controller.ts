import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthorizationGuard, Can } from '@nestjs/authorization';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { User } from '../../../core/authentication/decorators/user.decorator.js';
import { FirebaseGuard } from '../../../core/authentication/guards/firebase.guard.js';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { API_200 } from '../../../shared/decorators/api-200.decorator.js';
import { API_201 } from '../../../shared/decorators/api-201.decorator.js';
import { API_204 } from '../../../shared/decorators/api-204.decorator.js';
import { API_400 } from '../../../shared/decorators/api-400.decorator.js';
import { API_401 } from '../../../shared/decorators/api-401.decorator.js';
import { API_403 } from '../../../shared/decorators/api-403.decorator.js';
import { API_404 } from '../../../shared/decorators/api-404.decorator.js';
import { API_500 } from '../../../shared/decorators/api-500.decorator.js';
import { API_PARAM_ID } from '../../../shared/decorators/api-param-id.decorator.js';
import { API_HEADER_REQUEST_ID } from '../../../shared/decorators/api-request-id.decorator.js';
import { MinApp } from '../../../shared/enums/minapp.enum.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { MinFactoryUserGuard } from '../../minfactory/guards/minfactory-user.guard.js';
import { UserRolePolicy } from '../../../core/authorization/policies/user-role.policy.js';
import { MinPokerCreateGameDto } from '../models/dtos/minpoker-create-game.dto.js';
import { MinPokerGameDto } from '../models/dtos/minpoker-game.dto.js';
import { MinPokerGameService } from '../services/minpoker-game.service.js';

@Controller('minpoker/games')
@ApiTags(MinApp.MinPoker)
export class MinPokerGameController {
  private readonly logger: LoggerService = new LoggerService(MinPokerGameController.name);

  constructor(private readonly gameService: MinPokerGameService) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ operationId: 'getPublicMinPokerGames' })
  @API_HEADER_REQUEST_ID()
  @API_200({ isArray: true, type: MinPokerGameDto })
  @API_400()
  @API_500()
  public async getPublic(@Headers('X-Request-Id') requestId: string): Promise<MinPokerGameDto[]> {
    this.logger.debug('START getPublic()', requestId);
    const response: MinPokerGameDto[] = await this.gameService.getPublicGames(requestId);
    this.logger.debug('END getPublic(...)', requestId);
    return response;
  }

  @Get('mine')
  @UseGuards(FirebaseGuard, MinFactoryUserGuard, AuthorizationGuard)
  @Can(UserRolePolicy, 'isUser')
  @HttpCode(200)
  @ApiOperation({ operationId: 'getMyMinPokerGames' })
  @API_HEADER_REQUEST_ID()
  @API_200({ isArray: true, type: MinPokerGameDto })
  @API_400()
  @API_401()
  @API_403()
  @API_500()
  public async getMine(
    @User() user: MinFactoryUser,
    @Headers('X-Request-Id') requestId: string,
  ): Promise<MinPokerGameDto[]> {
    this.logger.debug(`START getMine(userId: ${user.id})`, requestId);
    const response: MinPokerGameDto[] = await this.gameService.getOwnGames(user.id, requestId);
    this.logger.debug('END getMine(...)', requestId);
    return response;
  }

  @Post()
  @UseGuards(FirebaseGuard, MinFactoryUserGuard, AuthorizationGuard)
  @Can(UserRolePolicy, 'isUser')
  @HttpCode(201)
  @ApiOperation({ operationId: 'createMinPokerGame' })
  @API_HEADER_REQUEST_ID()
  @API_201({ type: MinPokerGameDto })
  @API_400()
  @API_401()
  @API_403()
  @API_500()
  public async create(
    @Body() dto: MinPokerCreateGameDto,
    @User() user: MinFactoryUser,
    @Headers('X-Request-Id') requestId: string,
  ): Promise<MinPokerGameDto> {
    this.logger.debug(`START create(dto: ${JSON.stringify(dto)}, userId: ${user.id})`, requestId);
    const response: MinPokerGameDto = await this.gameService.createGame(dto, user, requestId);
    this.logger.debug('END create(...)', requestId);
    return response;
  }

  @Delete(':id')
  @UseGuards(FirebaseGuard, MinFactoryUserGuard, AuthorizationGuard)
  @Can(UserRolePolicy, 'isUser')
  @HttpCode(204)
  @ApiOperation({ operationId: 'deleteMinPokerGame' })
  @API_HEADER_REQUEST_ID()
  @API_PARAM_ID()
  @API_204()
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_500()
  public async delete(
    @User() user: MinFactoryUser,
    @Headers('X-Request-Id') requestId: string,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<void> {
    this.logger.debug(`START delete(id: ${id}, userId: ${user.id})`, requestId);
    await this.gameService.deleteGame(id, user, requestId);
    this.logger.debug('END delete(...)', requestId);
  }
}
