import { Controller, Headers, HttpCode, Post, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { API_204 } from '../../../shared/decorators/api-204.decorator.js';
import { API_400 } from '../../../shared/decorators/api-400.decorator.js';
import { API_403 } from '../../../shared/decorators/api-403.decorator.js';
import { API_500 } from '../../../shared/decorators/api-500.decorator.js';
import { API_HEADER_REQUEST_ID } from '../../../shared/decorators/api-request-id.decorator.js';
import { MinApp } from '../../../shared/enums/minapp.enum.js';
import { MinFactoryOriginPolicy } from '../../../shared/policies/minfactory-origin.policy.js';
import { MinPokerOriginPolicy } from '../policies/minpoker-origin.policy.js';
import {
  MINPOKER_GUEST_COOKIE_NAME,
  MinPokerGuestCredentialRepository,
} from '../repositories/minpoker-guest-credential.repository.js';

@Controller('minpoker/guest-session')
@ApiTags(MinApp.MinPoker)
export class MinPokerGuestSessionController {
  private readonly logger: LoggerService = new LoggerService(MinPokerGuestSessionController.name);

  constructor(private readonly credentialRepository: MinPokerGuestCredentialRepository) {}

  @Post()
  @HttpCode(204)
  @ApiOperation({ operationId: 'createMinPokerGuestSession' })
  @API_HEADER_REQUEST_ID()
  @API_204()
  @API_400()
  @API_403()
  @API_500()
  public async create(
    @Headers('Origin') origin: string | undefined,
    @Headers('X-Request-Id') requestId: string,
    @Headers('Cookie') cookieHeader: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    MinFactoryOriginPolicy.assertAllowed(origin);
    this.logger.debug('START create()', requestId);
    const existingToken: string | null = MinPokerGuestCredentialRepository.readCookieToken(cookieHeader);
    if (existingToken && (await this.credentialRepository.findActive(existingToken))) {
      this.logger.debug('END create(existing guest session)', requestId);
      return;
    }

    const credential: { credentialId: string; token: string } = await this.credentialRepository.create();
    response.cookie(MINPOKER_GUEST_COOKIE_NAME, credential.token, {
      httpOnly: true,
      path: '/',
      sameSite: MinPokerOriginPolicy.getCookieSameSite(),
      secure: true,
    });
    this.logger.debug('END create(new guest session)', requestId);
  }
}
