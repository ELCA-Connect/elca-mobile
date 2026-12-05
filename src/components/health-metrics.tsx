import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useReducedMotion,
  useSharedValue, withTiming, type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { HealthMetricHistory, WearableMetricHistory } from '@/components/health-metric-history';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { WearableSkeleton } from '@/components/wearable-demo';
import { HealthLayout, HealthMotion, Spacing, type ThemeColor } from '@/constants/theme';
import { useHealthSimulator } from '@/hooks/use-health-simulator';
import { useFocusedRead } from '@/hooks/use-focused-read';
import { useTheme } from '@/hooks/use-theme';
import { getLatestHealthMeasurement } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { HEALTH_METRICS, readingAt, type MetricId, type MetricReading } from '@/utils/health-metrics';
import { isMissingMeasurement, wearableReading, type WearableMetric } from '@/utils/wearable-health';

const DISPLAY: Record<MetricId, { name: string; icon: IconName; source: string; color: ThemeColor }> = {
  heart: { name: 'Nhịp tim', icon: 'monitor-heart', source: 'Vòng đeo', color: 'healthHeart' },
  oxygen: { name: 'SpO₂', icon: 'droplet', source: 'Vòng đeo', color: 'secondary' },
  pressure: { name: 'Huyết áp', icon: 'pulse', source: 'Cập nhật', color: 'warningStrong' },
  glucose: { name: 'Đường huyết', icon: 'droplet-check', source: 'Cập nhật', color: 'primary' },
};
const METRICS = Object.keys(DISPLAY) as MetricId[];
const LIVE_METRICS = ['heart', 'oxygen'] as const;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const center = HealthLayout.ring / 2;
const radius = center - HealthLayout.ringStroke / 2;
const circumference = 2 * Math.PI * radius;
const duration = Math.max(HealthMotion.traceMs, HealthMotion.revealDelayMs + HealthMotion.revealMs)
  + (METRICS.length - 1) * HealthMotion.staggerMs;

export function HealthMetrics({ elderId }: { elderId: string }) {
  const now = useHealthSimulator(elderId);
  const [selected, setSelected] = useState<MetricId>();
  const focused = useIsFocused();
  return (
    <View style={styles.section}>
      <MetricHeading caption="Dữ liệu mô phỏng · Chạm để xem lịch sử" />
      <MetricGrid readings={METRICS.map((id) => ({ id, data: readingAt(elderId, id, now) }))} onSelect={setSelected} />
      {focused && selected && <HealthMetricHistory key={selected} id={selected} elderId={elderId} now={now}
        {...DISPLAY[selected]} onClose={() => setSelected(undefined)} />}
    </View>
  );
}

export function WearableHealth({ elderId }: { elderId: string }) {
  const [selected, setSelected] = useState<WearableMetric>();
  const focused = useIsFocused();
  // ponytail: refresh on focus or tap; add polling when the firmware upload cadence is settled.
  const { data, error, refreshing, retry } = useFocusedRead(elderId, async () => {
    try {
      return await getLatestHealthMeasurement(elderId);
    } catch (failure) {
      if (failure instanceof ApiError && isMissingMeasurement(failure)) return null;
      throw failure;
    }
  });
  return <View style={styles.section}>
    <MetricHeading caption={data ? 'Chạm vào chỉ số để xem lịch sử' : undefined} />
    {error !== undefined && <ErrorNotice message={errorMessage(error)} onRetry={retry} />}
    {data === undefined && error === undefined && <WearableSkeleton />}
    {data === null && <ThemedText type="body" themeColor="textSecondary">Chưa có dữ liệu sức khỏe.</ThemedText>}
    {data && <MetricGrid showDate readings={LIVE_METRICS.map((id) => ({ id, data: wearableReading(data, id) }))}
      onSelect={(metric) => { if (metric === 'heart' || metric === 'oxygen') setSelected(metric); }} />}
    {data !== undefined && error === undefined && <Button label={refreshing ? 'Đang tải lại…' : 'Làm mới chỉ số'}
      variant="outline" loading={refreshing} onPress={retry} />}
    {focused && data && selected && <WearableMetricHistory key={selected} id={selected} elderId={elderId}
      latest={wearableReading(data, selected)} {...DISPLAY[selected]} onClose={() => setSelected(undefined)} />}
  </View>;
}

function MetricHeading({ caption }: { caption?: string }) {
  return <View>
    <ThemedText type="subheading" accessibilityRole="header">Chỉ số sức khỏe</ThemedText>
    {caption && <ThemedText type="caption" themeColor="textSecondary">{caption}</ThemedText>}
  </View>;
}

function MetricGrid({ readings, onSelect, showDate = false }: {
  readings: { id: MetricId; data: MetricReading }[]; onSelect: (id: MetricId) => void; showDate?: boolean;
}) {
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

  return <View style={styles.grid}>
    {readings.map(({ id, data }, index) => <MetricRing key={id} id={id} index={index} data={data} elapsed={elapsed} onOpen={() => onSelect(id)} showDate={showDate} />)}
  </View>;
}

function MetricRing({ id, data, index, elapsed, onOpen, showDate }: {
  id: MetricId; data: MetricReading; index: number; elapsed: SharedValue<number>; onOpen: () => void; showDate: boolean;
}) {
  const theme = useTheme();
  const { name, icon, source, color } = DISPLAY[id];
  const value = data.values.join('/');
  const unit = HEALTH_METRICS[id].unit;
  const at = new Date(data.at);
  const time = showDate ? at.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : at.toLocaleTimeString('vi-VN');
  const delay = index * HealthMotion.staggerMs;
  const stroke = useAnimatedProps(() => {
    const progress = Math.min(1, Math.max(0, (elapsed.get() - delay) / HealthMotion.traceMs));
    return { strokeDashoffset: circumference * (1 - progress), opacity: progress > 0 ? 1 : 0 };
  });
  const reveal = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.max(0, (elapsed.get() - delay - HealthMotion.revealDelayMs) / HealthMotion.revealMs)),
  }));

  return (
    <Pressable style={styles.item} accessibilityRole="button" accessibilityHint="Mở lịch sử chỉ số"
      accessibilityLabel={`${name}, ${value} ${unit}, ${source}, ${time}`} onPress={onOpen}>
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
    </Pressable>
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
