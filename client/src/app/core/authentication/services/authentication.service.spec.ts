import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Auth as FirebaseAuth, User as FirebaseUser } from '@angular/fire/auth';
import { FIREBASE_AUTH_MOCK } from '../mocks/firebase-auth.mock';
import { AuthenticationService } from './authentication.service';

describe('AuthenticationService', () => {
  let service: AuthenticationService;

  beforeEach(() => {
    FIREBASE_AUTH_MOCK.currentUser = null;
    FIREBASE_AUTH_MOCK.onAuthStateChanged.mockClear();
    FIREBASE_AUTH_MOCK.signOut.mockClear();

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        { provide: FirebaseAuth, useValue: FIREBASE_AUTH_MOCK as unknown as FirebaseAuth },
      ],
    });

    service = TestBed.inject(AuthenticationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should update auth signals when auth state changes', () => {
    const currentUser = {
      getIdToken: vi.fn().mockName('getIdToken').mockResolvedValue('firebase-token'),
    } as unknown as FirebaseUser;

    FIREBASE_AUTH_MOCK.emitAuthStateChanged(currentUser);

    expect(service.currentUser()).toBe(currentUser);
    expect(service.isAuthenticated()).toBe(true);
  });

  it('should return null when no current user exists', async () => {
    FIREBASE_AUTH_MOCK.emitAuthStateChanged(null);

    await expect(service.getIdToken()).resolves.toEqual(null);
  });

  it('should return the firebase id token of the current user', async () => {
    const getIdToken = vi.fn().mockName('getIdToken').mockResolvedValue('firebase-token');
    FIREBASE_AUTH_MOCK.currentUser = { getIdToken } as unknown as FirebaseUser;
    FIREBASE_AUTH_MOCK.emitAuthStateChanged(FIREBASE_AUTH_MOCK.currentUser);

    await expect(service.getIdToken(true)).resolves.toEqual('firebase-token');
    expect(getIdToken).toHaveBeenCalledTimes(1);
    expect(getIdToken).toHaveBeenCalledWith(true);
  });

  it('should sign out through firebase auth', async () => {
    await service.signOut();

    expect(FIREBASE_AUTH_MOCK.signOut).toHaveBeenCalledTimes(1);

    expect(FIREBASE_AUTH_MOCK.signOut).toHaveBeenCalledWith();
  });
});
