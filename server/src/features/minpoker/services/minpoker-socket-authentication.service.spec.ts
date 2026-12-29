import { UnauthorizedException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK } from '../../minfactory/mocks/minfactory-socket-authentication.service.mock.js';
import { MinFactorySocketAuthenticationService } from '../../minfactory/services/minfactory-socket-authentication.service.js';
import { MINPOKER_GUEST_CREDENTIAL_REPOSITORY_MOCK } from '../mocks/minpoker-guest-credential.repository.mock.js';
import { createMinPokerSocketMock } from '../mocks/minpoker-socket.mock.js';
import { MinPokerGuestCredentialEntity } from '../models/entities/minpoker-guest-credential.entity.js';
import {
  MinPokerGuestCredentialRepository,
  MINPOKER_GUEST_COOKIE_NAME,
} from '../repositories/minpoker-guest-credential.repository.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';
import { MINPOKER_ROOM_SYSTEM_MOCK } from '../mocks/minpoker-room.system.mock.js';
import { MinPokerSocketAuthenticationService } from './minpoker-socket-authentication.service.js';

describe('MinPokerSocketAuthenticationService', () => {
  let service: MinPokerSocketAuthenticationService;

  beforeEach(async () => {
    vi.clearAllMocks();
    MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK.authorizeSocket.mockResolvedValue(null);
    MINPOKER_GUEST_CREDENTIAL_REPOSITORY_MOCK.findActive.mockResolvedValue(null);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MinPokerSocketAuthenticationService,
        { provide: MinFactorySocketAuthenticationService, useValue: MINFACTORY_SOCKET_AUTHENTICATION_SERVICE_MOCK },
        { provide: MinPokerGuestCredentialRepository, useValue: MINPOKER_GUEST_CREDENTIAL_REPOSITORY_MOCK },
        { provide: MinPokerRoomSystem, useValue: MINPOKER_ROOM_SYSTEM_MOCK },
      ],
    }).compile();

    service = module.get<MinPokerSocketAuthenticationService>(MinPokerSocketAuthenticationService);
  });

  it('accepts a guest socket only when its session cookie resolves to the bound credential', async () => {
    const socket = createMinPokerSocketMock('guest-socket');
    socket.data.guestCredentialId = 'credential-1';
    socket.handshake.headers.cookie = `${MINPOKER_GUEST_COOKIE_NAME}=secret-token`;
    MINPOKER_GUEST_CREDENTIAL_REPOSITORY_MOCK.findActive.mockResolvedValue(
      Object.assign(new MinPokerGuestCredentialEntity(), { id: 'credential-1' }),
    );

    await expect(service.authorizeSocket(socket as any)).resolves.toBeNull();

    expect(MINPOKER_GUEST_CREDENTIAL_REPOSITORY_MOCK.findActive).toHaveBeenCalledWith('secret-token');
  });

  it('rejects a guest socket when the credential is missing or expired', async () => {
    const socket = createMinPokerSocketMock('guest-socket');
    socket.data.guestCredentialId = 'credential-1';
    delete socket.handshake.headers.cookie;

    await expect(service.authorizeSocket(socket as any)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(MINPOKER_GUEST_CREDENTIAL_REPOSITORY_MOCK.findActive).not.toHaveBeenCalled();
  });
});
