import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Defs, G, Line, Mask, Polyline, Rect, Text as SvgText } from 'react-native-svg';

import { Icon, type IconName } from '@/components/icon';
import { SegmentedControl } from '@/components/segmented-control';
import { ThemedText } from '@/components/themed-text';
import { Fonts, HealthLayout, HealthMotion, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { HEALTH_METRICS, historyAt, readingAt, type MetricId, type MetricPeriod, type MetricReading } from '@/utils/health-metrics';

const LABELS: Record<MetricPeriod, string> = { '24h': '24 giờ', '7d': '7 ngày', '30d': '30 ngày', '90d': '90 ngày' };
const SCALES: Record<MetricId, readonly [number, number]> = {
  heart: [60, 90], oxygen: [94, 100], pressure: [60, 140], glucose: [80, 130],
};
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedGroup = Animated.createAnimatedComponent(G);

function formatAt(at: number, period: MetricPeriod) {
  const date = new Date(at);
  return period === '24h' ? date.toLocaleTimeString('vi-VN')
    : date.toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function HealthMetricHistory({ id, elderId, now, name, icon, source, onClose }: {
  id: MetricId; elderId: string; now: number; name: string; icon: IconName; source: string; onClose: () => void;
}) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const { periods, unit } = HEALTH_METRICS[id];
  const [period, setPeriod] = useState<MetricPeriod>(periods[0]);
  const [expanded, setExpanded] = useState(false);
  const [shown, setShown] = useState(false);
  const [changedPeriod, setChangedPeriod] = useState(false);
  const closing = useRef(false);
  const title = useRef<ComponentRef<typeof Text>>(null);
  const card = useSharedValue(reduced ? 1 : 0);
  const scrim = useSharedValue(reduced ? 1 : 0);
  const overlayStyle = useAnimatedStyle(() => ({ opacity: scrim.get() }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: card.get(),
    transform: [{ scale: HealthMotion.cardStart + (1 - HealthMotion.cardStart) * card.get() }],
  }));
  const latest = readingAt(elderId, id, now);
  const points = historyAt(elderId, id, period, latest.at);

  function show() {
    if (closing.current) return;
    setShown(true);
    card.set(withTiming(1, { duration: HealthMotion.cardDuration, reduceMotion: ReduceMotion.System }));
    scrim.set(withTiming(1, { duration: HealthMotion.scrimDuration, reduceMotion: ReduceMotion.System }));
    if (title.current) AccessibilityInfo.sendAccessibilityEvent(title.current, 'focus');
  }

  function close() {
    if (closing.current) return;
    closing.current = true;
    if (reduced) {
      onClose();
      return;
    }
    scrim.set(withTiming(0, { duration: HealthMotion.closeDuration, reduceMotion: ReduceMotion.System }));
    card.set(withTiming(0, { duration: HealthMotion.closeDuration, reduceMotion: ReduceMotion.System }, (finished) => {
      if (finished) scheduleOnRN(onClose);
    }));
  }

  return (
    <Modal transparent animationType="none" onRequestClose={close} onShow={show}>
      <View style={styles.overlay}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }, overlayStyle]} />
        <Animated.View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: theme.surface }, cardStyle]}>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.header}>
              <Icon name={icon} size={HealthLayout.icon} color={theme.primary} />
              <View style={styles.title}>
                <Text ref={title} accessible accessibilityRole="header" style={[styles.heading, { color: theme.text }]}>{name}</Text>
                <ThemedText type="caption" themeColor="textSecondary">Dữ liệu mô phỏng</ThemedText>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng lịch sử" style={styles.close} onPress={close}>
                <Icon name="close" color={theme.primary} />
              </Pressable>
            </View>
            <View>
              <ThemedText type="subheading" style={styles.number} accessibilityLabel={spokenValue(latest.values, unit)}>
                {latest.values.join('/')} {unit}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">{source} • {new Date(latest.at).toLocaleTimeString('vi-VN')}</ThemedText>
            </View>
            <SegmentedControl label="Khoảng thời gian" options={periods.map((value) => ({ value, label: LABELS[value] }))}
              value={period} onChange={(next) => {
                if (next === period) return;
                setChangedPeriod(true);
                setPeriod(next);
              }} />
            <HistoryChart key={period} points={points} scale={SCALES[id]} period={period}
              shown={shown} reveal={!changedPeriod} />
            {id === 'pressure' && (
              <View style={styles.legend}>
                <ThemedText type="caption" themeColor="primary">━ Tâm thu</ThemedText>
                <ThemedText type="caption" themeColor="secondary">┄ Tâm trương</ThemedText>
              </View>
            )}
            <Pressable accessibilityRole="button" accessibilityState={{ expanded }} style={styles.listButton} onPress={() => setExpanded(!expanded)}>
              <ThemedText type="label" themeColor="primary">Các lần đo mẫu</ThemedText>
              <Icon name="expand-more" color={theme.primary} play={expanded} />
            </Pressable>
            {expanded && points.slice().reverse().map(({ at, values }) => (
              <View key={at} style={styles.reading}>
                <ThemedText type="caption" themeColor="textSecondary">{formatAt(at, period)}</ThemedText>
                <ThemedText type="label" style={styles.number} accessibilityLabel={spokenValue(values, unit)}>{values.join('/')} {unit}</ThemedText>
              </View>
            ))}
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

