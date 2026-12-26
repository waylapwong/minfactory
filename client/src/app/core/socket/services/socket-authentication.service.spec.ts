import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Socket } from 'ngx-socket-io';
import { AUTHENTICATION_SERVICE_MOCK } from '../../authentication/mocks/authentication.service.mock';
import { AuthenticationService } from '../../authentication/services/authentication.service';
import { ROUTING_SERVICE_MOCK } from '../../routing/mocks/routing.service.mock';
import { RoutingService } from '../../routing/services/routing.service';
import { SOCKET_CLIENT_MOCK, resetSocketClientMock } from '../mocks/socket.client.mock';
import { SocketAuthenticationCommand } from '../enums/socket-authentication-command.enum';
import { SocketAuthenticationService } from './socket-authentication.service';

describe('SocketAuthenticationService', () => {
  let service: SocketAuthenticationService;

  beforeEach(() => {
    resetSocketClientMock();
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockReset().mockResolvedValue('initial-token');
    AUTHENTICATION_SERVICE_MOCK.emitIdTokenChange(null);
    vi.clearAllMocks();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthenticationService, useValue: AUTHENTICATION_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    });
    service = TestBed.inject(SocketAuthenticationService);
  });

  it('should include the current Firebase token in the connection handshake', async () => {
    await service.connect(SOCKET_CLIENT_MOCK as unknown as Socket, false);

    expect(SOCKET_CLIENT_MOCK.ioSocket.auth).toEqual({ token: 'initial-token' });
    expect(SOCKET_CLIENT_MOCK.connect).toHaveBeenCalledOnce();
  });

  it('should not open a socket when token loading is aborted', async () => {
    let resolveIdToken: (idToken: string | null) => void = () => undefined;
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveIdToken = resolve;
      }),
    );
    const abortController = new AbortController();
    const connection = service.connect(SOCKET_CLIENT_MOCK as unknown as Socket, false, abortController.signal);

    abortController.abort();
    resolveIdToken('late-token');
    await connection;

    expect(SOCKET_CLIENT_MOCK.connect).not.toHaveBeenCalled();
    expect(SOCKET_CLIENT_MOCK.on).not.toHaveBeenCalled();
  });

  it('should update an existing connection when the Firebase token changes', async () => {
    await service.connect(SOCKET_CLIENT_MOCK as unknown as Socket, false);
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue('refreshed-token');

    AUTHENTICATION_SERVICE_MOCK.emitIdTokenChange(null);

    await vi.waitFor(() => {
      expect(SOCKET_CLIENT_MOCK.ioSocket.emitWithAck).toHaveBeenCalledWith(
        SocketAuthenticationCommand.Update,
        expect.objectContaining({ idToken: 'refreshed-token' }),
      );
    });
    expect(SOCKET_CLIENT_MOCK.disconnect).not.toHaveBeenCalled();
  });

  it('should keep a guest-capable connection when the user signs out', async () => {
    await service.connect(SOCKET_CLIENT_MOCK as unknown as Socket, false);
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue(null);

    AUTHENTICATION_SERVICE_MOCK.emitIdTokenChange(null);

    await vi.waitFor(() => {
      expect(SOCKET_CLIENT_MOCK.ioSocket.emitWithAck).toHaveBeenCalledWith(
        SocketAuthenticationCommand.Update,
        expect.objectContaining({ idToken: null }),
      );
    });
    expect(SOCKET_CLIENT_MOCK.disconnect).not.toHaveBeenCalled();
  });

  it('should disconnect and navigate away when the server rejects an access update', async () => {
    await service.connect(SOCKET_CLIENT_MOCK as unknown as Socket, true);
    SOCKET_CLIENT_MOCK.ioSocket.emitWithAck.mockResolvedValue({
      success: false,
      error: { code: 'FORBIDDEN', execution: 'not-executed' },
    });
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue(null);

    AUTHENTICATION_SERVICE_MOCK.emitIdTokenChange(null);

    await vi.waitFor(() => {
      expect(SOCKET_CLIENT_MOCK.disconnect).toHaveBeenCalledOnce();
    });
    expect(ROUTING_SERVICE_MOCK.navigateToHomePage).toHaveBeenCalledOnce();
  });

  it('should not establish an account-bound connection without a token', async () => {
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue(null);

    await service.connect(SOCKET_CLIENT_MOCK as unknown as Socket, true);

    expect(SOCKET_CLIENT_MOCK.connect).not.toHaveBeenCalled();
    expect(ROUTING_SERVICE_MOCK.navigateToLogin).toHaveBeenCalledOnce();
  });
});
