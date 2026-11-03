import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing, TabBar } from '@/constants/theme';

/** Only tab content reserves this space; pushed screens use their own safe area. */
export function useTabContentInset() {
  const { bottom } = useSafeAreaInsets();
  const clearance = TabBar.arcHeight + TabBar.dotRadius - TabBar.dotOffsetY;
  return bottom + TabBar.height + TabBar.marginBottom + clearance + Spacing.three;
}
