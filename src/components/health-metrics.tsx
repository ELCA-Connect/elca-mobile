import { useIsFocused } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { HealthMetricHistory } from '@/components/health-metric-history';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts, HealthLayout, HealthMotion, Spacing } from '@/constants/theme';
import { useHealthSimulator } from '@/hooks/use-health-simulator';
import { useTheme } from '@/hooks/use-theme';
import { HEALTH_METRICS, readingAt, type MetricId } from '@/utils/health-metrics';

const DISPLAY: Record<MetricId, { name: string; icon: IconName; source: string }> = {
  heart: { name: 'Nhịp tim', icon: 'monitor-heart', source: 'Vòng đeo' },
  oxygen: { name: 'SpO₂', icon: 'droplet', source: 'Vòng đeo' },
  pressure: { name: 'Huyết áp', icon: 'pulse', source: 'Cập nhật' },
  glucose: { name: 'Đường huyết', icon: 'droplet-check', source: 'Cập nhật' },
};
const METRICS = Object.keys(DISPLAY) as MetricId[];
type RingView = ComponentRef<typeof View>;

export function HealthMetrics({ elderId }: { elderId: string }) {
  const now = useHealthSimulator(elderId);
  const focused = useIsFocused();
  const [selected, setSelected] = useState<{ id: MetricId; trigger: RingView | null }>();
  const [previousFocus, setPreviousFocus] = useState(focused);
  if (previousFocus !== focused) {
    setPreviousFocus(focused);
    if (!focused) setSelected(undefined);
  }

  return (
    <View style={styles.section}>
      <View>
        <ThemedText type="subheading" accessibilityRole="header">Chỉ số sức khỏe</ThemedText>
        <ThemedText type="caption" themeColor="textSecondary">Dữ liệu mô phỏng</ThemedText>
      </View>
      <View style={styles.grid}>
        {METRICS.map((id, index) => (
          <MetricRing key={id} id={id} index={index} elderId={elderId} now={now}
            onOpen={(trigger) => setSelected((current) => current ?? { id, trigger })} />
        ))}
      </View>
      {focused && selected && (
        <HealthMetricHistory id={selected.id} elderId={elderId} now={now} {...DISPLAY[selected.id]}
          onClose={() => {
            setSelected(undefined);
            requestAnimationFrame(() => {
              if (selected.trigger) AccessibilityInfo.sendAccessibilityEvent(selected.trigger, 'focus');
            });
          }} />
      )}
    </View>
  );
}

function MetricRing({ id, elderId, index, now, onOpen }: {
  id: MetricId; elderId: string; index: number; now: number; onOpen: (view: RingView | null) => void;
}) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const view = useRef<RingView>(null);
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  const { name, icon, source } = DISPLAY[id];
  const data = readingAt(elderId, id, now);
  const value = data.values.join('/');
  const unit = HEALTH_METRICS[id].unit;
  const time = new Date(data.at).toLocaleTimeString('vi-VN');

  function press(next: number) {
    scale.set(reduced ? 1 : withTiming(next, { duration: HealthMotion.pressDuration, reduceMotion: ReduceMotion.System }));
  }

  function enterRing() {
    'worklet';
    const delay = index * HealthMotion.ringStagger;
    const timing = { duration: HealthMotion.ringDuration, reduceMotion: ReduceMotion.System };
    return {
      initialValues: { opacity: 0, transform: [{ scale: HealthMotion.ringStart }] },
      animations: {
        opacity: withDelay(delay, withTiming(1, timing), ReduceMotion.System),
        transform: [{ scale: withDelay(delay, withTiming(1, timing), ReduceMotion.System) }],
      },
    };
  }

  return (
    <Pressable ref={view} style={styles.item} accessibilityRole="button"
      accessibilityLabel={`${name}, ${value} ${unit}, ${source}, ${time}`}
      accessibilityHint="Mở lịch sử chỉ số"
      onPress={() => onOpen(view.current)} onPressIn={() => press(HealthMotion.pressed)} onPressOut={() => press(1)}>
      <Animated.View style={[styles.ring, { backgroundColor: theme.surface }, animated]}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.border, { borderColor: theme.backgroundSelected }]}
          entering={reduced ? undefined : enterRing} />
        <Icon name={icon} size={HealthLayout.icon} color={theme.primary} />
        <ThemedText type="subheading" style={styles.number}>{value}</ThemedText>
        <ThemedText type="micro" themeColor="textSecondary">{unit}</ThemedText>
      </Animated.View>
      <ThemedText type="label" style={styles.label}>{name}</ThemedText>
      <ThemedText type="micro" themeColor="textSecondary" style={styles.label}>{source} • {time}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  section: { gap: Spacing.three },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.three },
  item: { width: '50%', alignItems: 'center', gap: Spacing.half, paddingHorizontal: Spacing.one },
  ring: { minWidth: HealthLayout.ring, minHeight: HealthLayout.ring, borderRadius: HealthLayout.ring,
    alignItems: 'center', justifyContent: 'center', padding: Spacing.two },
  border: { borderWidth: HealthLayout.ringStroke, borderRadius: HealthLayout.ring },
  number: { fontFamily: Fonts.bold, fontVariant: ['tabular-nums'] },
  label: { textAlign: 'center' },
});
