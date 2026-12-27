import { MinFactoryUserDto } from '../../../core/generated';
import { of } from 'rxjs';

const defaultUserDto: MinFactoryUserDto = {
  id: 'user-id-123',
  createdAt: '2026-03-19T10:00:00.000Z',
  email: 'user@example.com',
  role: MinFactoryUserDto.RoleEnum.User,
};

export const MINFACTORY_API_SERVICE_MOCK = {
  createMinFactoryUser: vi.fn().mockName('createMinFactoryUser').mockReturnValue(of(defaultUserDto)),
  deleteMinFactoryUserMe: vi.fn().mockName('deleteMinFactoryUserMe').mockReturnValue(of(undefined)),
  getHealth: vi.fn().mockName('getHealth').mockReturnValue(of(undefined)),
  getMinFactoryUserMe: vi.fn().mockName('getMinFactoryUserMe').mockReturnValue(of(defaultUserDto)),
};
