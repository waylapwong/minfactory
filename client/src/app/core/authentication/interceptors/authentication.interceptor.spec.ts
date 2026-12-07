import {
  HTTP_INTERCEPTORS,
  HttpClient,
  HttpHeaders,
  provideHttpClient,
  withInterceptorsFromDi,
  withXhr,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ENVIRONMENT } from '../../../../environments/environment';
import { AUTHENTICATION_SERVICE_MOCK } from '../mocks/authentication.service.mock';
import { AuthenticationService } from '../services/authentication.service';
import { AuthenticationInterceptor } from './authentication.interceptor';

describe('AuthenticationInterceptor', () => {
  let httpClient: HttpClient;
  let httpTestingController: HttpTestingController;

  beforeEach(() => {
    AUTHENTICATION_SERVICE_MOCK.setCurrentUser(null);
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockClear();
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue('firebase-token');

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: AuthenticationService, useValue: AUTHENTICATION_SERVICE_MOCK },
        { provide: HTTP_INTERCEPTORS, useClass: AuthenticationInterceptor, multi: true },
      ],
    });

    httpClient = TestBed.inject(HttpClient);
    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('should attach a bearer token to backend requests', async () => {
    const responsePromise = firstValueFrom(httpClient.get(`${ENVIRONMENT.API_BASE_PATH}/minfactory`));

    await Promise.resolve();

    const request = httpTestingController.expectOne(`${ENVIRONMENT.API_BASE_PATH}/minfactory`);

    expect(AUTHENTICATION_SERVICE_MOCK.getIdToken).toHaveBeenCalledTimes(1);

    expect(AUTHENTICATION_SERVICE_MOCK.getIdToken).toHaveBeenCalledWith();
    expect(request.request.headers.get('Authorization')).toBe('Bearer firebase-token');

    request.flush({});
    await responsePromise;
  });

  it('should not attach a header when no firebase token exists', async () => {
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue(null);

    const responsePromise = firstValueFrom(httpClient.get(`${ENVIRONMENT.API_BASE_PATH}/minfactory`));

    await Promise.resolve();

    const request = httpTestingController.expectOne(`${ENVIRONMENT.API_BASE_PATH}/minfactory`);

    expect(request.request.headers.has('Authorization')).toBe(false);

    request.flush({});
    await responsePromise;
  });

  it('should not resolve a token for non-backend requests', async () => {
    const responsePromise = firstValueFrom(httpClient.get('/assets/config.json'));
    const request = httpTestingController.expectOne('/assets/config.json');

    expect(AUTHENTICATION_SERVICE_MOCK.getIdToken).not.toHaveBeenCalled();
    expect(request.request.headers.has('Authorization')).toBe(false);

    request.flush({});
    await responsePromise;
  });

  it('should not overwrite an existing authorization header', async () => {
    const responsePromise = firstValueFrom(
      httpClient.get(`${ENVIRONMENT.API_BASE_PATH}/minfactory`, {
        headers: new HttpHeaders({
          Authorization: 'Bearer existing-token',
        }),
      }),
    );

    const request = httpTestingController.expectOne(`${ENVIRONMENT.API_BASE_PATH}/minfactory`);

    expect(AUTHENTICATION_SERVICE_MOCK.getIdToken).not.toHaveBeenCalled();
    expect(request.request.headers.get('Authorization')).toBe('Bearer existing-token');

    request.flush({});
    await responsePromise;
  });

  it('should proceed without token when getIdToken throws', async () => {
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockRejectedValue(new Error('token error'));

    const responsePromise = firstValueFrom(httpClient.get(`${ENVIRONMENT.API_BASE_PATH}/minfactory`));

    await Promise.resolve();
    await Promise.resolve();

    const request = httpTestingController.expectOne(`${ENVIRONMENT.API_BASE_PATH}/minfactory`);

    expect(request.request.headers.has('Authorization')).toBe(false);

    request.flush({});
    await responsePromise;
  });
});
