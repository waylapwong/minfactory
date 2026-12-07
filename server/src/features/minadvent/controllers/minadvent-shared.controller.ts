import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { API_200 } from '../../../shared/decorators/api-200.decorator.js';
import { API_400 } from '../../../shared/decorators/api-400.decorator.js';
import { API_429 } from '../../../shared/decorators/api-429.decorator.js';
import { API_404 } from '../../../shared/decorators/api-404.decorator.js';
import { API_409 } from '../../../shared/decorators/api-409.decorator.js';
import { API_500 } from '../../../shared/decorators/api-500.decorator.js';
import { MinApp } from '../../../shared/enums/minapp.enum.js';
import { MinAdventSharedThrottlerGuard } from '../guards/minadvent-shared-throttler.guard.js';
import { MinAdventSharedCalendarDto } from '../models/dtos/minadvent-shared-calendar.dto.js';
import { MinAdventSharedDoorContentDto } from '../models/dtos/minadvent-shared-door-content.dto.js';
import { MinAdventSharedDoorOpenResponseDto } from '../models/dtos/minadvent-shared-door-open-response.dto.js';
import { MinAdventSharedDoorOpenDto } from '../models/dtos/minadvent-shared-door-open.dto.js';
import { MinAdventSharedDoorReactionUpdateDto } from '../models/dtos/minadvent-shared-door-reaction-update.dto.js';
import { MinAdventSharedDoorReactionUpdateResponseDto } from '../models/dtos/minadvent-shared-door-reaction-update-response.dto.js';
import { MinAdventCalendarService } from '../services/minadvent-calendar.service.js';

@Controller('minadvent/shared')
@UseGuards(MinAdventSharedThrottlerGuard)
@ApiTags(MinApp.MinAdvent)
export class MinAdventSharedController {
  constructor(private readonly calendarService: MinAdventCalendarService) {}

  @Get(':token/doors/:day')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  @ApiOperation({ operationId: 'getMinAdventSharedDoor' })
  @API_200({ type: MinAdventSharedDoorContentDto })
  @API_400()
  @API_429()
  @API_404()
  @API_409()
  @API_500()
  public async getDoor(
    @Param('token') token: string,
    @Param('day', ParseIntPipe) day: number,
  ): Promise<MinAdventSharedDoorContentDto> {
    const door = await this.calendarService.getSharedDoor(token, day);
    if (!door) {
      throw new NotFoundException({
        code: 'SHARED_CALENDAR_UNAVAILABLE',
        message: 'Dieser Adventskalender ist nicht verfügbar.',
      });
    }
    return door;
  }

  @Get(':token')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  @ApiOperation({ operationId: 'getMinAdventSharedCalendar' })
  @API_200({ type: MinAdventSharedCalendarDto })
  @API_429()
  @API_404()
  @API_500()
  public async get(@Param('token') token: string): Promise<MinAdventSharedCalendarDto> {
    const calendar = await this.calendarService.getSharedCalendar(token);
    if (!calendar) {
      throw new NotFoundException({
        code: 'SHARED_CALENDAR_UNAVAILABLE',
        message: 'Dieser Adventskalender ist nicht verfügbar.',
      });
    }
    return calendar;
  }

  @Put(':token/doors/:day')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  @ApiOperation({ operationId: 'openMinAdventSharedDoor' })
  @API_200({ type: MinAdventSharedDoorOpenResponseDto })
  @API_400()
  @API_429()
  @API_404()
  @API_409()
  @API_500()
  public async openDoor(
    @Param('token') token: string,
    @Param('day', ParseIntPipe) day: number,
    @Body() input: MinAdventSharedDoorOpenDto,
  ): Promise<MinAdventSharedDoorOpenResponseDto> {
    const door = await this.calendarService.openSharedDoor(token, day, input);
    if (!door) {
      throw new NotFoundException({
        code: 'SHARED_CALENDAR_UNAVAILABLE',
        message: 'Dieser Adventskalender ist nicht verfügbar.',
      });
    }
    return door;
  }

  @Put(':token/doors/:day/reaction')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @Header('Referrer-Policy', 'no-referrer')
  @ApiOperation({ operationId: 'updateMinAdventSharedDoorReaction' })
  @API_200({ type: MinAdventSharedDoorReactionUpdateResponseDto })
  @API_400()
  @API_429()
  @API_404()
  @API_409()
  @API_500()
  public async updateDoorReaction(
    @Param('token') token: string,
    @Param('day', ParseIntPipe) day: number,
    @Body() input: MinAdventSharedDoorReactionUpdateDto,
  ): Promise<MinAdventSharedDoorReactionUpdateResponseDto> {
    const result = await this.calendarService.updateSharedDoorReaction(token, day, input);
    if (!result) {
      throw new NotFoundException({
        code: 'SHARED_CALENDAR_UNAVAILABLE',
        message: 'Dieser Adventskalender ist nicht verfügbar.',
      });
    }
    return result;
  }
}
