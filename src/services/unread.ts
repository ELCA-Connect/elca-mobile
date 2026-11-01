import { getUnreadCount } from '@/services/api';
import { isSignedIn, subscribe as subscribeSession } from '@/services/session';

// The signed-in user's unread notification count: the bell's badge and the inbox's "Chưa đọc (n)".
// Read with useUnreadCount().

let count = 0;
const listeners = new Set<() => void>();

function set(next: number) {
  if (next === count) return;
  count = next;
  listeners.forEach((listener) => listener());
}

export const getUnread = () => count;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Another account may sign in next.
subscribeSession(() => {
  if (!isSignedIn()) set(0);
});

/** Reads the count again. A failed read keeps the number on screen. */
export async function refreshUnread() {
  try {
    set((await getUnreadCount()).unreadCount);
  } catch {
    // The next refresh (focus, foreground, push) tries again.
  }
}

/** One notification was opened; the screen changes before the backend answers. */
export const decrementUnread = () => set(Math.max(0, count - 1));

export const clearUnread = () => set(0);
