import { MinFactoryUser } from '../models/domains/minfactory-user';

export const MINFACTORY_AUTHENTICATION_SERVICE_MOCK = {
  deleteAccount: vi.fn().mockName('deleteAccount').mockResolvedValue(undefined),
  loginUser: vi
    .fn()
    .mockName('loginUser')
    .mockImplementation(
      async () => new MinFactoryUser({ email: 'user@example.com', createdAt: new Date('2026-03-19T10:00:00.000Z') }),
    ),
  logoutUser: vi.fn().mockName('logoutUser').mockResolvedValue(undefined),
  registerUser: vi
    .fn()
    .mockName('registerUser')
    .mockImplementation(
      async () => new MinFactoryUser({ email: 'user@example.com', createdAt: new Date('2026-03-19T10:00:00.000Z') }),
    ),
};