function spokenValue(values: readonly number[], unit: string) {
  return values.length === 2 ? `Tâm thu ${values[0]}, tâm trương ${values[1]} ${unit}` : `${values[0]} ${unit}`;
}

function HistoryChart({ points, scale, period, shown, reveal }: {
  points: MetricReading[]; scale: readonly [number, number]; period: MetricPeriod; shown: boolean; reveal: boolean;
}) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const width = HealthLayout.chartWidth;
  const height = HealthLayout.chartHeight;
  const inset = HealthLayout.chartInset;
  const progress = useSharedValue(reduced ? 1 : 0);
  const mask = useAnimatedProps(() => ({ x: reveal ? (progress.get() - 1) * width : 0 }));
  const lines = useAnimatedProps(() => ({ opacity: reveal ? 1 : progress.get() }));
  useEffect(() => {
    if (!reduced && shown) progress.set(withTiming(1, {
      duration: reveal ? HealthMotion.revealDuration : HealthMotion.periodDuration,
      easing: Easing.out(Easing.quad), reduceMotion: ReduceMotion.System,
    }));
  }, [progress, reduced, reveal, shown]);
  const first = points[0];
  const last = points[points.length - 1];
  const [min, max] = scale;
  const y = (value: number) => inset + (max - value) * (height - 2 * inset) / (max - min);
  const x = (at: number) => inset * 3 + (at - first.at) * (width - inset * 4) / (last.at - first.at);

  return (
    <View aria-hidden>
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ backgroundColor: theme.background }}>
          <Defs>
            <Mask id="health-reveal" x={0} y={0} width={width} height={height} maskUnits="userSpaceOnUse">
              <AnimatedRect animatedProps={mask} width={width} height={height} fill="white" />
            </Mask>
          </Defs>
          {[max, (min + max) / 2, min].map((value) => (
            <G key={value}>
              <Line x1={inset * 3} x2={width - inset} y1={y(value)} y2={y(value)} stroke={theme.outline} opacity={0.4} />
              <SvgText x={inset * 2} y={y(value) + 4} textAnchor="middle" fontFamily={Fonts.regular} fontSize={10} fill={theme.textSecondary}>{value}</SvgText>
            </G>
          ))}
          <AnimatedGroup mask="url(#health-reveal)" animatedProps={lines}>
            {first.values.map((_, line) => (
              <Polyline key={line}
                points={points.map(({ at, values }) => `${x(at)},${y(values[line])}`).join(' ')}
                fill="none" stroke={line ? theme.secondary : theme.primary} strokeWidth={HealthLayout.chartStroke}
                strokeDasharray={line ? [5, 4] : undefined} strokeLinejoin="round" strokeLinecap="round" />
            ))}
          </AnimatedGroup>
        </Svg>
      <View style={styles.reading}>
        <ThemedText type="micro" themeColor="textSecondary">{formatAt(first.at, period)}</ThemedText>
        <ThemedText type="micro" themeColor="textSecondary">{formatAt(last.at, period)}</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: Spacing.three },
  dialog: { width: '100%', maxWidth: HealthLayout.dialogWidth, maxHeight: '90%', borderRadius: Radius.card },
  content: { padding: Spacing.three, gap: Spacing.two },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  title: { flex: 1 },
  heading: { fontFamily: Fonts.bold, fontSize: 20, lineHeight: 26 },
  close: { minWidth: HealthLayout.touchTarget, minHeight: HealthLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  reading: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: Spacing.one },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  listButton: { minHeight: HealthLayout.touchTarget, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { fontVariant: ['tabular-nums'] },
});
