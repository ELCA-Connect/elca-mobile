import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { LinearTransition, ReduceMotion } from 'react-native-reanimated';
import { AdherenceSummary } from '@/components/adherence-summary';
import { DaySheet } from '@/components/day-sheet';
import { ElderTab } from '@/components/elder-tab';
import { Enter } from '@/components/enter';
import { ErrorNotice } from '@/components/error-notice';
import { ListCard, ListRow } from '@/components/list-card';
import { SegmentedControl } from '@/components/segmented-control';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { WeekTimeline } from '@/components/week-timeline';
import { Radius, ReportLayout, Spacing, cardShadow, type ThemeColor } from '@/constants/theme';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';
import { useTheme } from '@/hooks/use-theme';
import { getAppointments, getElderIntakes, type AppointmentStatus, type ElderProfile, type MedicationIntake } from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { dayMonth, timeOf, weekdayShort } from '@/utils/format';
import { PAGE_SIZE, readDoses } from '@/utils/intakes';
import { appointmentReportRange, buildMedicationReport, exceptionsByMedication, INTAKE_STATUS_LABEL, REPORT_MAX_PAGES, reportBounds, reportWeeks, type ReportDay } from '@/utils/reports';

type Period = '7' | '30';
const STATUS_LABELS = { SCHEDULED: 'Sắp tới', COMPLETED: 'Đã khám', CANCELLED: 'Đã hủy' } as const;
const TONES: Record<MedicationIntake['status'], ThemeColor> = {
  TAKEN: 'primary', MISSED: 'warning', SKIPPED: 'outline', PENDING: 'backgroundSelected', CANCELLED: 'neutralSoft',
};
// Cards below a growing or shrinking card slide to their new place instead of jumping.
const smooth = LinearTransition.duration(ReportLayout.heightDuration).reduceMotion(ReduceMotion.System);

export default function ReportsScreen() {
  const [period, setPeriod] = useState<Period>('7');
  const [clock, setClock] = useState(() => Date.now());
  const focused = useIsFocused();
  const bottom = useTabContentInset();
  useEffect(() => {
    if (!focused) return;
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      const now = new Date();
      setClock(now.getTime());
      const end = reportBounds(7, now).end;
      clearTimeout(timer);
      timer = setTimeout(update, Math.max(1, end - Date.now()));
    }
    // Foreground and focus are external refresh events; preserve the selected reporting period.
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') update(); });
    const initial = setTimeout(update, 0);
    return () => { clearTimeout(initial); clearTimeout(timer); subscription.remove(); };
  }, [focused]);
  return <ElderTab>{(elder) => <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
    <ThemedText type="heading">Báo cáo</ThemedText>
    <Enter index={0}>
      <SegmentedControl label="Kỳ báo cáo" value={period} options={[{ value: '7', label: '7 ngày qua' }, { value: '30', label: '30 ngày qua' }]} onChange={setPeriod} />
    </Enter>
    <Report key={elder.id} elder={elder} period={period} revision={clock} />
  </ScrollView>}</ElderTab>;
}

