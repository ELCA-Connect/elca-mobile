import { useSyncExternalStore } from 'react';

import { getUnread, subscribe } from '@/services/unread';

/** The unread notification count; 0 until the first read. */
export function useUnreadCount() {
  return useSyncExternalStore(subscribe, getUnread, getUnread);
}
