import * as SecureStore from 'expo-secure-store';

import { isSignedIn, subscribe as subscribeSession } from '@/services/session';

// The quick-ask Elly popup over the tabs: whether it is open, and the conversation it holds so a
// reopened popup continues it. Read with useElly(). Kept in memory only, like the AI draft.

type State = { open: boolean; conversationId?: string };

let state: State = { open: false };
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

export const getElly = () => state;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Another account may sign in next.
subscribeSession(() => {
  if (!isSignedIn()) set({ open: false });
});

export const openElly = () => set({ ...state, open: true });
export const closeElly = () => set({ ...state, open: false });
/** The popup's first answer gave a conversation id; undefined starts over. */
export const setEllyConversation = (conversationId?: string) => set({ ...state, conversationId });

// The "Hỏi Elly bất cứ lúc nào" hint on Home shows on the first three launches, or until the
// button is pressed. Not a secret, but SecureStore is the storage the app already has.
const HINT_KEY = 'elly-hint-shown';
const HINT_LAUNCHES = 3;
let hintThisLaunch: Promise<boolean> | undefined;

/** Whether this launch shows the hint. Counted once per launch. */
export function ellyHintThisLaunch() {
  hintThisLaunch ??= SecureStore.getItemAsync(HINT_KEY)
    .then((value) => {
      const shown = Number(value ?? 0);
      if (shown >= HINT_LAUNCHES) return false;
      SecureStore.setItemAsync(HINT_KEY, String(shown + 1)).catch(() => {});
      return true;
    })
    .catch(() => false);
  return hintThisLaunch;
}

export function dismissEllyHint() {
  hintThisLaunch = Promise.resolve(false);
  SecureStore.setItemAsync(HINT_KEY, String(HINT_LAUNCHES)).catch(() => {});
}
