import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useReducedMotion,
  useSharedValue, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { HealthLayout, HealthMotion, Spacing, type ThemeColor } from '@/constants/theme';
import { useHealthSimulator } from '@/hooks/use-health-simulator';
import { useTheme } from '@/hooks/use-theme';
import { HEALTH_METRICS, readingAt, type MetricId } from '@/utils/health-metrics';

const DISPLAY: Record<MetricId, { name: string; icon: IconName; source: string; color: ThemeColor }> = {
  heart: { name: 'Nhịp tim', icon: 'monitor-heart', source: 'Vòng đeo', color: 'healthHeart' },
  oxygen: { name: 'SpO₂', icon: 'droplet', source: 'Vòng đeo', color: 'secondary' },
  pressure: { name: 'Huyết áp', icon: 'pulse', source: 'Cập nhật', color: 'warningStrong' },
  glucose: { name: 'Đường huyết', icon: 'droplet-check', source: 'Cập nhật', color: 'primary' },
};
const METRICS = Object.keys(DISPLAY) as MetricId[];
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const center = HealthLayout.ring / 2;
const radius = center - HealthLayout.ringStroke / 2;
const circumference = 2 * Math.PI * radius;
const duration = Math.max(HealthMotion.traceMs, HealthMotion.revealDelayMs + HealthMotion.revealMs)
  + (METRICS.length - 1) * HealthMotion.staggerMs;

export function HealthMetrics({ elderId }: { elderId: string }) {
  const now = useHealthSimulator(elderId);
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  const elapsed = useSharedValue(reduced ? duration : 0);

  useEffect(() => {
    if (reduced) {
      elapsed.set(duration);
      return;
    }
    if (!focused) {
      elapsed.set(0);
      return;
    }
    elapsed.set(withTiming(duration, { duration, easing: Easing.linear, reduceMotion: ReduceMotion.System }));
    return () => cancelAnimation(elapsed);
  }, [elapsed, focused, reduced]);

  return (
    <View style={styles.section}>
      <View>
        <ThemedText type="subheading" accessibilityRole="header">Chỉ số sức khỏe</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">Dữ liệu mô phỏng</ThemedText>
      </View>
      <View style={styles.grid}>
        {METRICS.map((id, index) => (
          <MetricRing key={id} id={id} index={index} elderId={elderId} now={now} elapsed={elapsed} />
        ))}
      </View>
    </View>
  );
}

function MetricRing({ id, elderId, index, now, elapsed }: {
  id: MetricId; elderId: string; index: number; now: number; elapsed: SharedValue<number>;
}) {
  const theme = useTheme();
  const { name, icon, source, color } = DISPLAY[id];
  const data = readingAt(elderId, id, now);
  const value = data.values.join('/');
  const unit = HEALTH_METRICS[id].unit;
  const time = new Date(data.at).toLocaleTimeString('vi-VN');
  const delay = index * HealthMotion.staggerMs;
  const stroke = useAnimatedProps(() => {
    const progress = Math.min(1, Math.max(0, (elapsed.get() - delay) / HealthMotion.traceMs));
    return { strokeDashoffset: circumference * (1 - progress), opacity: progress > 0 ? 1 : 0 };
  });
  const reveal = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, (elapsed.get() - delay - HealthMotion.revealDelayMs) / HealthMotion.revealMs)),
  }));

  return (
    <View style={styles.item} accessible accessibilityLabel={`${name}, ${value} ${unit}, ${source}, ${time}`}>
      <View style={[styles.ring, { backgroundColor: theme.surface }]}>
        <View aria-hidden style={StyleSheet.absoluteFill} pointerEvents="none">
          <Svg width="100%" height="100%" viewBox={`0 0 ${HealthLayout.ring} ${HealthLayout.ring}`}>
            <Circle cx={center} cy={center} r={radius} fill="none" stroke={theme[color]}
              strokeWidth={HealthLayout.ringStroke} opacity={HealthLayout.trackOpacity} />
            <AnimatedCircle cx={center} cy={center} r={radius} fill="none" stroke={theme[color]}
              strokeWidth={HealthLayout.ringStroke} strokeLinecap="round"
              rotation={-90} originX={center} originY={center}
              strokeDasharray={[circumference, circumference]} animatedProps={stroke} />
          </Svg>
        </View>
        <Animated.View style={[styles.value, reveal]}>
          <Icon name={icon} size={HealthLayout.icon} color={theme[color]} />
          <ThemedText type="subheading" themeColor={color} style={styles.number}>{value}</ThemedText>
          <ThemedText type="micro" themeColor="textSecondary">{unit}</ThemedText>
        </Animated.View>
      </View>
      <Animated.View style={reveal}>
        <ThemedText type="label" style={styles.label}>{name}</ThemedText>
        <ThemedText type="micro" themeColor="textSecondary" style={styles.label}>{source} • {time}</ThemedText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.three },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  item: { width: '50%', alignItems: 'center', gap: Spacing.half, paddingHorizontal: Spacing.one },
  ring: { minWidth: HealthLayout.ring, minHeight: HealthLayout.ring, aspectRatio: 1,
    borderRadius: HealthLayout.ring, alignItems: 'center', justifyContent: 'center', padding: Spacing.two },
  value: { alignItems: 'center' },
  number: { fontVariant: ['tabular-nums'] },
  label: { textAlign: 'center' },
});
