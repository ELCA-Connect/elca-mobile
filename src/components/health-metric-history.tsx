import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Text as SvgText } from 'react-native-svg';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { ErrorNotice } from '@/components/error-notice';
import { Icon, type IconName } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { WearableSkeleton } from '@/components/wearable-demo';
import { Fonts, HealthLayout, Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { usePagedList } from '@/hooks/use-paged-list';
import { useTheme } from '@/hooks/use-theme';
import { listHealthMeasurements } from '@/services/api';
import { ApiError } from '@/utils/api-request';
import { HEALTH_METRICS, historyAt, type MetricId, type MetricPeriod, type MetricReading } from '@/utils/health-metrics';
import { historyRange, orderMeasurements, wearableReading, type WearableMetric, type WearablePeriod } from '@/utils/wearable-health';

const PERIOD_LABELS: Record<MetricPeriod, string> = { '24h': '24 giờ', '7d': '7 ngày', '30d': '30 ngày', '90d': '90 ngày' };
const SCALES: Record<MetricId, readonly [number, number]> = {
  heart: [60, 90], oxygen: [94, 100], pressure: [60, 140], glucose: [80, 130],
};
const MARKERS = 6;
const LIVE_PERIODS = ['24h', '7d', '30d'] as const;
type HistoryHeading = { name: string; icon: IconName; color: ThemeColor; onClose: () => void };

function formatAt(at: number, period: MetricPeriod) {
  const date = new Date(at);
  const time = { hour: '2-digit', minute: '2-digit' } as const;
  return period === '24h' ? date.toLocaleTimeString('vi-VN', time)
    : date.toLocaleString('vi-VN', { ...time, day: '2-digit', month: '2-digit' });
}

export function HealthMetricHistory({ id, elderId, now, ...heading }: HistoryHeading & { id: MetricId; elderId: string; now: number }) {
  const theme = useTheme();
  const { unit } = HEALTH_METRICS[id];
  const periods: readonly MetricPeriod[] = HEALTH_METRICS[id].periods;
  const [period, setPeriod] = useState<MetricPeriod>(periods[0]);
  const [expanded, setExpanded] = useState(false);
  const history = historyAt(elderId, id, period, now);
  const lastIndex = history.length - 1;
  const points = Array.from({ length: MARKERS }, (_, index) => history[Math.round(index * lastIndex / (MARKERS - 1))]);
  const latest = history[lastIndex];
  return <HistoryDialog {...heading} id={id} latest={latest} demo>
    <PeriodPicker value={period} options={periods} onChange={setPeriod} />
    {id === 'pressure' && <View style={styles.legend}>
      <ThemedText type="caption" themeColor={heading.color}>━ Tâm thu</ThemedText>
      <ThemedText type="caption" themeColor="secondary">┄ Tâm trương</ThemedText>
    </View>}
    <HistoryPlot points={points} period={period} id={id} color={heading.color} />
    <ListCard>
      <ListRow title="Các lần đo mẫu" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}
        trailing={<Icon name="expand-more" color={theme.primary} play={expanded} />} />
      {expanded && points.slice().reverse().map(({ at, values }) => (
        <ListRow key={at} divided title={`${values.join('/')} ${unit}`} subtitle={formatAt(at, period)} />
      ))}
    </ListCard>
  </HistoryDialog>;
}

export function WearableMetricHistory({ id, elderId, latest, ...heading }: HistoryHeading & {
  id: WearableMetric; elderId: string; latest: MetricReading;
}) {
  const [period, setPeriod] = useState<WearablePeriod>('24h');
  const [windowEnd, setWindowEnd] = useState(Date.now);
  const page = usePagedList(`${elderId}/${period}/${windowEnd}`, (number) => listHealthMeasurements(elderId, {
    ...historyRange(period, windowEnd), page: number, size: 50, sort: ['measuredAt,desc'],
  }));
  const ordered = orderMeasurements(page.items);
  // ponytail: chart only loaded pages. Use backend buckets when full-period graphs need many samples.
  const points = ordered.map((measurement) => wearableReading(measurement, id));
  const unit = HEALTH_METRICS[id].unit;
  const invalidRange = page.cause instanceof ApiError && page.cause.code === 'HEALTH_MEASUREMENT_TIME_RANGE_INVALID';

  function choose(next: WearablePeriod) {
    if (next !== period) {
      setPeriod(next);
      setWindowEnd(Date.now());
    }
  }

  return <HistoryDialog {...heading} id={id} latest={latest}>
    <PeriodPicker value={period} options={LIVE_PERIODS} onChange={choose} />
    {points.length > 0 && <>
      {!page.done && <ThemedText type="caption" themeColor="textSecondary">Biểu đồ hiển thị các mẫu đã tải.</ThemedText>}
      <HistoryPlot points={points} period={period} id={id} color={heading.color} />
      <ListCard>
        {ordered.slice().reverse().map((measurement, index) => {
          const { at, values } = wearableReading(measurement, id);
          return <ListRow key={measurement.measurementId} divided={index > 0} title={`${values[0]} ${unit}`} subtitle={formatAt(at, period)} />;
        })}
      </ListCard>
    </>}
    {page.error ? <ErrorNotice message={invalidRange ? 'Khoảng thời gian chưa hợp lệ. Hãy chọn lại kỳ xem.' : page.error}
      onRetry={invalidRange ? () => { setPeriod('24h'); setWindowEnd(Date.now()); } : page.more} />
      : page.loading || (!page.done && !ordered.length) ? <WearableSkeleton />
      : page.done && !ordered.length ? <ThemedText type="body" themeColor="textSecondary">Chưa có số đo trong khoảng thời gian này.</ThemedText>
      : !page.done && <Button label="Xem thêm" variant="outline" onPress={page.more} />}
  </HistoryDialog>;
}

