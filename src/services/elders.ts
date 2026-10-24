import * as SecureStore from 'expo-secure-store';

import { getElderProfiles, type ElderProfile } from '@/services/api';
import { isSignedIn, subscribe as subscribeSession } from '@/services/session';
import { errorMessage } from '@/utils/api-request';

// The elder every tab is looking at, picked in the tab header. Read with useElders().

export type EldersState = {
  /** ACTIVE profiles only. undefined until the first answer. */
  elders?: ElderProfile[];
  selectedId?: string;
  error?: string;
};

// Not a secret, but SecureStore is the storage the app already has. It has no web
// implementation, so the web build forgets the choice on reload.
const KEY = 'elca.selected-elder';

let state: EldersState = {};
const listeners = new Set<() => void>();

function set(next: EldersState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export const getEldersState = () => state;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Another account may sign in next, and its profiles are not this one's.
subscribeSession(() => {
  if (!isSignedIn()) set({});
});

/**
 * Reads the profile list. Keeps the current choice, else the one stored at the last run, else
 * the first profile. A failed read keeps the list already on screen.
 */
export async function loadElders() {
  try {
    const [list, stored] = await Promise.all([
      getElderProfiles(),
      SecureStore.getItemAsync(KEY).catch(() => null),
    ]);
    const elders = list.filter((elder) => elder.status === 'ACTIVE');
    const kept = [state.selectedId, stored].find((id) => elders.some((elder) => elder.id === id));
    set({ elders, selectedId: kept ?? elders[0]?.id });
  } catch (caught) {
    set({ ...state, error: errorMessage(caught) });
  }
}

export function selectElder(id: string) {
  set({ ...state, selectedId: id });
  SecureStore.setItemAsync(KEY, id).catch(() => {});
}
