import { useSyncExternalStore } from 'react';

import { getEldersState, subscribe } from '@/services/elders';

/** The elder profiles and the one the tabs are looking at. Load them with loadElders(). */
export function useElders() {
  const state = useSyncExternalStore(subscribe, getEldersState, getEldersState);
  const selected = state.elders?.find((elder) => elder.id === state.selectedId);

  return { ...state, selected };
}
