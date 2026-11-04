import { useSyncExternalStore } from 'react';

import { getElly, subscribe } from '@/services/elly';

/** The Elly popup: whether it is open and the conversation it holds. */
export function useElly() {
  return useSyncExternalStore(subscribe, getElly, getElly);
}
