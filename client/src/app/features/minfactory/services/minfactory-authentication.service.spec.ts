import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AUTHENTICATION_SERVICE_MOCK } from '../../../core/authentication/mocks/authentication.service.mock';
import { AuthenticationService } from '../../../core/authentication/services/authentication.service';
import { MINFACTORY_USER_REPOSITORY_MOCK } from '../mocks/minfactory-user.repository.mock';
import { MinFactoryUserRepository } from '../repositories/minfactory-user.repository';
import { MinFactoryUserService } from './minfactory-user.service';
import { MinFactoryAuthenticationService } from './minfactory-authentication.service';

describe('MinFactoryAuthenticationService', () => {
  let service: MinFactoryAuthenticationService;

  beforeEach(() => {
    AUTHENTICATION_SERVICE_MOCK.loginWithEmailAndPassword.mockClear();
    AUTHENTICATION_SERVICE_MOCK.loginWithEmailAndPassword.mockResolvedValue(undefined);
    AUTHENTICATION_SERVICE_MOCK.registerWithEmailAndPassword.mockClear();
    AUTHENTICATION_SERVICE_MOCK.registerWithEmailAndPassword.mockResolvedValue(undefined);
    AUTHENTICATION_SERVICE_MOCK.signOut.mockClear();
    AUTHENTICATION_SERVICE_MOCK.signOut.mockResolvedValue(undefined);
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockClear();
    AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue('firebase-token');
    AUTHENTICATION_SERVICE_MOCK.setCurrentUser({ email: 'user@example.com' } as any);

    MINFACTORY_USER_REPOSITORY_MOCK.get.mockClear();
    MINFACTORY_USER_REPOSITORY_MOCK.get.mockImplementation(async () => ({
      createdAt: '2026-03-19T10:00:00.000Z',
      email: 'user@example.com',
    }));
    MINFACTORY_USER_REPOSITORY_MOCK.create.mockClear();
    MINFACTORY_USER_REPOSITORY_MOCK.create.mockImplementation(async () => ({
      createdAt: '2026-03-19T10:00:00.000Z',
      email: 'user@example.com',
    }));
    MINFACTORY_USER_REPOSITORY_MOCK.delete.mockClear();
    MINFACTORY_USER_REPOSITORY_MOCK.delete.mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinFactoryAuthenticationService,
        { provide: AuthenticationService, useValue: AUTHENTICATION_SERVICE_MOCK },
        { provide: MinFactoryUserRepository, useValue: MINFACTORY_USER_REPOSITORY_MOCK },
        MinFactoryUserService,
      ],
    });

    service = TestBed.inject(MinFactoryAuthenticationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('loginUser()', () => {
    it('should login with firebase and then fetch minfactory user', async () => {
      const result = await service.loginUser('user@example.com', 'password123');

      expect(AUTHENTICATION_SERVICE_MOCK.loginWithEmailAndPassword).toHaveBeenCalledWith(
        'user@example.com',
        'password123',
      );
      expect(MINFACTORY_USER_REPOSITORY_MOCK.get).toHaveBeenCalled();
      expect(result.email).toBe('user@example.com');
      expect(result.createdAt).toEqual(new Date('2026-03-19T10:00:00.000Z'));
    });

    it('should not fetch minfactory user when firebase login fails', async () => {
      AUTHENTICATION_SERVICE_MOCK.loginWithEmailAndPassword.mockRejectedValue(new Error('Ungültige Anmeldedaten.'));

      await expect(service.loginUser('user@example.com', 'wrongpassword')).rejects.toThrowError(
        'Ungültige Anmeldedaten.',
      );
      expect(MINFACTORY_USER_REPOSITORY_MOCK.get).not.toHaveBeenCalled();
    });

    it('should throw error when fetching user fails', async () => {
      MINFACTORY_USER_REPOSITORY_MOCK.get.mockRejectedValue(new Error('Benutzer nicht gefunden.'));

      await expect(service.loginUser('user@example.com', 'password123')).rejects.toThrowError(
        'Benutzer nicht gefunden.',
      );
    });
  });

  describe('registerUser()', () => {
    it('should register with firebase and then create minfactory user', async () => {
      const result = await service.registerUser('user@example.com', 'password123');

      expect(AUTHENTICATION_SERVICE_MOCK.registerWithEmailAndPassword).toHaveBeenCalledWith(
        'user@example.com',
        'password123',
      );
      expect(AUTHENTICATION_SERVICE_MOCK.getIdToken).toHaveBeenCalledWith(true);
      expect(MINFACTORY_USER_REPOSITORY_MOCK.create).toHaveBeenCalled();
      expect(result.email).toBe('user@example.com');
      expect(result.createdAt).toEqual(new Date('2026-03-19T10:00:00.000Z'));
    });

    it('should continue registration when firebase email already exists but current user matches', async () => {
      AUTHENTICATION_SERVICE_MOCK.registerWithEmailAndPassword.mockRejectedValue(
        new Error('Diese E-Mail-Adresse wird bereits verwendet.'),
      );

      const result = await service.registerUser('user@example.com', 'password123');

      expect(AUTHENTICATION_SERVICE_MOCK.getIdToken).toHaveBeenCalledWith(true);
      expect(MINFACTORY_USER_REPOSITORY_MOCK.create).toHaveBeenCalled();
      expect(result.email).toBe('user@example.com');
    });

    it('should not create minfactory user when firebase registration fails', async () => {
      AUTHENTICATION_SERVICE_MOCK.registerWithEmailAndPassword.mockRejectedValue(new Error('firebase failed'));

      await expect(service.registerUser('user@example.com', 'password123')).rejects.toThrowError('firebase failed');
      expect(MINFACTORY_USER_REPOSITORY_MOCK.create).not.toHaveBeenCalled();
    });

    it('should fail fast when no id token is available after registration', async () => {
      AUTHENTICATION_SERVICE_MOCK.getIdToken.mockResolvedValue(null);

      await expect(service.registerUser('user@example.com', 'password123')).rejects.toThrowError(
        'Konto erstellt, aber keine gueltige Session vorhanden. Bitte erneut versuchen.',
      );
      expect(MINFACTORY_USER_REPOSITORY_MOCK.create).not.toHaveBeenCalled();
    });

    it('should not continue email-already-in-use flow when current user does not match', async () => {
      AUTHENTICATION_SERVICE_MOCK.setCurrentUser({ email: 'other@example.com' } as any);
      AUTHENTICATION_SERVICE_MOCK.registerWithEmailAndPassword.mockRejectedValue(
        new Error('Diese E-Mail-Adresse wird bereits verwendet.'),
      );

      await expect(service.registerUser('user@example.com', 'password123')).rejects.toThrowError(
        'Diese E-Mail-Adresse wird bereits verwendet.',
      );
      expect(MINFACTORY_USER_REPOSITORY_MOCK.create).not.toHaveBeenCalled();
    });
  });

  describe('logoutUser()', () => {
    it('should sign out via firebase', async () => {
      const userService = TestBed.inject(MinFactoryUserService);
      await userService.loadProfile();

      await service.logoutUser();

      expect(AUTHENTICATION_SERVICE_MOCK.signOut).toHaveBeenCalled();
      expect(userService.profileViewModel()).toBeNull();
    });

    it('should throw error when firebase sign out fails', async () => {
      AUTHENTICATION_SERVICE_MOCK.signOut.mockRejectedValue(new Error('Sign out failed.'));

      await expect(service.logoutUser()).rejects.toThrowError('Sign out failed.');
    });
  });

  describe('deleteAccount()', () => {
    it('should delete user from repository and then sign out', async () => {
      const userService = TestBed.inject(MinFactoryUserService);
      await userService.loadProfile();

      await service.deleteAccount();

      expect(MINFACTORY_USER_REPOSITORY_MOCK.delete).toHaveBeenCalled();
      expect(AUTHENTICATION_SERVICE_MOCK.signOut).toHaveBeenCalled();
      expect(userService.profileViewModel()).toBeNull();
    });
  });
});
