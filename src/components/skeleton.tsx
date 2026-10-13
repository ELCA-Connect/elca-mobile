import type { DimensionValue } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SkeletonProps = {
  width: DimensionValue;
  height: number;
  radius?: number;
};

// ponytail: a soft pulse, not a travelling shimmer. The shimmer needs a gradient, and no gradient
// library is installed. Swap the keyframes when one is.
const pulse = {
  animationName: { from: { opacity: 1 }, to: { opacity: 0.45 } },
  animationDuration: '900ms',
  animationTimingFunction: 'ease-in-out',
  animationIterationCount: 'infinite',
  animationDirection: 'alternate',
} as const;

/** Placeholder block shown while content loads. Still under "reduce motion". */
export function Skeleton({ width, height, radius = Radius.input }: SkeletonProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: radius, backgroundColor: theme.backgroundSelected },
        !reduceMotion && pulse,
      ]}
    />
  );
}