function PeriodPicker<T extends MetricPeriod>({ value, options, onChange }: { value: T; options: readonly T[]; onChange: (value: T) => void }) {
  return <ChoiceChips label="Khoảng thời gian" labelHidden value={value}
    options={options.map((period) => ({ value: period, label: PERIOD_LABELS[period] }))}
    onChange={(next) => {
      const selected = options.find((period) => period === next);
      if (selected) onChange(selected);
    }} />;
}

function HistoryDialog({ id, latest, name, icon, color, onClose, children, demo = false }: HistoryHeading & {
  id: MetricId; latest: MetricReading; children: ReactNode; demo?: boolean;
}) {
  const theme = useTheme();
  const unit = HEALTH_METRICS[id].unit;

  return (
    <Modal transparent onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: theme.scrim }]}>
        <ThemedView type="surface" style={styles.dialog} accessibilityViewIsModal>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
            <View style={styles.header}>
              <View style={styles.heading}>
                <Icon name={icon} color={theme[color]} />
                <ThemedText type="subheading" accessibilityRole="header" style={styles.title}>{name}</ThemedText>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng lịch sử" onPress={onClose}
                style={[styles.close, { borderColor: theme.border }]}>
                <Icon name="close" color={theme.primary} />
              </Pressable>
            </View>
            <View>
              <ThemedText type="cardTitle" themeColor={color} accessibilityLabel={id === 'pressure'
                ? `Tâm thu ${latest.values[0]}, tâm trương ${latest.values[1]} ${unit}` : undefined}>
                {latest.values.join('/')} {unit}
              </ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {new Date(latest.at).toLocaleString('vi-VN')}{demo ? ' • Dữ liệu mô phỏng' : ''}
              </ThemedText>
            </View>
            {children}
          </ScrollView>
        </ThemedView>
      </View>
    </Modal>
  );
}

function HistoryPlot({ points, period, id, color }: { points: MetricReading[]; period: MetricPeriod; id: MetricId; color: ThemeColor }) {
  const values = points.flatMap((point) => point.values);
  const base = SCALES[id];
  return <>
    <HistoryChart points={points} scale={[Math.min(base[0], ...values), Math.max(base[1], ...values)]} color={color} />
    <View style={styles.legend}>
      <ThemedText type="micro" themeColor="textSecondary">{formatAt(points[0].at, period)}</ThemedText>
      {points.length > 1 && <ThemedText type="micro" themeColor="textSecondary">{formatAt(points[points.length - 1].at, period)}</ThemedText>}
    </View>
  </>;
}

function HistoryChart({ points, scale, color }: { points: MetricReading[]; scale: readonly [number, number]; color: ThemeColor }) {
  const theme = useTheme();
  const { chartWidth, chartHeight, chartTop, chartLeft, chartRight, chartLabel, chartStroke, chartMarker } = HealthLayout;
  const [min, max] = scale;
  const first = points[0].at;
  const span = points[points.length - 1].at - first;
  const x = (at: number) => span ? chartLeft + (at - first) * (chartWidth - chartLeft - chartRight) / span : chartWidth / 2;
  const y = (value: number) => chartTop + (max - value) * (chartHeight - 2 * chartTop) / (max - min);
  const markers = points.length <= MARKERS ? points : Array.from({ length: MARKERS }, (_, index) =>
    points[Math.round(index * (points.length - 1) / (MARKERS - 1))]);

  return (
    <View style={[styles.chart, { backgroundColor: theme.background }]} aria-hidden>
      <Svg width="100%" height={chartHeight} viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
        {[max, (min + max) / 2, min].map((value) => (
          <G key={value}>
            <SvgText x={chartLeft - Spacing.two} y={y(value) + Spacing.one} textAnchor="end" fontSize={chartLabel}
              fontFamily={Fonts.regular} fill={theme.textSecondary}>{value}</SvgText>
            <Line x1={chartLeft} x2={chartWidth - chartRight} y1={y(value)} y2={y(value)} stroke={theme.border} />
          </G>
        ))}
        {points.length > 1 && points[0].values.map((_, series) => {
          const stroke = theme[series === 0 ? color : 'secondary'];
          return (
            <Polyline key={series} points={points.map(({ at, values }) => `${x(at)},${y(values[series])}`).join(' ')}
              fill="none" stroke={stroke} strokeWidth={chartStroke} strokeLinejoin="round"
              strokeDasharray={series === 0 ? undefined : [chartLabel / 2, chartStroke * 2]} />
          );
        })}
        {markers.map(({ at, values }, index) => values.map((value, series) => (
          <Circle key={`${index}-${series}`} cx={x(at)} cy={y(value)} r={chartMarker} fill={theme[series === 0 ? color : 'secondary']} />
        )))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, padding: Spacing.three, justifyContent: 'center' },
  dialog: { maxWidth: HealthLayout.historyWidth, width: '100%', maxHeight: '100%', alignSelf: 'center', borderRadius: Radius.card, overflow: 'hidden' },
  scroll: { flexShrink: 1 },
  content: { padding: Spacing.three, gap: Spacing.twoHalf },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  heading: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  title: { flexShrink: 1 },
  close: { minWidth: HealthLayout.touchTarget, minHeight: HealthLayout.touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.button, borderWidth: 1 },
  chart: { borderRadius: Radius.button },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: Spacing.two },
});
