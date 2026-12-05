import { useIsFocused } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { ApiError } from '@/utils/api-request';

/** Read again on focus and ignore late results from a previous route, retry or write. */
export function useFocusedRead<T>(key: string | undefined, fetchData: () => Promise<T>) {
  const focused = useIsFocused();
  const read = useEffectEvent(fetchData);
  const ticket = useRef(0);
  const [visit, setVisit] = useState({ focused, revision: 0 });
  if (visit.focused !== focused) setVisit({ focused, revision: visit.revision + 1 });
  const { revision } = visit;
  const [result, setResult] = useState<{ key: string; revision: number; data?: T; error?: unknown }>();

  useEffect(() => {
    if (!focused || key === undefined) return;
    const current = ++ticket.current;
    let active = true;
    read().then(
      (data) => { if (active && ticket.current === current) setResult({ key, revision, data }); },
      (error: unknown) => {
        if (!active || ticket.current !== current) return;
        const unavailable = error instanceof ApiError && [401, 403, 404].includes(error.status);
        setResult((previous) => ({ key, revision, error, data: !unavailable && previous?.key === key ? previous.data : undefined }));
      },
    );
    return () => { active = false; };
  }, [focused, key, revision]);

  const current = result?.key === key ? result : undefined;
  return {
    data: current?.data,
    error: current?.error,
    refreshing: focused && key !== undefined && current?.revision !== revision,
    retry: () => {
      ticket.current++;
      setResult((previous) => previous?.data === undefined ? undefined : { ...previous, error: undefined });
      setVisit((previous) => ({ ...previous, revision: previous.revision + 1 }));
    },
    replace: (data: T) => {
      setResult((previous) => previous && previous.key === key && previous.revision === revision ? { ...previous, data } : previous);
    },
  };
}
