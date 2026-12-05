import { useEffect, useState, useSyncExternalStore } from 'react';

import { errorMessage } from '@/utils/api-request';
import { createPager, type Page } from '@/utils/pager';

/**
 * A paged list that loads its first page on mount. Call `more` from `onEndReached` or a
 * "Xem thêm" button. `key` names everything `fetchPage` depends on (elder id, filters): a new key
 * starts over from page 0, and answers that belong to the old key are dropped.
 */
export function usePagedList<T>(key: string, fetchPage: (page: number) => Promise<Page<T>>) {
  const [current, setCurrent] = useState(() => ({ key, pager: createPager(fetchPage) }));
  // Reset during render rather than in an effect, so the old list is never drawn under a new key.
  if (current.key !== key) setCurrent({ key, pager: createPager(fetchPage) });

  const { pager } = current;
  const state = useSyncExternalStore(pager.subscribe, pager.getState, pager.getState);

  useEffect(() => {
    pager.more();
  }, [pager]);

  return {
    items: state.items,
    loading: state.loading,
    done: state.done,
    error: state.error === undefined ? undefined : errorMessage(state.error),
    cause: state.error,
    more: pager.more,
  };
}
