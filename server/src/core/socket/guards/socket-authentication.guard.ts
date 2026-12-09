import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Socket } from 'socket.io';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinFactorySocketAuthenticationService } from '../../../features/minfactory/services/minfactory-socket-authentication.service.js';
import { Namespace } from '../../../shared/enums/namespace.enum.js';
import { SKIP_SOCKET_AUTHENTICATION } from '../decorators/skip-socket-authentication.decorator.js';

@Injectable()
export class SocketAuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authenticationService: MinFactorySocketAuthenticationService,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const skipAuthentication: boolean = this.reflector.getAllAndOverride<boolean>(SKIP_SOCKET_AUTHENTICATION, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipAuthentication) {
      return true;
    }

    const socket: Socket = context.switchToWs().getClient<Socket>();
    const requiredRole: UserRole = this.getRequiredRole(socket);
    try {
      await this.authenticationService.authorizeSocket(socket, requiredRole);
      return true;
    } catch (error: unknown) {
      setTimeout(() => {
        socket.disconnect(true);
      }, 0);
      throw error;
    }
  }

  private getRequiredRole(socket: Socket): UserRole {
    if (socket.nsp.name === `/${Namespace.MinPoker}`) {
      return UserRole.User;
    }
    if (socket.nsp.name === `/${Namespace.MinRps}`) {
      return UserRole.Guest;
    }
    throw new UnauthorizedException('Unsupported socket namespace');
  }
}
