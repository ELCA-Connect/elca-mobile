import type { PropsWithChildren } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

const STEP_MS = 60;
const DURATION_MS = 280;

type EnterProps = PropsWithChildren<{
  /** Position in the screen's entrance order; each step starts 60ms after the previous. */
  index: number;
  style?: StyleProp<ViewStyle>;
}>;

/** Fades and slides its content up when the screen mounts. Plays once, skipped under "reduce motion". */
export function Enter({ index, style, children }: EnterProps) {
  const reduced = useReducedMotion();
  return (
    <Animated.View
      entering={reduced ? undefined : FadeInDown.duration(DURATION_MS)
        .delay(index * STEP_MS)
        .reduceMotion(ReduceMotion.System)}
      style={style}>
      {children}
    </Animated.View>
  );
}
