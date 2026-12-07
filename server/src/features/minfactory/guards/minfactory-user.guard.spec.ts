import type { Mocked } from 'vitest';
import { ExecutionContext, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ALLOW_WITHOUT_ACCOUNT } from '../../../core/authorization/decorators/allow-unregistered-user.decorator.js';
import { UserRole } from '../../../core/authorization/enums/user-role.enum.js';
import { MINFACTORY_USER_SERVICE_MOCK } from '../mocks/minfactory-user.service.mock.js';
import { MinFactoryUser } from '../models/domains/minfactory-user.js';
import { MinFactoryUserService } from '../services/minfactory-user.service.js';
import { MinFactoryUserGuard } from './minfactory-user.guard.js';

function createExecutionContext(identity?: { email: string; uid: string }): ExecutionContext {
  const request = {
    identity,
    headers: { 'x-request-id': 'test-request-id' },
  };
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

describe('MinFactoryUserGuard', () => {
  let guard: MinFactoryUserGuard;
  let reflector: Mocked<Reflector>;

  beforeEach(() => {
    reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Mocked<Reflector>;
    guard = new MinFactoryUserGuard(reflector, MINFACTORY_USER_SERVICE_MOCK as unknown as MinFactoryUserService);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('loads the domain user once and attaches it to request.user', async () => {
    const user = Object.assign(new MinFactoryUser(), { id: 'user-1', role: UserRole.User });
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockResolvedValue(user);
    const context = createExecutionContext({ email: 'user@example.com', uid: 'firebase-uid' });

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid).toHaveBeenCalledWith('firebase-uid', 'test-request-id');
    expect(context.switchToHttp().getRequest().user).toBe(user);
  });

  it('uses a provisional domain user only on routes allowing registration', async () => {
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockRejectedValue(new NotFoundException('User not found'));
    reflector.getAllAndOverride.mockReturnValue(true);
    const context = createExecutionContext({ email: 'user@example.com', uid: 'firebase-uid' });

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(ALLOW_WITHOUT_ACCOUNT, [
      context.getHandler(),
      context.getClass(),
    ]);
    expect(context.switchToHttp().getRequest().user).toMatchObject({
      email: 'user@example.com',
      firebaseUid: 'firebase-uid',
      role: UserRole.User,
    });
  });

  it('preserves 404 for a valid Firebase identity without a registered user', async () => {
    MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid.mockRejectedValue(new NotFoundException('User not found'));
    const context = createExecutionContext({ email: 'user@example.com', uid: 'firebase-uid' });

    await expect(guard.canActivate(context)).rejects.toThrow(NotFoundException);
  });

  it('returns 401 when no authenticated Firebase identity is present', async () => {
    const context = createExecutionContext();

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
    expect(MINFACTORY_USER_SERVICE_MOCK.findByFirebaseUid).not.toHaveBeenCalled();
  });
});
