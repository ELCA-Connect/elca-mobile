import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';

import { WelcomeArt } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const AnimatedG = Animated.createAnimatedComponent(G);
// Tall enough for the lowest pattern item; the header clips whatever it does not show.
const PATTERN_HEIGHT = 500;

// Both shapes are drawn on a 24x24 grid.
const CROSS = 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z';
const HEART =
  'M12 20.5C5.5 15.5 3 12.3 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8c0 3.5-2.5 6.7-9 11.7z';
const WAVE = 'M0 812 C110 772 220 738 330 736 C450 734 560 786 690 856 C810 922 920 962 1010 958 C1120 954 1200 922 1254 900 V1080 H0 Z';

type PatternItem = {
  d: string;
  /** Left edge as a fraction of the header width. */
  x: number;
  /** Top edge in points from the top of the header. */
  y: number;
  size: number;
  rotate: number;
};

// One list for every header height: shorter headers simply clip the lower items.
const PATTERN: PatternItem[] = [
  { d: CROSS, x: 0.06, y: 40, size: 60, rotate: -12 },
  { d: HEART, x: 0.43, y: 40, size: 40, rotate: 10 },
  { d: CROSS, x: 0.72, y: 46, size: 80, rotate: 18 },
  { d: HEART, x: 0.58, y: 100, size: 32, rotate: -8 },
  { d: CROSS, x: 0.27, y: 137, size: 43, rotate: -20 },
  { d: HEART, x: 0.52, y: 152, size: 65, rotate: -8 },
  { d: CROSS, x: 0.85, y: 188, size: 36, rotate: -10 },
  { d: CROSS, x: 0.04, y: 224, size: 72, rotate: 14 },
  { d: HEART, x: 0.34, y: 253, size: 40, rotate: 12 },
  { d: CROSS, x: 0.63, y: 275, size: 54, rotate: 20 },
];

/** Decorative teal header that fills the space the content below leaves free. */
export function AuthHeader() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const offset = useSharedValue(reduced ? 0 : WelcomeArt.riseOffset);
  const opacity = useSharedValue(reduced ? 1 : 0);
  const spark = useSharedValue(reduced ? 1 : WelcomeArt.sparkInitialScale);
  const sparkOpacity = useSharedValue(reduced ? 1 : 0);
  const twinkle = useSharedValue(1);

  useEffect(() => {
    if (reduced) return;
    const motion = { reduceMotion: ReduceMotion.System };
    offset.set(withDelay(WelcomeArt.delay, withSequence(
      withTiming(WelcomeArt.overshootOffset, { ...motion, duration: WelcomeArt.riseDuration }),
      withTiming(WelcomeArt.settleOffset, { ...motion, duration: WelcomeArt.settleDuration }),
      withTiming(0, { ...motion, duration: WelcomeArt.restDuration }),
    ), ReduceMotion.System));
    opacity.set(withDelay(WelcomeArt.delay,
      withTiming(1, { ...motion, duration: WelcomeArt.riseDuration }), ReduceMotion.System));
    spark.set(withDelay(WelcomeArt.sparkDelay, withSequence(
      withTiming(WelcomeArt.sparkOvershootScale, { ...motion, duration: WelcomeArt.sparkOvershootDuration }),
      withTiming(1, { ...motion, duration: WelcomeArt.sparkRestDuration }),
    ), ReduceMotion.System));
    sparkOpacity.set(withDelay(WelcomeArt.sparkDelay,
      withTiming(1, { ...motion, duration: WelcomeArt.sparkDuration }), ReduceMotion.System));
    twinkle.set(withDelay(WelcomeArt.twinkleDelay, withRepeat(withSequence(
      withDelay(WelcomeArt.twinkleHold,
        withTiming(WelcomeArt.twinkleOpacity, { ...motion, duration: WelcomeArt.twinkleFade }), ReduceMotion.System),
      withTiming(1, { ...motion, duration: WelcomeArt.twinkleFade }),
      withTiming(1, { ...motion, duration: WelcomeArt.twinkleFade }),
    ), -1, false, undefined, ReduceMotion.System), ReduceMotion.System));
    return () => {
      [offset, opacity, spark, sparkOpacity, twinkle].forEach(cancelAnimation);
    };
  }, [reduced, offset, opacity, spark, sparkOpacity, twinkle]);

  const mascotStyle = useAnimatedStyle(() => ({
    opacity: reduced ? 1 : opacity.get(),
    transform: [{ translateY: reduced ? 0 : offset.get() }],
  }));
  const sparkProps = useAnimatedProps(() => {
    const scale = reduced ? 1 : spark.get();
    return {
      opacity: reduced ? 1 : sparkOpacity.get() * twinkle.get(),
      // SVG's native matrix scales around the spark's lower-left corner.
      matrix: [scale, 0, 0, scale, 512 * (1 - scale), 492 * (1 - scale)],
    };
  });

  return (
    <View aria-hidden style={[styles.header, { backgroundColor: theme.authHeader }]}>
      <View style={styles.decoration}>
        <Svg width="100%" height={PATTERN_HEIGHT}>
          {PATTERN.map((item, index) => {
            const scale = item.size / 24;
            const half = item.size / 2;
            return (
              <G
                key={index}
                transform={`translate(${item.x * width} ${item.y}) rotate(${item.rotate} ${half} ${half}) scale(${scale})`}>
                <Path
                  d={item.d}
                  fill="none"
                  stroke={theme.onAuthHeader}
                  strokeOpacity={0.22}
                  strokeWidth={2 / scale}
                  strokeLinejoin="round"
                />
              </G>
            );
          })}
        </Svg>
        <Svg
          style={styles.wave}
          width="100%"
          height={WelcomeArt.waveHeight}
          viewBox="0 380 1254 700"
          preserveAspectRatio="none">
          <Path d={WAVE} fill={theme.background} />
          <AnimatedG animatedProps={sparkProps} fill="none" stroke={theme.mascotSpark}
            strokeWidth={WelcomeArt.sparkStrokeWidth} strokeLinecap="round">
            <Path d="M512 424 L522 458" />
            <Path d="M534 466 L562 446" />
            <Path d="M540 492 L578 486" />
          </AnimatedG>
        </Svg>
        <Animated.View style={[styles.mascot, mascotStyle]}>
          <Image source={require('@/assets/images/mascot/mascot-peek.png')}
            contentFit="contain" style={styles.image} accessibilityElementsHidden />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flex: 1,
    minHeight: WelcomeArt.minHeight,
    overflow: 'hidden',
  },
  decoration: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
  wave: {
    position: 'absolute',
    left: 0,
    // 1pt overlap hides the hairline between the wave and the content below.
    bottom: -1,
  },
  mascot: {
    position: 'absolute',
    left: WelcomeArt.mascotLeft,
    bottom: WelcomeArt.mascotBottom,
    width: WelcomeArt.mascotWidth,
    height: WelcomeArt.mascotHeight,
  },
  image: { width: '100%', height: '100%' },
});
