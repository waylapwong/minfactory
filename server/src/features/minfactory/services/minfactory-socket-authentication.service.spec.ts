import { ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Socket } from 'socket.io';
import { AuthenticationService } from '../../../core/authentication/services/authentication.service.js';
import { AUTHENTICATION_SERVICE_MOCK } from '../../../core/authentication/mocks/authentication.service.mock.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { UserRolePolicy } from '../../../core/authorization/policies/user-role.policy.js';
import { SOCKET_MOCK } from '../../../core/socket/mocks/socket.mock.js';
import { MinFactoryUser } from '../models/domains/minfactory-user.js';
import { MINFACTORY_USER_SERVICE_MOCK } from '../mocks/minfactory-user.service.mock.js';
import { MinFactoryUserService } from './minfactory-user.service.js';
import { MinFactorySocketAuthenticationService } from './minfactory-socket-authentication.service.js';

describe('MinFactorySocketAuthenticationService', () => {
  let service: MinFactorySocketAuthenticationService;
  let socket: Socket;

  beforeEach(() => {
    vi.clearAllMocks();
    AUTHENTICATION_SERVICE_MOCK.verifyIdToken.mockReset();
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockReset();
    SOCKET_MOCK.data = {};
    SOCKET_MOCK.handshake.auth = {};
    SOCKET_MOCK.disconnect.mockClear();
    service = new MinFactorySocketAuthenticationService(
      AUTHENTICATION_SERVICE_MOCK as unknown as AuthenticationService,
      MINFACTORY_USER_SERVICE_MOCK as unknown as MinFactoryUserService,
      new UserRolePolicy(),
    );
    socket = SOCKET_MOCK as unknown as Socket;
  });

  it('should allow a guest context when the minApp permits guest access', async () => {
    await expect(service.initializeSocket(socket, UserRole.Guest)).resolves.toBeNull();

    expect(socket.data.minFactoryAuthentication).toEqual({ idToken: null });
  });

  it('should validate the current ID token and preserve the participant identity on update', async () => {
    const user = Object.assign(new MinFactoryUser(), { id: 'user-id', role: UserRole.User });
    SOCKET_MOCK.data.playerId = 'participant-id';
    SOCKET_MOCK.handshake.auth = { token: 'initial-token' };
    AUTHENTICATION_SERVICE_MOCK.verifyIdToken.mockResolvedValue({ uid: 'firebase-uid', email: 'user@example.com' });
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockResolvedValue(user);

    await service.initializeSocket(socket, UserRole.User);
    await service.updateContext(socket, 'refreshed-token', UserRole.User);

    expect(AUTHENTICATION_SERVICE_MOCK.verifyIdToken).toHaveBeenNthCalledWith(2, 'refreshed-token', true);
    expect(socket.data.playerId).toBe('participant-id');
    expect(socket.data.minFactoryAuthentication).toEqual({ idToken: 'refreshed-token' });
  });

  it('should block an authentication update that changes the expected user identity', async () => {
    const user = Object.assign(new MinFactoryUser(), { id: 'user-b', role: UserRole.User });
    SOCKET_MOCK.data.playerId = 'user-a';
    AUTHENTICATION_SERVICE_MOCK.verifyIdToken.mockResolvedValue({ uid: 'firebase-uid-b', email: 'b@example.com' });
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockResolvedValue(user);

    await expect(service.updateContext(socket, 'user-b-token', UserRole.User, 'user-a')).rejects.toBeInstanceOf(
      ForbiddenException,
    );

    expect(socket.data.playerId).toBe('user-a');
    expect(socket.data.minFactoryAuthentication).toEqual({ blocked: true, idToken: null });
  });

  it('should wait for a pending authentication update through a fetched socket reference', async () => {
    const user = Object.assign(new MinFactoryUser(), { id: 'user-id', role: UserRole.User });
    let resolveTokenValidation: ((value: { uid: string; email: string }) => void) | undefined;
    AUTHENTICATION_SERVICE_MOCK.verifyIdToken
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveTokenValidation = resolve;
          }),
      )
      .mockResolvedValue({ uid: 'firebase-uid', email: 'user@example.com' });
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockResolvedValue(user);

    const update: Promise<MinFactoryUser | null> = service.updateContext(socket, 'refreshed-token', UserRole.User);
    const fetchedSocket: Pick<Socket, 'id' | 'data'> = { id: socket.id, data: socket.data };
    const authorization: Promise<MinFactoryUser | null> = service.authorizeSocket(fetchedSocket, UserRole.User);

    await Promise.resolve();
    expect(resolveTokenValidation).toBeDefined();
    expect(AUTHENTICATION_SERVICE_MOCK.verifyIdToken).toHaveBeenCalledTimes(1);

    resolveTokenValidation?.({ uid: 'firebase-uid', email: 'user@example.com' });

    await expect(update).resolves.toBe(user);
    await expect(authorization).resolves.toBe(user);
    expect(AUTHENTICATION_SERVICE_MOCK.verifyIdToken).toHaveBeenCalledTimes(2);
  });

  it('should reject a token that cannot be verified', async () => {
    SOCKET_MOCK.handshake.auth = { token: 'invalid-token' };
    AUTHENTICATION_SERVICE_MOCK.verifyIdToken.mockRejectedValue(new Error('revoked'));

    await expect(service.initializeSocket(socket, UserRole.Guest)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('should reject a user whose current role no longer satisfies the required access', async () => {
    const guest = Object.assign(new MinFactoryUser(), { id: 'user-id', role: UserRole.Guest });
    AUTHENTICATION_SERVICE_MOCK.verifyIdToken.mockResolvedValue({ uid: 'firebase-uid', email: 'user@example.com' });
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockResolvedValue(guest);

    await expect(service.updateContext(socket, 'current-token', UserRole.User)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(socket.data.minFactoryAuthentication).toEqual({ blocked: true, idToken: null });
    await expect(service.authorizeSocket(socket, UserRole.Guest)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('should treat a missing account as guest access only', async () => {
    AUTHENTICATION_SERVICE_MOCK.verifyIdToken.mockResolvedValue({ uid: 'firebase-uid', email: 'user@example.com' });
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockRejectedValue(new NotFoundException());

    await expect(service.updateContext(socket, 'current-token', UserRole.Guest)).resolves.toBeNull();
    await expect(service.authorizeSocket(socket, UserRole.User)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
