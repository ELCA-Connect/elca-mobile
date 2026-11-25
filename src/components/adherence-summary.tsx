import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, ReportLayout, Spacing, cardShadow, type ThemeColor } from '@/constants/theme';
import { useCountUp } from '@/hooks/use-count-up';
import { useTheme } from '@/hooks/use-theme';
import { adherenceMessage, type ReportCounts } from '@/utils/reports';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RADIUS = (ReportLayout.donut - ReportLayout.donutStroke) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const STATS: { key: 'taken' | 'missed' | 'skipped' | 'pending'; label: string; color: ThemeColor }[] = [
  { key: 'taken', label: 'Đã uống', color: 'primary' },
  { key: 'missed', label: 'Bị lỡ', color: 'warning' },
  { key: 'skipped', label: 'Bỏ qua', color: 'outline' },
  { key: 'pending', label: 'Đang chờ', color: 'pending' },
];

/** The adherence card: donut, doses taken, one sentence, then the four counts. Numbers move from their last values. */
export function AdherenceSummary({ report }: { report: ReportCounts }) {
  const theme = useTheme();
  const [progress, shown] = useCountUp(report.percentage ?? 0, ReportLayout.donutDuration);
  const arc = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.get() / 100),
    strokeOpacity: progress.get() < 0.5 ? 0 : 1,
  }));
  const none = report.percentage === undefined;
  const tone: ThemeColor = none ? 'textSecondary' : report.warning ? 'warningStrong' : 'primary';

  return (
    <ThemedView type="surface" style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      <ThemedText type="overline" themeColor="textSecondary">Tuân thủ uống thuốc</ThemedText>
      <View style={styles.top}>
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={none ? 'Tuân thủ: chưa có dữ liệu' : `Tuân thủ ${report.percentage}%, ${report.taken} trên ${report.total} liều đã uống`}
          style={styles.donut}>
          <Svg width={ReportLayout.donut} height={ReportLayout.donut} style={styles.rotate}>
            <Circle cx={ReportLayout.donut / 2} cy={ReportLayout.donut / 2} r={RADIUS} fill="none"
              stroke={theme.backgroundSelected} strokeWidth={ReportLayout.donutStroke} />
            <AnimatedCircle cx={ReportLayout.donut / 2} cy={ReportLayout.donut / 2} r={RADIUS} fill="none"
              stroke={report.warning ? theme.warning : theme.primary} strokeWidth={ReportLayout.donutStroke}
              strokeLinecap="round" strokeDasharray={CIRCUMFERENCE} animatedProps={arc} />
          </Svg>
          <View style={[StyleSheet.absoluteFill, styles.center]}>
            <ThemedText themeColor={tone} style={styles.value}>{none ? '—' : `${shown}%`}</ThemedText>
          </View>
        </View>
        <View style={styles.text}>
          <ThemedText type="label">{report.total ? `${report.taken}/${report.total} liều đã uống` : 'Chưa có dữ liệu'}</ThemedText>
          <ThemedText type="caption" themeColor={tone}>{adherenceMessage(report)}</ThemedText>
          {report.pending ? <ThemedText type="micro" themeColor="textSecondary">Chưa tính {report.pending} liều đang chờ.</ThemedText> : null}
        </View>
      </View>
      <View style={styles.grid}>
        {STATS.map((stat) => <Stat key={stat.key} value={report[stat.key]} label={stat.label} color={theme[stat.color]} />)}
      </View>
    </ThemedView>
  );
}

function Stat({ value, label, color }: { value: number; label: string; color: string }) {
  const theme = useTheme();
  const [, shown] = useCountUp(value, ReportLayout.countDuration);
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={[styles.stat, { backgroundColor: theme.background }]}>
      <View style={styles.statRow}>
        <View style={[styles.mark, { backgroundColor: color }]} />
        <ThemedText style={styles.statValue}>{shown}</ThemedText>
      </View>
      <ThemedText type="caption" themeColor="textSecondary">{label}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: Spacing.three, gap: Spacing.twoHalf, borderWidth: 1, borderRadius: Radius.card },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  donut: { width: ReportLayout.donut, height: ReportLayout.donut },
  rotate: { transform: [{ rotate: '-90deg' }] },
  center: { alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: Fonts.bold, fontSize: ReportLayout.donutValue, lineHeight: ReportLayout.donutValueLine, fontVariant: ['tabular-nums'] },
  text: { flex: 1, minWidth: 0, gap: Spacing.one },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginTop: Spacing.one },
  stat: { flexBasis: '45%', flexGrow: 1, minHeight: ReportLayout.statMinHeight, padding: Spacing.twoHalf, borderRadius: Radius.button, gap: Spacing.half },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  mark: { width: ReportLayout.statMark, height: ReportLayout.statMark, borderRadius: ReportLayout.statMarkRadius },
  statValue: { fontFamily: Fonts.bold, fontSize: ReportLayout.statValue, lineHeight: ReportLayout.statValueLine, fontVariant: ['tabular-nums'] },
});
