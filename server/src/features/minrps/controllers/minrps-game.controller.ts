import { Body, Controller, Delete, Get, Headers, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { API_200 } from '../../../shared/decorators/api-200.decorator.js';
import { API_201 } from '../../../shared/decorators/api-201.decorator.js';
import { API_204 } from '../../../shared/decorators/api-204.decorator.js';
import { API_400 } from '../../../shared/decorators/api-400.decorator.js';
import { API_404 } from '../../../shared/decorators/api-404.decorator.js';
import { API_409 } from '../../../shared/decorators/api-409.decorator.js';
import { API_500 } from '../../../shared/decorators/api-500.decorator.js';
import { API_PARAM_ID } from '../../../shared/decorators/api-param-id.decorator.js';
import { API_HEADER_REQUEST_ID } from '../../../shared/decorators/api-request-id.decorator.js';
import { MinApp } from '../../../shared/enums/minapp.enum.js';
import { MinRpsCreateGameDto } from '../models/dtos/minrps-create-game.dto.js';
import { MinRpsErrorDto } from '../models/dtos/minrps-error.dto.js';
import { MinRpsGameDto } from '../models/dtos/minrps-game.dto.js';
import { MinRpsGameService } from '../services/minrps-game.service.js';

@Controller('minrps/games')
@ApiTags(MinApp.MinRps)
export class MinRpsGameController {
  private readonly logger: LoggerService = new LoggerService(MinRpsGameController.name);

  constructor(private readonly gameService: MinRpsGameService) {}

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ operationId: 'deleteMinRpsGame' })
  @API_HEADER_REQUEST_ID()
  @API_PARAM_ID()
  @API_204()
  @API_400()
  @API_404({ description: 'minRPS game not found', type: MinRpsErrorDto })
  @API_409({ description: 'minRPS game is not empty', type: MinRpsErrorDto })
  @API_500()
  public async delete(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Headers('X-Request-Id') requestId: string,
  ): Promise<void> {
    this.logger.debug(`START delete(id: ${id})`, requestId);
    await this.gameService.deleteGame(id, requestId);
    this.logger.debug(`END delete(...)`, requestId);
  }

  @Get(':id')
  @HttpCode(200)
  @ApiOperation({ operationId: 'getMinRpsGame' })
  @API_HEADER_REQUEST_ID()
  @API_200({ type: MinRpsGameDto })
  @API_400()
  @API_404({ type: MinRpsErrorDto })
  @API_500()
  public async get(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Headers('X-Request-Id') requestId: string,
  ): Promise<MinRpsGameDto> {
    this.logger.debug(`START get(id: ${id})`, requestId);
    const result: MinRpsGameDto = await this.gameService.getGame(id, requestId);
    this.logger.debug(`END get(...)`, requestId);
    return result;
  }

  @Get()
  @HttpCode(200)
  @ApiOperation({ operationId: 'getAllMinRpsGames' })
  @API_HEADER_REQUEST_ID()
  @API_200({ isArray: true, type: MinRpsGameDto })
  @API_400()
  @API_500()
  public async getAll(@Headers('X-Request-Id') requestId: string): Promise<MinRpsGameDto[]> {
    this.logger.debug(`START getAll()`, requestId);
    const result: MinRpsGameDto[] = await this.gameService.getAllGames(requestId);
    this.logger.debug(`END getAll(...)`, requestId);
    return result;
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ operationId: 'createMinRpsGame' })
  @API_HEADER_REQUEST_ID()
  @API_201({ type: MinRpsGameDto })
  @API_400()
  @API_409({ description: 'Game name is already in use', type: MinRpsErrorDto })
  @API_500()
  public async create(
    @Body() dto: MinRpsCreateGameDto,
    @Headers('X-Request-Id') requestId: string,
  ): Promise<MinRpsGameDto> {
    this.logger.debug(`START create(dto: ${JSON.stringify(dto)})`, requestId);
    const result: MinRpsGameDto = await this.gameService.createGame(dto, requestId);
    this.logger.debug(`END create(...)`, requestId);
    return result;
  }
}
