import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Socket } from 'socket.io';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { MinFactorySocketAuthenticationService } from '../../minfactory/services/minfactory-socket-authentication.service.js';
import { MinPokerGuestCredentialRepository } from '../repositories/minpoker-guest-credential.repository.js';
import { MinPokerSocket } from '../models/minpoker-socket-data.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';

@Injectable()
export class MinPokerSocketAuthenticationService {
  constructor(
    private readonly socketAuthenticationService: MinFactorySocketAuthenticationService,
    private readonly guestCredentialRepository: MinPokerGuestCredentialRepository,
    private readonly roomSystem: MinPokerRoomSystem,
  ) {}

  public async initializeSocket(socket: MinPokerSocket): Promise<MinFactoryUser | null> {
    const user: MinFactoryUser | null = await this.socketAuthenticationService.initializeSocket(socket, UserRole.Guest);
    await this.bindIdentity(socket, user);
    return user;
  }

  public async updateContext(socket: MinPokerSocket, idToken: string | null): Promise<void> {
    const previousPrincipalKey: string | undefined = socket.data.principalKey;
    const hadParticipation: boolean = socket.data.participantId !== undefined;
    const user: MinFactoryUser | null = await this.socketAuthenticationService.updateContext(
      socket,
      idToken,
      UserRole.Guest,
      hadParticipation ? socket.data.accountId : undefined,
    );
    await this.bindIdentity(socket, user);
    if (hadParticipation && socket.data.principalKey !== previousPrincipalKey) {
      socket.disconnect(true);
      throw new ForbiddenException('Leave the game before changing participant identity');
    }
    if (!hadParticipation && socket.data.matchId && socket.data.principalKey !== previousPrincipalKey) {
      this.roomSystem.removePlayerFromRoom(socket, socket.data.matchId);
    }
  }

  public async authorizeSocket(socket: MinPokerSocket): Promise<MinFactoryUser | null> {
    const user: MinFactoryUser | null = await this.socketAuthenticationService.authorizeSocket(socket, UserRole.Guest);
    const cookieToken: string | null = MinPokerGuestCredentialRepository.readCookieToken(
      socket.handshake.headers.cookie,
    );
    const credential = cookieToken ? await this.guestCredentialRepository.findActive(cookieToken) : null;

    if (user) {
      socket.data.guestPrincipalKey = credential ? `guest:${credential.id}` : undefined;
      return user;
    }
    if (!credential || credential.id !== socket.data.guestCredentialId) {
      throw new UnauthorizedException('A valid guest session is required');
    }

    return null;
  }

  private async bindIdentity(socket: MinPokerSocket, user: MinFactoryUser | null): Promise<void> {
    const cookieToken: string | null = MinPokerGuestCredentialRepository.readCookieToken(
      socket.handshake.headers.cookie,
    );
    const credential = cookieToken ? await this.guestCredentialRepository.findActive(cookieToken) : null;
    if (user) {
      socket.data.accountId = user.id;
      socket.data.principalKey = `account:${user.id}`;
      socket.data.guestCredentialId = undefined;
      socket.data.guestPrincipalKey = credential ? `guest:${credential.id}` : undefined;
      return;
    }
    if (!credential) {
      throw new UnauthorizedException('A valid guest session is required');
    }

    socket.data.accountId = undefined;
    socket.data.guestCredentialId = credential.id;
    socket.data.guestPrincipalKey = `guest:${credential.id}`;
    socket.data.principalKey = `guest:${credential.id}`;
  }
}
