import { WritableSignal, computed, signal } from '@angular/core';
import { MinFactoryRole } from '../../../shared/enums/minfactory-role.enum';
import { MinFactoryProfileViewModel } from '../models/viewmodels/minfactory-profile.viewmodel';

const cachedProfile: WritableSignal<MinFactoryProfileViewModel | null> = signal(null);

export const MINFACTORY_USER_SERVICE_MOCK = {
  profileViewModel: computed((): MinFactoryProfileViewModel | null => cachedProfile()),
  setProfile: vi
    .fn()
    .mockName('setProfile')
    .mockImplementation((profile: MinFactoryProfileViewModel | null) => cachedProfile.set(profile)),
  loadProfile: vi
    .fn()
    .mockName('loadProfile')
    .mockImplementation(async (): Promise<void> => {
      MINFACTORY_USER_SERVICE_MOCK.setProfile({
        createdAt: '19. März 2026',
        email: 'user@example.com',
        role: MinFactoryRole.User,
      } as MinFactoryProfileViewModel);
    }),
  clearUserCache: vi
    .fn()
    .mockName('clearUserCache')
    .mockImplementation(() => {
      MINFACTORY_USER_SERVICE_MOCK.setProfile(null);
    }),
  ensureProfileLoaded: vi
    .fn()
    .mockName('ensureProfileLoaded')
    .mockImplementation(async (): Promise<void> => {
      if (cachedProfile()) {
        return;
      }
      await MINFACTORY_USER_SERVICE_MOCK.loadProfile();
    }),
};
