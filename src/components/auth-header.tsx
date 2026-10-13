import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';

const ON_HEADER = '#FFFFFF';
const WAVE_HEIGHT = 120;
// Tall enough for the lowest pattern item; the header clips whatever it does not show.
const PATTERN_HEIGHT = 500;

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
  { d: CROSS, x: 0.14, y: 336, size: 32, rotate: 0 },
  { d: HEART, x: 0.82, y: 336, size: 54, rotate: -16 },
  { d: CROSS, x: 0.46, y: 384, size: 44, rotate: -14 },
  { d: CROSS, x: 0.76, y: 436, size: 60, rotate: 12 },
];

/** Decorative teal header that fills the space the content below leaves free. */
export function AuthHeader() {
  const theme = useTheme();
  const { width } = useWindowDimensions();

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
                  stroke={ON_HEADER}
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
          height={WAVE_HEIGHT}
          viewBox="0 0 390 120"
          preserveAspectRatio="none">
          <Path d={WAVE} fill={theme.background} />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flex: 1,
    // Room for the wave and a strip of teal above it. Low enough that a 360x640 phone shows the
    // whole screen without scrolling.
    minHeight: 140,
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
});
