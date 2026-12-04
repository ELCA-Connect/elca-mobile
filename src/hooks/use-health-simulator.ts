import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { healthDemoEnabled } from '@/constants/env';
import { nextReadingAt } from '@/utils/health-metrics';

/** One clock snapshot for all the readings and the open history in this Home instance. */
export function useHealthSimulator(elderId: string | undefined) {
  const focused = useIsFocused();
  const [nowMs, setNowMs] = useState(Date.now);

  useEffect(() => {
    if (!healthDemoEnabled || !elderId || !focused) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    function tick() {
      const now = Date.now();
      setNowMs(now);
      timer = setTimeout(tick, Math.max(1, nextReadingAt(now) - Date.now()));
    }

    if (AppState.currentState === 'active' || AppState.currentState === null) tick();
    const subscription = AppState.addEventListener('change', (state) => {
      clearTimeout(timer);
      if (state === 'active') tick();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [elderId, focused]);

  return nowMs;
}
