import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Socket } from 'socket.io';
import { SKIP_SOCKET_AUTHENTICATION } from '../../../core/socket/decorators/skip-socket-authentication.decorator.js';
import { MinPokerSocket } from '../models/minpoker-socket-data.js';
import { MinPokerSocketAuthenticationService } from '../services/minpoker-socket-authentication.service.js';

@Injectable()
export class MinPokerSocketAuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authenticationService: MinPokerSocketAuthenticationService,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const skipAuthentication: boolean = this.reflector.getAllAndOverride<boolean>(SKIP_SOCKET_AUTHENTICATION, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipAuthentication) {
      return true;
    }

    const socket: MinPokerSocket = context.switchToWs().getClient<Socket>() as MinPokerSocket;
    try {
      await this.authenticationService.authorizeSocket(socket);
      return true;
    } catch (error: unknown) {
      setTimeout(() => {
        socket.disconnect(true);
      }, 0);
      throw error;
    }
  }
}
