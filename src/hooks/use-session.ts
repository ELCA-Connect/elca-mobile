import { useSyncExternalStore } from 'react';

import { getLaunchError, isSignedIn, subscribe } from '@/services/session';

/** `undefined` while the stored session is still being restored at launch. */
export function useSignedIn() {
  return useSyncExternalStore(subscribe, isSignedIn, isSignedIn);
}

/** Why restoring the session at launch failed, if it did. */
export function useLaunchError() {
  return useSyncExternalStore(subscribe, getLaunchError, getLaunchError);
}
