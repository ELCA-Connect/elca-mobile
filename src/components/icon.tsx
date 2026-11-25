import { useEffect, useRef, useState } from 'react';
import { View, type ColorValue } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { ICON_PATHS } from '@/components/icon-paths';
import { IconMotion } from '@/constants/theme';

export type IconName = keyof typeof ICON_PATHS;
type Motion = 'pop' | 'wiggle' | 'blink' | 'nudge';

// The icons that move after a tap, and how. Every other icon stays still.
const MOTION: Partial<Record<IconName, Motion>> = {
  check: 'pop',
  'check-circle': 'pop',
  notifications: 'wiggle',
  visibility: 'blink',
  'visibility-off': 'blink',
  'expand-more': 'nudge',
};

const DURATION: Record<Motion, number> = {
  pop: IconMotion.popDuration,
  wiggle: IconMotion.wiggleDuration,
  blink: IconMotion.blinkDuration,
  nudge: IconMotion.nudgeDuration,
};

// Tabler's own stroke on its 24 px grid.
const STROKE = 2;

// Stands in for the last `play` value when the icon should play as it appears.
const MOUNT = Symbol('mount');

type IconProps = {
  name: IconName;
  size?: number;
  color: ColorValue;
  /** Plays once each time this changes to a new truthy value, e.g. `play={open}`. */
  play?: unknown;
  /** Plays once as the icon appears; for icons that appear because of a tap. Read at mount only. */
  playOnMount?: boolean;
};

/** A Tabler icon. It rests, and moves only when told to and never under "reduce motion". */
export function Icon({ size = 20, ...rest }: IconProps) {
  // An icon with no motion is a plain View: lists of them pay for no animated style.
  if (!MOTION[rest.name]) {
    return (
      <View aria-hidden>
        <Glyph name={rest.name} size={size} color={rest.color} />
      </View>
    );
  }
  // A new name is a new icon: it starts at rest and counts as appearing.
  return <MovingIcon key={rest.name} size={size} {...rest} />;
}

function Glyph({ name, size, color }: Pick<IconProps, 'name' | 'color'> & { size: number }) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round">
      {ICON_PATHS[name].map((d, index) => (
        <Path key={index} d={d} />
      ))}
    </Svg>
  );
}

function MovingIcon({ name, size, color, play, playOnMount = false }: IconProps & { size: number }) {
  const reduced = useReducedMotion();
  const motion = MOTION[name];
  const [onMount] = useState(playOnMount);
  // 1 is at rest; a play runs it from 0 back to 1. An icon that plays at mount starts at 0, so
  // its first frame is not drawn at rest before the effect runs.
  const progress = useSharedValue(onMount && !reduced ? 0 : 1);
  const last = useRef<unknown>(onMount ? MOUNT : play);

  useEffect(() => {
    if (Object.is(last.current, play)) return;
    const fire = last.current === MOUNT || Boolean(play);
    last.current = play;
    if (!fire || !motion || reduced) return;
    cancelAnimation(progress);
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: DURATION[motion],
        easing: Easing.out(Easing.quad),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [play, motion, reduced, progress]);

  const style = useAnimatedStyle(() => {
    const t = progress.get();
    switch (motion) {
      case 'pop':
        return { transform: [{ scale: interpolate(t, [0, 0.6, 1], [IconMotion.popFrom, IconMotion.popPeak, 1]) }] };
      case 'wiggle': {
        const angle = IconMotion.wiggleAngle;
        const turn = interpolate(t, [0, 0.2, 0.45, 0.7, 1], [0, -angle, angle * 0.85, -angle * 0.57, 0]);
        return { transformOrigin: 'top', transform: [{ rotate: `${turn}deg` }] };
      }
      case 'blink':
        return { transform: [{ scaleY: interpolate(t, [0, 0.45, 1], [1, IconMotion.blinkScale, 1]) }] };
      case 'nudge':
        return { transform: [{ translateY: interpolate(t, [0, 0.5, 1], [0, IconMotion.nudgeDistance, 0]) }] };
      default:
        return {};
    }
  });

  return (
    <Animated.View aria-hidden style={style}>
      <Glyph name={name} size={size} color={color} />
    </Animated.View>
  );
}