function Report({ elder, period, revision }: { elder: ElderProfile; period: Period; revision: number }) {
  const theme = useTheme();
  const focused = useIsFocused();
  const [items, setItems] = useState<MedicationIntake[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [openDay, setOpenDay] = useState<ReportDay>();
  const month = reportBounds(30, new Date(revision));
  const range = reportBounds(period === '7' ? 7 : 30, new Date(revision));
  // One read covers both periods, so switching only recounts and the numbers move from their old values.
  useEffect(() => {
    if (!focused) return;
    let active = true;
    readDoses((page) => getElderIntakes(elder.id, {
      from: new Date(month.start).toISOString(), to: new Date(month.end).toISOString(), page, size: PAGE_SIZE,
    }), REPORT_MAX_PAGES).then(
      (found) => { if (active) { setItems(found); setError(undefined); } },
      (caught: unknown) => { if (active) { setItems(undefined); setError(caught instanceof Error && caught.message.startsWith('Không đọc đủ') ? caught.message : errorMessage(caught)); } },
    );
    return () => { active = false; };
  }, [focused, elder.id, month.start, month.end, revision, attempt]);
  const retry = () => { setError(undefined); setAttempt((value) => value + 1); };
  const data = items ? buildMedicationReport(items, range.start, range.end) : undefined;
  const exceptions = data ? exceptionsByMedication(data.exceptions) : undefined;
  const openMedication = (medicationId: string) => router.push({ pathname: '/elder/[id]/medications/[medicationId]', params: { id: elder.id, medicationId } });
  const card = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }];
  return <>
    {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
    {!data && !error ? <ReportSkeleton period={period} /> : null}
    {data ? <>
      <Enter index={1}><AdherenceSummary report={data} /></Enter>
      <Enter index={2}>
        <Animated.View layout={smooth} style={card}>
          <View style={styles.historyHead}>
            <ThemedText type="cardTitle" accessibilityRole="header" style={styles.flex}>Lịch sử uống thuốc</ThemedText>
            <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(range.start))} – {dayMonth(new Date(range.end - 1))}</ThemedText>
          </View>
          {period === '7'
            ? <WeekTimeline days={data.days} selected={openDay?.start} onOpen={setOpenDay} />
            : <DoseGrid days={data.days} />}
        </Animated.View>
      </Enter>
      <Enter index={3}>
        <Animated.View layout={smooth} style={styles.section}>
          <ThemedText type="cardTitle" accessibilityRole="header">Theo từng thuốc</ThemedText>
          <ListCard>{data.medications.length ? data.medications.map((item, index) => <Pressable key={item.medicationId} accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.percentage === undefined ? 'Chưa có dữ liệu' : `${item.percentage}%`}`} onPress={() => openMedication(item.medicationId)} style={[styles.medication, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
            <View style={styles.metricRow}><ThemedText type="label" style={styles.flex}>{item.name}</ThemedText><ThemedText type="caption">{item.percentage === undefined ? '—' : `${item.percentage}%`}</ThemedText></View>
            <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}><View style={{ height: '100%', width: `${item.percentage ?? 0}%`, backgroundColor: item.warning ? theme.warning : theme.primary }} /></View>
          </Pressable>) : <ListRow title="Chưa có liều trong kỳ" />}</ListCard>
          <ThemedText type="cardTitle" accessibilityRole="header">Liều bị lỡ & bỏ qua</ThemedText>
          {exceptions?.sentence ? <ThemedText type="body" themeColor="textSecondary">{exceptions.sentence}</ThemedText> : null}
          <ListCard>{exceptions?.medications.length ? exceptions.medications.map((item, index) => <ListRow key={item.medicationId} divided={index > 0} title={item.name} subtitle={[[item.missed ? `${item.missed} lần bị lỡ` : '', item.skipped ? `${item.skipped} lần bỏ qua` : ''].filter(Boolean).join(', '), `gần nhất ${dayMonth(item.lastAt)} ${timeOf(item.lastAt)}`, item.lastNote].filter(Boolean).join(' • ')} onPress={() => openMedication(item.medicationId)} />) : <ListRow title="Không có liều bị lỡ hoặc bỏ qua trong kỳ" />}</ListCard>
        </Animated.View>
      </Enter>
      <DaySheet day={openDay} onClose={() => setOpenDay(undefined)} />
    </> : null}
    <Animated.View layout={smooth} style={styles.section}>
      <AppointmentCounts key={range.start} elderId={elder.id} start={range.start} end={range.end} />
    </Animated.View>
  </>;
}

/** Appointments per status in the period. Remounted per period, so it shows its own skeleton while it reloads. */
function AppointmentCounts({ elderId, start, end }: { elderId: string; start: number; end: number }) {
  const theme = useTheme();
  const focused = useIsFocused();
  const [counts, setCounts] = useState<Record<AppointmentStatus, number>>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!focused) return;
    let active = true;
    Promise.all((['SCHEDULED', 'COMPLETED', 'CANCELLED'] as const).map(async (status) => {
      const range = appointmentReportRange(status, { from: new Date(start).toISOString(), to: new Date(end).toISOString() });
      const page = await getAppointments(elderId, { status, ...range, size: 1 });
      return [status, page.totalElements] as const;
    })).then((found) => { if (active) { setCounts(Object.fromEntries(found) as Record<AppointmentStatus, number>); setError(undefined); } },
      (caught: unknown) => { if (active) { setCounts(undefined); setError(errorMessage(caught)); } });
    return () => { active = false; };
  }, [focused, elderId, start, end, attempt]);
  return <>
    <ThemedText type="cardTitle" accessibilityRole="header">Lịch khám</ThemedText>
    {error ? <ErrorNotice message={error} onRetry={() => { setError(undefined); setAttempt((value) => value + 1); }} /> : null}
    {!counts && !error ? <Skeleton width="100%" height={Spacing.six} radius={Radius.card} /> : null}
    {counts ? <View style={styles.appointments}>{(['SCHEDULED', 'COMPLETED', 'CANCELLED'] as const).map((status) => <Pressable key={status} accessibilityRole="button" accessibilityLabel={`${STATUS_LABELS[status]}, ${counts[status]} lịch trong kỳ`} onPress={() => router.navigate({ pathname: '/schedule', params: { view: 'appointments', status, from: new Date(start).toISOString(), to: new Date(end).toISOString() } })} style={[styles.count, { backgroundColor: theme.surface, borderColor: theme.border }]}><ThemedText type="subheading" themeColor={status === 'SCHEDULED' ? 'primary' : 'text'}>{counts[status]}</ThemedText><ThemedText type="micro" themeColor="textSecondary">{STATUS_LABELS[status]}</ThemedText></Pressable>)}</View> : null}
  </>;
}

/** The final layout in grey: summary card (donut, three lines, four tiles), then the history card. */
function ReportSkeleton({ period }: { period: Period }) {
  const theme = useTheme();
  const card = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }];
  return <View accessibilityLabel="Đang tải báo cáo" style={styles.section}>
    <View style={card}>
      <View style={styles.skeletonTop}>
        <Skeleton width={ReportLayout.donut} height={ReportLayout.donut} radius={ReportLayout.donut / 2} />
        <View style={[styles.flex, styles.skeletonLines]}>
          <Skeleton width="60%" height={Spacing.three} />
          <Skeleton width="85%" height={Spacing.four} />
          <Skeleton width="90%" height={Spacing.three} />
        </View>
      </View>
      <View style={styles.skeletonGrid}>{[0, 1, 2, 3].map((key) => <View key={key} style={styles.skeletonTile}><Skeleton width="100%" height={ReportLayout.statMinHeight} radius={Radius.button} /></View>)}</View>
    </View>
    <View style={card}>
      <Skeleton width="45%" height={Spacing.four} />
      <Skeleton width="100%" height={period === '7' ? ReportLayout.skeletonWeek : ReportLayout.skeletonMonth} radius={Radius.button} />
    </View>
  </View>;
}

// ponytail: the old per-dose grid, kept until Tasks 4–5 replace it with the timeline and the chart.
function DoseGrid({ days }: { days: ReportDay[] }) {
  const theme = useTheme();
  return <>{reportWeeks(days).map((week) => <View key={week[0].start} style={styles.week}>{week.map((day) => <View key={day.start} style={styles.day} accessible accessibilityLabel={`${new Date(day.start).toLocaleDateString('vi-VN')}: ${day.intakes.map((item) => `${timeOf(item.scheduledAt)} ${item.medicationName} ${INTAKE_STATUS_LABEL[item.status]}`).join(', ') || 'Không có liều'}`}>
    <View style={styles.dayCells}>{day.intakes.map((item) => <View key={item.intakeId} style={[styles.cell, { backgroundColor: theme[TONES[item.status]], borderColor: theme.outline }, item.status === 'PENDING' && styles.pending]} />)}</View>
    <ThemedText type="micro" themeColor="textSecondary">{weekdayShort(new Date(day.start))}</ThemedText>
    <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(day.start))}</ThemedText>
  </View>)}{Array.from({ length: 7 - week.length }, (_, index) => <View key={`spacer-${index}`} style={styles.day} />)}</View>)}</>;
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.three },
  card: { padding: Spacing.three, gap: Spacing.twoHalf, borderWidth: 1, borderRadius: Radius.card },
  section: { gap: Spacing.three },
  historyHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two },
  metricRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: Spacing.two },
  week: { flexDirection: 'row', gap: Spacing.two },
  day: { flexBasis: 0, flexGrow: 1, gap: Spacing.one, alignItems: 'stretch' },
  dayCells: { flex: 1, gap: Spacing.one },
  cell: { height: ReportLayout.cellHeight, borderRadius: ReportLayout.cellRadius },
  pending: { borderWidth: 1, borderStyle: 'dashed' },
  flex: { flex: 1 },
  medication: { minHeight: ReportLayout.touchTarget, padding: Spacing.three, gap: Spacing.two },
  bar: { height: Spacing.two, borderRadius: Radius.input, overflow: 'hidden' },
  appointments: { flexDirection: 'row', gap: Spacing.two },
  count: { flex: 1, minHeight: ReportLayout.touchTarget, alignItems: 'center', justifyContent: 'center', padding: Spacing.twoHalf, gap: Spacing.one, borderWidth: 1, borderRadius: Radius.card },
  skeletonTop: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three },
  skeletonLines: { gap: Spacing.twoHalf },
  skeletonGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  skeletonTile: { flexBasis: '45%', flexGrow: 1 },
});
