import * as firebaseAuth from '@angular/fire/auth';

let onIdTokenChangedCallback: ((user: firebaseAuth.User | null) => void) | undefined;
let onIdTokenChangedError: ((error: Error) => void) | undefined;

export const FIREBASE_AUTH_MOCK = {
  currentUser: null as firebaseAuth.User | null,
  onIdTokenChanged: vi
    .fn()
    .mockName('onIdTokenChanged')
    .mockImplementation((next: unknown, error?: (error: Error) => void) => {
      onIdTokenChangedCallback = next as (user: firebaseAuth.User | null) => void;
      onIdTokenChangedError = error;

      return () => undefined;
    }),
  signOut: vi.fn().mockName('signOut').mockResolvedValue(undefined),
  emitIdTokenChanged: (user: firebaseAuth.User | null): void => {
    onIdTokenChangedCallback?.(user);
  },
  emitIdTokenChangeError: (error: Error): void => {
    onIdTokenChangedError?.(error);
  },
};
