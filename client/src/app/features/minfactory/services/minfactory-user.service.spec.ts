import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinFactoryUserDto } from '../../../core/generated';
import { MINFACTORY_USER_REPOSITORY_MOCK } from '../mocks/minfactory-user.repository.mock';
import { MinFactoryUserRepository } from '../repositories/minfactory-user.repository';
import { MinFactoryUserService } from './minfactory-user.service';

describe('MinFactoryUserService', () => {
  let service: MinFactoryUserService;

  beforeEach(() => {
    MINFACTORY_USER_REPOSITORY_MOCK.get.calls.reset();
    MINFACTORY_USER_REPOSITORY_MOCK.get.and.callFake(async () => ({
      createdAt: '2026-03-19T10:00:00.000Z',
      email: 'user@example.com',
    }));

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinFactoryUserService,
        { provide: MinFactoryUserRepository, useValue: MINFACTORY_USER_REPOSITORY_MOCK },
      ],
    });

    service = TestBed.inject(MinFactoryUserService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should expose null profile initially', () => {
    expect(service.profileViewModel()).toBeNull();
  });

  describe('loadProfile()', () => {
    it('should map repository dto to cached profile viewmodel', async () => {
      MINFACTORY_USER_REPOSITORY_MOCK.get.and.returnValue(
        Promise.resolve({
          createdAt: '2026-03-19T10:00:00.000Z',
          email: 'user@example.com',
        }),
      );

      await service.loadProfile();

      expect(MINFACTORY_USER_REPOSITORY_MOCK.get).toHaveBeenCalled();
      expect(service.profileViewModel()?.email).toBe('user@example.com');
      expect((service.profileViewModel()?.createdAt ?? '').length).toBeGreaterThan(0);
    });

    it('should throw error when repository fails', async () => {
      MINFACTORY_USER_REPOSITORY_MOCK.get.and.returnValue(Promise.reject(new Error('Unauthorized')));

      await expectAsync(service.loadProfile()).toBeRejectedWithError('Unauthorized');
    });
  });

  describe('clearUserCache()', () => {
    it('should reset cached profile to null', async () => {
      await service.loadProfile();

      service.clearUserCache();

      expect(service.profileViewModel()).toBeNull();
    });
  });

  describe('ensureProfileLoaded()', () => {
    it('should load profile when cache is empty', async () => {
      await service.ensureProfileLoaded();

      expect(MINFACTORY_USER_REPOSITORY_MOCK.get).toHaveBeenCalledTimes(1);
      expect(service.profileViewModel()).not.toBeNull();
    });

    it('should not reload profile when cache already exists', async () => {
      await service.loadProfile();
      MINFACTORY_USER_REPOSITORY_MOCK.get.calls.reset();

      await service.ensureProfileLoaded();

      expect(MINFACTORY_USER_REPOSITORY_MOCK.get).not.toHaveBeenCalled();
    });

    it('should discard a stale profile request and load the current profile after the cache is cleared', async () => {
      let resolveStaleProfile!: (profile: MinFactoryUserDto) => void;
      MINFACTORY_USER_REPOSITORY_MOCK.get.and.returnValue(
        new Promise<MinFactoryUserDto>((resolve) => {
          resolveStaleProfile = resolve;
        }),
      );
      const staleProfileRequest = service.ensureProfileLoaded();

      service.clearUserCache();
      MINFACTORY_USER_REPOSITORY_MOCK.get.and.resolveTo({
        id: 'current',
        createdAt: '2026-03-19T10:00:00.000Z',
        email: 'current@example.com',
        role: MinFactoryUserDto.RoleEnum.Admin,
      });
      await service.ensureProfileLoaded();

      resolveStaleProfile({
        id: 'stale',
        createdAt: '2026-03-19T10:00:00.000Z',
        email: 'stale@example.com',
        role: MinFactoryUserDto.RoleEnum.Admin,
      });
      await staleProfileRequest;

      expect(MINFACTORY_USER_REPOSITORY_MOCK.get).toHaveBeenCalledTimes(2);
      expect(service.profileViewModel()?.email).toBe('current@example.com');
    });
  });
});
