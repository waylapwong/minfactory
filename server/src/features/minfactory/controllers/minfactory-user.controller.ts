import { AuthorizationGuard, Can } from '@nestjs/authorization';
import { Controller, Delete, Get, Headers, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { User } from '../../../core/authentication/decorators/user.decorator.js';
import { FirebaseGuard } from '../../../core/authentication/guards/firebase.guard.js';
import { UserRolePolicy } from '../../../core/authorization/policies/user-role.policy.js';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { API_200 } from '../../../shared/decorators/api-200.decorator.js';
import { API_201 } from '../../../shared/decorators/api-201.decorator.js';
import { API_204 } from '../../../shared/decorators/api-204.decorator.js';
import { API_400 } from '../../../shared/decorators/api-400.decorator.js';
import { API_401 } from '../../../shared/decorators/api-401.decorator.js';
import { API_404 } from '../../../shared/decorators/api-404.decorator.js';
import { API_409 } from '../../../shared/decorators/api-409.decorator.js';
import { API_500 } from '../../../shared/decorators/api-500.decorator.js';
import { API_HEADER_REQUEST_ID } from '../../../shared/decorators/api-request-id.decorator.js';
import { MinApp } from '../../../shared/enums/minapp.enum.js';
import { AllowWithoutAccount } from '../../../core/authorization/decorators/allow-unregistered-user.decorator.js';
import { MinFactoryUserGuard } from '../guards/minfactory-user.guard.js';
import { MinFactoryUser } from '../models/domains/minfactory-user.js';
import { MinFactoryUserDto } from '../models/dtos/minfactory-user.dto.js';
import { MinFactoryUserService } from '../services/minfactory-user.service.js';

@Controller('minfactory/users')
@ApiTags(MinApp.MinFactory)
@UseGuards(FirebaseGuard, MinFactoryUserGuard, AuthorizationGuard)
@Can(UserRolePolicy, 'isUser')
export class MinFactoryUserController {
  private readonly logger: LoggerService = new LoggerService(MinFactoryUserController.name);

  constructor(private readonly userService: MinFactoryUserService) {}

  @Delete('me')
  @HttpCode(204)
  @ApiOperation({ operationId: 'deleteMinFactoryUserMe' })
  @API_HEADER_REQUEST_ID()
  @API_204()
  @API_400()
  @API_401()
  @API_404()
  @API_500()
  public async deleteMe(@User() user: MinFactoryUser, @Headers('X-Request-Id') requestId: string): Promise<void> {
    this.logger.debug(`START deleteMe(userId: ${user.id})`, requestId);
    await this.userService.deleteMe(user, requestId);
    this.logger.debug(`END deleteMe(...)`, requestId);
  }

  @Get('me')
  @HttpCode(200)
  @ApiOperation({ operationId: 'getMinFactoryUserMe' })
  @API_HEADER_REQUEST_ID()
  @API_200({ type: MinFactoryUserDto })
  @API_400()
  @API_401()
  @API_404()
  @API_500()
  public getMe(@User() user: MinFactoryUser, @Headers('X-Request-Id') requestId: string): MinFactoryUserDto {
    this.logger.debug(`START getMe(userId: ${user.id})`, requestId);
    const response: MinFactoryUserDto = this.userService.getMe(user);
    this.logger.debug(`END getMe(...)`, requestId);
    return response;
  }

  @Post()
  @HttpCode(201)
  @ApiOperation({ operationId: 'createMinFactoryUser' })
  @AllowWithoutAccount()
  @API_HEADER_REQUEST_ID()
  @API_201({ type: MinFactoryUserDto })
  @API_400()
  @API_401()
  @API_409()
  @API_500()
  public async create(
    @User() user: MinFactoryUser,
    @Headers('X-Request-Id') requestId: string,
  ): Promise<MinFactoryUserDto> {
    this.logger.debug(`START create(userId: ${user.id})`, requestId);
    const response: MinFactoryUserDto = await this.userService.createUser(user, requestId);
    this.logger.debug(`END create(...)`, requestId);
    return response;
  }
}
