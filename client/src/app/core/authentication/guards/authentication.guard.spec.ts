import type { Mock } from 'vitest';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ROUTING_SERVICE_MOCK } from '../../routing/mocks/routing.service.mock';
import { RoutingService } from '../../routing/services/routing.service';
import { AUTHENTICATION_SERVICE_MOCK } from '../mocks/authentication.service.mock';
import { AuthenticationService } from '../services/authentication.service';
import { authenticationGuard } from './authentication.guard';

describe('authenticationGuard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: AuthenticationService, useValue: AUTHENTICATION_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    });
  });

  afterEach(() => {
    ROUTING_SERVICE_MOCK.navigateToLogin.mockClear();
    (AUTHENTICATION_SERVICE_MOCK.getIdToken as Mock).mockClear();
  });

  it('should allow route when user is authenticated', async () => {
    (AUTHENTICATION_SERVICE_MOCK.getIdToken as Mock).mockResolvedValue('token');

    const result = await TestBed.runInInjectionContext(() => authenticationGuard({} as never, {} as never));

    expect(result).toBe(true);
  });

  it('should navigate to login when user is not authenticated', async () => {
    (AUTHENTICATION_SERVICE_MOCK.getIdToken as Mock).mockResolvedValue(null);

    const result = await TestBed.runInInjectionContext(() => authenticationGuard({} as never, {} as never));

    expect(result).toBe(false);
    expect(ROUTING_SERVICE_MOCK.navigateToLogin).toHaveBeenCalled();
  });
});
