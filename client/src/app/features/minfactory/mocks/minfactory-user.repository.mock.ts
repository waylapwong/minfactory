import { MinFactoryUserDto } from '../../../core/generated';

export const MINFACTORY_USER_REPOSITORY_MOCK = {
  create: vi
    .fn()
    .mockName('create')
    .mockImplementation(
      async () =>
        ({
          createdAt: '2026-03-19T10:00:00.000Z',
          email: 'user@example.com',
          role: MinFactoryUserDto.RoleEnum.User,
        }) as MinFactoryUserDto,
    ),
  get: vi
    .fn()
    .mockName('get')
    .mockImplementation(
      async () =>
        ({
          createdAt: '2026-03-19T10:00:00.000Z',
          email: 'user@example.com',
          role: MinFactoryUserDto.RoleEnum.User,
        }) as MinFactoryUserDto,
    ),
  delete: vi.fn().mockName('delete').mockResolvedValue(undefined),
};
