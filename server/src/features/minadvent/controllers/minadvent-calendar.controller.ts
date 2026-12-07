import { AuthorizationGuard, Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { User } from '../../../core/authentication/decorators/user.decorator.js';
import { FirebaseGuard } from '../../../core/authentication/guards/firebase.guard.js';
import { UserRolePolicy } from '../../../core/authorization/policies/user-role.policy.js';
import { API_200 } from '../../../shared/decorators/api-200.decorator.js';
import { API_201 } from '../../../shared/decorators/api-201.decorator.js';
import { API_204 } from '../../../shared/decorators/api-204.decorator.js';
import { API_400 } from '../../../shared/decorators/api-400.decorator.js';
import { API_401 } from '../../../shared/decorators/api-401.decorator.js';
import { API_403 } from '../../../shared/decorators/api-403.decorator.js';
import { API_404 } from '../../../shared/decorators/api-404.decorator.js';
import { API_409 } from '../../../shared/decorators/api-409.decorator.js';
import { API_500 } from '../../../shared/decorators/api-500.decorator.js';
import { API_PARAM_ID } from '../../../shared/decorators/api-param-id.decorator.js';
import { MinApp } from '../../../shared/enums/minapp.enum.js';
import { MinFactoryUserGuard } from '../../minfactory/guards/minfactory-user.guard.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { MinAdventCalendarCreateDto } from '../models/dtos/minadvent-calendar-create.dto.js';
import { MinAdventCalendarUpdateDto } from '../models/dtos/minadvent-calendar-update.dto.js';
import { MinAdventCalendarDto } from '../models/dtos/minadvent-calendar.dto.js';
import { MinAdventDoorUpdateDto } from '../models/dtos/minadvent-door-update.dto.js';
import { MinAdventDoorUpdateResponseDto } from '../models/dtos/minadvent-door-update-response.dto.js';
import { MinAdventCalendarService } from '../services/minadvent-calendar.service.js';
import { MinAdventSharingUpdateDto } from '../models/dtos/minadvent-sharing-update.dto.js';
import { MinAdventSharingResponseDto } from '../models/dtos/minadvent-sharing-response.dto.js';
import { MinAdventTokenRotationDto } from '../models/dtos/minadvent-token-rotation.dto.js';
import { MinAdventDoorStatusUpdateDto } from '../models/dtos/minadvent-door-status-update.dto.js';
import { MinAdventCalendarDeleteDto } from '../models/dtos/minadvent-calendar-delete.dto.js';
import { MinAdventCalendarStatusUpdateDto } from '../models/dtos/minadvent-calendar-status-update.dto.js';

@Controller('minadvent/calendars')
@ApiTags(MinApp.MinAdvent)
@UseGuards(FirebaseGuard, MinFactoryUserGuard, AuthorizationGuard)
@Can(UserRolePolicy, 'isUser')
export class MinAdventCalendarController {
  constructor(private readonly calendarService: MinAdventCalendarService) {}

  @Get()
  @HttpCode(200)
  @ApiOperation({ operationId: 'getMinAdventCalendars' })
  @API_200({ type: MinAdventCalendarDto, isArray: true })
  @API_400()
  @API_401()
  @API_500()
  public list(@User() user: MinFactoryUser): Promise<MinAdventCalendarDto[]> {
    return this.calendarService.list(user);
  }

  @Get(':id')
  @HttpCode(200)
  @ApiOperation({ operationId: 'getMinAdventCalendar' })
  @API_PARAM_ID()
  @API_200({ type: MinAdventCalendarDto })
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_500()
  public get(@User() user: MinFactoryUser, @Param('id', ParseUUIDPipe) id: string): Promise<MinAdventCalendarDto> {
    return this.calendarService.get(user, id);
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ operationId: 'createMinAdventCalendar' })
  @API_201({ type: MinAdventCalendarDto })
  @API_400()
  @API_401()
  @API_500()
  public create(
    @User() user: MinFactoryUser,
    @Body() input: MinAdventCalendarCreateDto,
  ): Promise<MinAdventCalendarDto> {
    return this.calendarService.create(user, input);
  }

  @Put(':id')
  @HttpCode(200)
  @ApiOperation({ operationId: 'updateMinAdventCalendar' })
  @API_PARAM_ID()
  @API_200({ type: MinAdventCalendarDto })
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_409()
  @API_500()
  public update(
    @User() user: MinFactoryUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: MinAdventCalendarUpdateDto,
  ): Promise<MinAdventCalendarDto> {
    return this.calendarService.update(user, id, input);
  }

  @Put(':id/status')
  @HttpCode(200)
  @ApiOperation({ operationId: 'updateMinAdventCalendarStatus' })
  @API_PARAM_ID()
  @API_200({ type: MinAdventCalendarDto })
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_409()
  @API_500()
  public updateStatus(
    @User() user: MinFactoryUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: MinAdventCalendarStatusUpdateDto,
  ): Promise<MinAdventCalendarDto> {
    return this.calendarService.updateStatus(user, id, input);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ operationId: 'deleteMinAdventCalendar' })
  @API_PARAM_ID()
  @API_204()
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_409()
  @API_500()
  public async delete(
    @User() user: MinFactoryUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: MinAdventCalendarDeleteDto,
  ): Promise<void> {
    await this.calendarService.delete(user, id, input);
  }

  @Put(':id/doors/:day')
  @HttpCode(200)
  @ApiOperation({ operationId: 'updateMinAdventDoor' })
  @API_PARAM_ID()
  @API_200({ type: MinAdventDoorUpdateResponseDto })
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_409()
  @API_500()
  public updateDoor(
    @User() user: MinFactoryUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('day', ParseIntPipe) day: number,
    @Body() input: MinAdventDoorUpdateDto,
  ): Promise<MinAdventDoorUpdateResponseDto> {
    return this.calendarService.updateDoor(user, id, day, input);
  }

  @Put(':id/doors/:day/status')
  @HttpCode(200)
  @ApiOperation({ operationId: 'updateMinAdventDoorStatus' })
  @API_PARAM_ID()
  @API_200({ type: MinAdventDoorUpdateResponseDto })
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_409()
  @API_500()
  public updateDoorStatus(
    @User() user: MinFactoryUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('day', ParseIntPipe) day: number,
    @Body() input: MinAdventDoorStatusUpdateDto,
  ): Promise<MinAdventDoorUpdateResponseDto> {
    return this.calendarService.updateDoorStatus(user, id, day, input);
  }

  @Get(':id/sharing')
  @HttpCode(200)
  @ApiOperation({ operationId: 'getMinAdventSharing' })
  @API_PARAM_ID()
  @API_200({ type: MinAdventSharingResponseDto })
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_500()
  public getSharing(
    @User() user: MinFactoryUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<MinAdventSharingResponseDto> {
    return this.calendarService.getSharing(user, id);
  }

  @Put(':id/sharing')
  @HttpCode(200)
  @ApiOperation({ operationId: 'updateMinAdventSharing' })
  @API_PARAM_ID()
  @API_200({ type: MinAdventSharingResponseDto })
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_409()
  @API_500()
  public updateSharing(
    @User() user: MinFactoryUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: MinAdventSharingUpdateDto,
  ): Promise<MinAdventSharingResponseDto> {
    return this.calendarService.updateSharing(user, id, input);
  }

  @Put(':id/sharing/token')
  @HttpCode(200)
  @ApiOperation({ operationId: 'rotateMinAdventSharingToken' })
  @API_PARAM_ID()
  @API_200({ type: MinAdventSharingResponseDto })
  @API_400()
  @API_401()
  @API_403()
  @API_404()
  @API_409()
  @API_500()
  public rotateSharingToken(
    @User() user: MinFactoryUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: MinAdventTokenRotationDto,
  ): Promise<MinAdventSharingResponseDto> {
    return this.calendarService.rotateSharingToken(user, id, input);
  }
}
