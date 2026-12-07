import * as firebaseAuth from '@angular/fire/auth';

let onAuthStateChangedCallback: ((user: firebaseAuth.User | null) => void) | undefined;

export const FIREBASE_AUTH_MOCK = {
  currentUser: null as firebaseAuth.User | null,
  onAuthStateChanged: vi
    .fn()
    .mockName('onAuthStateChanged')
    .mockImplementation((nextOrObserver: unknown) => {
      onAuthStateChangedCallback =
        typeof nextOrObserver === 'function'
          ? (nextOrObserver as (user: firebaseAuth.User | null) => void)
          : (
              nextOrObserver as {
                next?: (user: firebaseAuth.User | null) => void;
              }
            ).next;

      return () => undefined;
    }),
  signOut: vi.fn().mockName('signOut').mockResolvedValue(undefined),
  emitAuthStateChanged: (user: firebaseAuth.User | null): void => {
    onAuthStateChangedCallback?.(user);
  },
};
