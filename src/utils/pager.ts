// Pure on purpose (no React Native or `@/` imports): scripts/check-pager.mjs runs it in Node.

/** Spring's Page, as the backend returns it inside the envelope's `data`. */
export type Page<T> = {
  content: T[];
  /** Zero-based. */
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
};

/** `page` is zero-based; `sort` entries read "field,asc" or "field,desc". */
export type PageQuery = { page?: number; size?: number; sort?: string[] };

export type PagerState<T> = {
  items: T[];
  loading: boolean;
  /** The last page has arrived. */
  done: boolean;
  /** Why the latest page failed. `more()` asks for the same page again. */
  error?: unknown;
};

/**
 * Collects the pages of one list. `more()` is ignored while a page is loading and after the last
 * one, so a page is never requested twice however fast the list is scrolled.
 */
export function createPager<T>(fetchPage: (page: number) => Promise<Page<T>>) {
  let state: PagerState<T> = { items: [], loading: false, done: false };
  let next = 0;
  const listeners = new Set<() => void>();

  function set(patch: Partial<PagerState<T>>) {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  }

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async more() {
      if (state.loading || state.done) return;
      set({ loading: true, error: undefined });
      try {
        const page = await fetchPage(next);
        next += 1;
        set({ items: [...state.items, ...page.content], loading: false, done: page.last });
      } catch (error) {
        set({ loading: false, error });
      }
    },
  };
}
