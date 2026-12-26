import { ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Socket } from 'socket.io';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { AuthenticationService } from '../../../core/authentication/services/authentication.service.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { UserRolePolicy } from '../../../core/authorization/policies/user-role.policy.js';
import { MinFactoryUser } from '../models/domains/minfactory-user.js';
import { MinFactoryUserService } from './minfactory-user.service.js';

interface MinFactorySocketAuthenticationContext {
  blocked?: boolean;
  idToken: string | null;
}

@Injectable()
export class MinFactorySocketAuthenticationService {
  private readonly logger: LoggerService = new LoggerService(MinFactorySocketAuthenticationService.name);
  private readonly pendingContextUpdates: Map<string, Promise<MinFactoryUser | null>> = new Map<
    string,
    Promise<MinFactoryUser | null>
  >();

  constructor(
    private readonly authenticationService: AuthenticationService,
    private readonly userService: MinFactoryUserService,
    private readonly userRolePolicy: UserRolePolicy,
  ) {}

  public async initializeSocket(socket: Socket, requiredRole: UserRole): Promise<MinFactoryUser | null> {
    const handshakeToken: unknown = socket.handshake.auth?.token;
    if (handshakeToken !== undefined && handshakeToken !== null && typeof handshakeToken !== 'string') {
      throw new UnauthorizedException('Invalid Firebase token');
    }

    return this.updateContext(socket, typeof handshakeToken === 'string' ? handshakeToken : null, requiredRole);
  }

  public async updateContext(
    socket: Socket,
    idToken: string | null,
    requiredRole: UserRole,
    expectedUserId?: string,
  ): Promise<MinFactoryUser | null> {
    const previousUpdate: Promise<MinFactoryUser | null> =
      this.pendingContextUpdates.get(socket.id) ?? Promise.resolve(null);
    const update: Promise<MinFactoryUser | null> = previousUpdate.then(async () => {
      const user: MinFactoryUser | null = await this.resolveUser(idToken);
      this.assertAccess(user, requiredRole);
      if (expectedUserId !== undefined && user?.id !== expectedUserId) {
        throw new ForbiddenException('Socket identity cannot be changed');
      }
      socket.data.minFactoryAuthentication = { idToken } satisfies MinFactorySocketAuthenticationContext;
      return user;
    });
    this.pendingContextUpdates.set(socket.id, update);

    try {
      return await update;
    } catch (error: unknown) {
      socket.data.minFactoryAuthentication = {
        blocked: true,
        idToken: null,
      } satisfies MinFactorySocketAuthenticationContext;
      this.disconnectAfterAcknowledgement(socket);
      throw error;
    } finally {
      if (this.pendingContextUpdates.get(socket.id) === update) {
        this.pendingContextUpdates.delete(socket.id);
      }
    }
  }

  public async authorizeSocket(
    socket: Pick<Socket, 'id' | 'data'>,
    requiredRole: UserRole,
  ): Promise<MinFactoryUser | null> {
    const pendingUpdate: Promise<MinFactoryUser | null> | undefined = this.pendingContextUpdates.get(socket.id);
    if (pendingUpdate) {
      await pendingUpdate;
    }

    const context: unknown = socket.data.minFactoryAuthentication;
    if (
      typeof context !== 'object' ||
      context === null ||
      !('idToken' in context) ||
      ('blocked' in context && context.blocked === true) ||
      (context.idToken !== null && typeof context.idToken !== 'string')
    ) {
      throw new UnauthorizedException('Socket authentication context is unavailable');
    }

    const user: MinFactoryUser | null = await this.resolveUser(context.idToken);
    this.assertAccess(user, requiredRole);
    return user;
  }

  private async resolveUser(idToken: string | null): Promise<MinFactoryUser | null> {
    if (idToken === null) {
      return null;
    }
    if (idToken.length === 0) {
      throw new UnauthorizedException('Invalid Firebase token');
    }

    let uid: string;
    try {
      const decodedIdToken = await this.authenticationService.verifyIdToken(idToken, true);
      if (!decodedIdToken.uid || !decodedIdToken.email) {
        throw new UnauthorizedException('Missing Firebase user identity');
      }
      uid = decodedIdToken.uid;
    } catch (error: unknown) {
      this.logger.warn(
        `Socket Firebase token validation failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      throw new UnauthorizedException('Invalid, expired, or revoked Firebase token');
    }

    try {
      return await this.userService.findByFirebaseUid(uid, '');
    } catch (error: unknown) {
      if (error instanceof NotFoundException) {
        return null;
      }
      throw error;
    }
  }

  private assertAccess(user: MinFactoryUser | null, requiredRole: UserRole): void {
    const hasAccess: boolean =
      requiredRole === UserRole.User ? this.userRolePolicy.isUser(user) : this.userRolePolicy.isGuest(user);
    if (!hasAccess) {
      throw new ForbiddenException('Socket access is no longer permitted');
    }
  }

  private disconnectAfterAcknowledgement(socket: Socket): void {
    setTimeout(() => {
      socket.disconnect(true);
    }, 0);
  }
}
