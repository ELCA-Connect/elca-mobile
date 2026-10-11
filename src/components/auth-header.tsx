import { Image } from 'expo-image';
import { useIsFocused } from 'expo-router';
import { useLayoutEffect, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  FadeIn,
  makeMutable,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  withTiming,
} from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ON_HEADER = '#FFFFFF';
const WAVE_HEIGHT = 120;
// Tall enough for the lowest pattern item; the header clips whatever it does not show.
const PATTERN_HEIGHT = 500;
const SLIDE_MS = 420;

// Ease-out cubic with the progress clamped: on web the first frame can report a slightly
// negative progress, which made the wave jump the wrong way for one frame.
function easeOut(progress: number) {
  'worklet';
  const p = Math.min(1, Math.max(0, progress));
  return 1 - Math.pow(1 - p, 3);
}

// One height shared by every AuthHeader. Each auth screen renders its own header, but they all
// follow this value, and the focused screen slides it to its own height. The stack swaps auth
// screens without an animation, so the wave reads as one surface sliding between screens.
const sharedHeight = makeMutable(0);
let targetHeight: number | undefined;

// Kept outside the component on purpose: React Compiler treats module variables read inside a
// component as constants, which broke "compare with the old value, then store the new one".
function slideHeaderTo(next: number, animate: boolean) {
  // Already there or on the way: React runs effects twice in development, and the second pass
  // must not restart the slide.
  if (targetHeight === next) return;
  const first = targetHeight === undefined;
  targetHeight = next;
  sharedHeight.value =
    first || !animate ? next : withTiming(next, { duration: SLIDE_MS, easing: easeOut });
}

// Both shapes are drawn on a 24x24 grid.
const CROSS = 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z';
const HEART =
  'M12 20.5C5.5 15.5 3 12.3 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8c0 3.5-2.5 6.7-9 11.7z';
const WAVE = 'M0 33 C72 4 144 19 202 66 C264 113 336 109 390 77 V120 H0 Z';

type PatternItem = {
  d: string;
  /** Left edge as a fraction of the header width. */
  x: number;
  /** Top edge in points from the top of the header. */
  y: number;
  size: number;
  rotate: number;
  /** Sits where the logo goes; hidden when the logo is shown. */
  brandZone?: boolean;
};

// One list for every header height: shorter headers simply clip the lower items.
const PATTERN: PatternItem[] = [
  { d: CROSS, x: 0.06, y: 40, size: 60, rotate: -12, brandZone: true },
  { d: HEART, x: 0.43, y: 40, size: 40, rotate: 10, brandZone: true },
  { d: CROSS, x: 0.72, y: 46, size: 80, rotate: 18 },
  { d: HEART, x: 0.58, y: 100, size: 32, rotate: -8 },
  { d: CROSS, x: 0.27, y: 137, size: 43, rotate: -20 },
  { d: HEART, x: 0.52, y: 152, size: 65, rotate: -8 },
  { d: CROSS, x: 0.85, y: 188, size: 36, rotate: -10 },
  { d: CROSS, x: 0.04, y: 224, size: 72, rotate: 14 },
  { d: HEART, x: 0.34, y: 253, size: 40, rotate: 12 },
  { d: CROSS, x: 0.63, y: 275, size: 54, rotate: 20 },
  { d: CROSS, x: 0.14, y: 336, size: 32, rotate: 0 },
  { d: HEART, x: 0.82, y: 336, size: 54, rotate: -16 },
  { d: CROSS, x: 0.46, y: 384, size: 44, rotate: -14 },
  { d: CROSS, x: 0.76, y: 436, size: 60, rotate: 12 },
];

type AuthHeaderProps = {
  /** Omit to let the header fill the remaining space. */
  height?: number;
  showBrand?: boolean;
  /** Character artwork. Drawn over the pattern and behind the wave, so the wave hides its foot. */
  children?: ReactNode;
};

export function AuthHeader({ height, showBrand = false, children }: AuthHeaderProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();

  // Layout effect, so the very first header is sized before it is painted.
  useLayoutEffect(() => {
    if (focused && height !== undefined) slideHeaderTo(height, !reduceMotion);
  }, [focused, height, reduceMotion]);

  const heightStyle = useAnimatedStyle(() => ({ height: sharedHeight.value }));

  return (
    <Animated.View
      style={[
        styles.header,
        { backgroundColor: theme.authHeader },
        height === undefined ? styles.fill : heightStyle,
      ]}>
      <View aria-hidden style={styles.decoration}>
        <Svg width="100%" height={PATTERN_HEIGHT}>
          {PATTERN.filter((item) => !(showBrand && item.brandZone)).map((item, index) => {
            const scale = item.size / 24;
            const half = item.size / 2;
            return (
              <G
                key={index}
                transform={`translate(${item.x * width} ${item.y}) rotate(${item.rotate} ${half} ${half}) scale(${scale})`}>
                <Path
                  d={item.d}
                  fill="none"
                  stroke={ON_HEADER}
                  strokeOpacity={0.22}
                  strokeWidth={2 / scale}
                  strokeLinejoin="round"
                />
              </G>
            );
          })}
        </Svg>
        {children}
        <Svg
          style={styles.wave}
          width="100%"
          height={WAVE_HEIGHT}
          viewBox="0 0 390 120"
          preserveAspectRatio="none">
          <Path d={WAVE} fill={theme.background} />
        </Svg>
      </View>

      {showBrand ? (
        <Animated.View
          accessible
          accessibilityLabel="ELCA Connect"
          entering={FadeIn.duration(200).delay(150).reduceMotion(ReduceMotion.System)}
          style={styles.brand}>
          <Image
            source={require('@/assets/images/splash-icon.png')}
            tintColor={ON_HEADER}
            contentFit="contain"
            style={styles.mark}
          />
          <ThemedText style={styles.wordmark}>ELCA Connect</ThemedText>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
    minHeight: 240,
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
  brand: {
    position: 'absolute',
    top: 12,
    left: Spacing.four,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  mark: {
    width: 28,
    height: 28,
  },
  wordmark: {
    fontFamily: Fonts.bold,
    fontSize: 16,
    lineHeight: 22,
    color: ON_HEADER,
  },
});
