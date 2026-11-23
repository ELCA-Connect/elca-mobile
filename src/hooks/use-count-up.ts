import { useEffect, useState } from 'react';
import { Easing, ReduceMotion, useAnimatedReaction, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/**
 * Moves a number from what is on screen to `target` (ease-out, no overshoot). Returns the shared
 * value, for drawings, and its rounded value, for text, so both stay in step. A new target starts
 * from where the running animation is; under "reduce motion" the target shows at once.
 */
export function useCountUp(target: number, duration: number): [SharedValue<number>, number] {
  const value = useSharedValue(0);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    value.set(withTiming(target, { duration, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System }));
  }, [target, duration, value]);

  useAnimatedReaction(() => Math.round(value.get()), (now, before) => {
    if (now !== before) scheduleOnRN(setShown, now);
  });

  return [value, shown];
}
