import { useSyncExternalStore } from 'react';

import { isSignedIn, subscribe } from '@/services/session';

/** `undefined` while the stored session is still being read at launch. */
export function useSignedIn() {
  return useSyncExternalStore(subscribe, isSignedIn, isSignedIn);
}
