import { WritableSignal, computed, signal } from '@angular/core';
import { User as FirebaseUser } from '@angular/fire/auth';

const cachedCurrentUser: WritableSignal<FirebaseUser | null> = signal(null);

export const AUTHENTICATION_SERVICE_MOCK = {
  currentUser: computed(() => cachedCurrentUser()),
  isAuthenticated: computed(() => cachedCurrentUser() !== null),
  getIdToken: vi
    .fn()
    .mockName('getIdToken')
    .mockImplementation(async (forceRefresh: boolean = false) => cachedCurrentUser()?.getIdToken(forceRefresh) ?? null),
  loginWithEmailAndPassword: vi.fn().mockName('loginWithEmailAndPassword').mockResolvedValue(undefined),
  registerWithEmailAndPassword: vi.fn().mockName('registerWithEmailAndPassword').mockResolvedValue(undefined),
  signOut: vi
    .fn()
    .mockName('signOut')
    .mockImplementation(async () => {
      cachedCurrentUser.set(null);
    }),
  setCurrentUser: (user: FirebaseUser | null): void => {
    cachedCurrentUser.set(user);
  },
};
