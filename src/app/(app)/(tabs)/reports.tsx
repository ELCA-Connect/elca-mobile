import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ElderTab } from '@/components/elder-tab';
import { ErrorNotice } from '@/components/error-notice';
import { ListCard, ListRow } from '@/components/list-card';
import { SegmentedControl } from '@/components/segmented-control';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, ReportLayout, Spacing, cardShadow, type ThemeColor } from '@/constants/theme';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';
import { useTheme } from '@/hooks/use-theme';
import { getAppointments, getElderIntakes, type AppointmentStatus, type ElderProfile, type MedicationIntake } from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { dayMonth, timeOf, weekdayShort } from '@/utils/format';
import { PAGE_SIZE, readDoses } from '@/utils/intakes';
import { appointmentReportRange, buildMedicationReport, exceptionsByMedication, REPORT_MAX_PAGES, reportBounds, reportWeeks } from '@/utils/reports';

const STATUS_LABELS = { SCHEDULED: 'Sắp tới', COMPLETED: 'Đã khám', CANCELLED: 'Đã hủy' } as const;
const TONES: Record<MedicationIntake['status'], ThemeColor> = {
  TAKEN: 'primary', MISSED: 'warning', SKIPPED: 'outline', PENDING: 'backgroundSelected', CANCELLED: 'neutralSoft',
};
export default function ReportsScreen() {
  const [period, setPeriod] = useState<'7' | '30'>('7');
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
  const range = reportBounds(period === '7' ? 7 : 30, new Date(clock));
  return <ElderTab>{(elder) => <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
    <ThemedText type="heading">Báo cáo</ThemedText>
    <SegmentedControl label="Kỳ báo cáo" value={period} options={[{ value: '7', label: '7 ngày qua' }, { value: '30', label: '30 ngày qua' }]} onChange={setPeriod} />
    <Report key={`${range.start}:${elder.id}`} elder={elder} start={range.start} end={range.end} revision={clock} />
  </ScrollView>}</ElderTab>;
}
function Report({ elder, start, end, revision }: { elder: ElderProfile; start: number; end: number; revision: number }) {
  const theme = useTheme();
  const focused = useIsFocused();
  const [data, setData] = useState<ReturnType<typeof buildMedicationReport>>();
  const [counts, setCounts] = useState<Record<AppointmentStatus, number>>();
  const [error, setError] = useState<string>();
  const [appointmentError, setAppointmentError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!focused) return;
    let active = true;
    readDoses((page) => getElderIntakes(elder.id, {
      from: new Date(start).toISOString(), to: new Date(end).toISOString(), page, size: PAGE_SIZE,
    }), REPORT_MAX_PAGES).then(
      (items) => { if (active) { setData(buildMedicationReport(items, start, end)); setError(undefined); } },
      (caught: unknown) => { if (active) { setData(undefined); setError(caught instanceof Error && caught.message.startsWith('Không đọc đủ') ? caught.message : errorMessage(caught)); } },
    );
    Promise.all((['SCHEDULED', 'COMPLETED', 'CANCELLED'] as const).map(async (status) => {
      const range = appointmentReportRange(status, { from: new Date(start).toISOString(), to: new Date(end).toISOString() });
      const page = await getAppointments(elder.id, { status, ...range, size: 1 });
      return [status, page.totalElements] as const;
    })).then((found) => { if (active) { setCounts(Object.fromEntries(found) as Record<AppointmentStatus, number>); setAppointmentError(undefined); } },
      (caught: unknown) => { if (active) { setCounts(undefined); setAppointmentError(errorMessage(caught)); } });
    return () => { active = false; };
  }, [focused, elder.id, start, end, revision, attempt]);
  const retry = () => { setError(undefined); setAppointmentError(undefined); setAttempt((value) => value + 1); };
  const exceptions = data ? exceptionsByMedication(data.exceptions) : undefined;
  const openMedication = (medicationId: string) => router.push({ pathname: '/elder/[id]/medications/[medicationId]', params: { id: elder.id, medicationId } });
  return <>
    {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
    {!data && !error ? <Skeleton width="100%" height={Spacing.six * 3} radius={Radius.card} /> : null}
    {data ? <>
      <ThemedView type="surface" style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
        <ThemedText type="overline" themeColor="textSecondary">Tuân thủ uống thuốc</ThemedText>
        <View style={styles.metricRow}>
          <ThemedText style={[styles.metric, { color: data.warning ? theme.warningStrong : theme.primary }]}>{data.percentage === undefined ? 'Chưa có dữ liệu' : `${data.percentage}%`}</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary">{data.taken}/{data.total} liều đã uống</ThemedText>
        </View>
        <View style={styles.legend}>{(['TAKEN', 'MISSED', 'SKIPPED', 'PENDING'] as const).map((status) => <ThemedText key={status} type="micro" themeColor="textSecondary">{{ TAKEN: `Đã uống ${data.taken}`, MISSED: `Bị lỡ ${data.missed}`, SKIPPED: `Bỏ qua ${data.skipped}`, PENDING: `Đang chờ ${data.pending}` }[status]}</ThemedText>)}</View>
        {reportWeeks(data.days).map((week) => <View key={week[0].start} style={styles.week}>{week.map((day) => <View key={day.start} style={styles.day} accessible accessibilityLabel={`${new Date(day.start).toLocaleDateString('vi-VN')}: ${day.intakes.map((item) => `${timeOf(item.scheduledAt)} ${item.medicationName} ${({ TAKEN: 'Đã uống', MISSED: 'Bị lỡ', SKIPPED: 'Bỏ qua', PENDING: 'Đang chờ', CANCELLED: 'Đã hủy' })[item.status]}`).join(', ') || 'Không có liều'}`}>
          <View style={styles.dayCells}>{day.intakes.map((item) => <View key={item.intakeId} style={[styles.cell, { backgroundColor: theme[TONES[item.status]], borderColor: theme.outline }, item.status === 'PENDING' && styles.pending]} />)}</View>
          <ThemedText type="micro" themeColor="textSecondary">{weekdayShort(new Date(day.start))}</ThemedText>
          <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(day.start))}</ThemedText>
        </View>)}{Array.from({ length: 7 - week.length }, (_, index) => <View key={`spacer-${index}`} style={styles.day} />)}</View>)}
      </ThemedView>
      <ThemedText type="cardTitle" accessibilityRole="header">Theo từng thuốc</ThemedText>
      <ListCard>{data.medications.length ? data.medications.map((item, index) => <Pressable key={item.medicationId} accessibilityRole="button" accessibilityLabel={`${item.name}, ${item.percentage === undefined ? 'Chưa có dữ liệu' : `${item.percentage}%`}`} onPress={() => openMedication(item.medicationId)} style={[styles.medication, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
        <View style={styles.metricRow}><ThemedText type="label" style={styles.flex}>{item.name}</ThemedText><ThemedText type="caption">{item.percentage === undefined ? '—' : `${item.percentage}%`}</ThemedText></View>
        <View style={[styles.bar, { backgroundColor: theme.backgroundSelected }]}><View style={{ height: '100%', width: `${item.percentage ?? 0}%`, backgroundColor: item.warning ? theme.warning : theme.primary }} /></View>
      </Pressable>) : <ListRow title="Chưa có liều trong kỳ" />}</ListCard>
      <ThemedText type="cardTitle" accessibilityRole="header">Liều bị lỡ & bỏ qua</ThemedText>
      {exceptions?.sentence ? <ThemedText type="body" themeColor="textSecondary">{exceptions.sentence}</ThemedText> : null}
      <ListCard>{exceptions?.medications.length ? exceptions.medications.map((item, index) => <ListRow key={item.medicationId} divided={index > 0} title={item.name} subtitle={[[item.missed ? `${item.missed} lần bị lỡ` : '', item.skipped ? `${item.skipped} lần bỏ qua` : ''].filter(Boolean).join(', '), `gần nhất ${dayMonth(item.lastAt)} ${timeOf(item.lastAt)}`, item.lastNote].filter(Boolean).join(' • ')} onPress={() => openMedication(item.medicationId)} />) : <ListRow title="Không có liều bị lỡ hoặc bỏ qua trong kỳ" />}</ListCard>
    </> : null}
    <ThemedText type="cardTitle" accessibilityRole="header">Lịch khám</ThemedText>
    {appointmentError ? <ErrorNotice message={appointmentError} onRetry={retry} /> : null}
    {!counts && !appointmentError ? <Skeleton width="100%" height={Spacing.six} radius={Radius.card} /> : null}
    {counts ? <View style={styles.appointments}>{(['SCHEDULED', 'COMPLETED', 'CANCELLED'] as const).map((status) => <Pressable key={status} accessibilityRole="button" accessibilityLabel={`${STATUS_LABELS[status]}, ${counts[status]} lịch trong kỳ`} onPress={() => router.navigate({ pathname: '/schedule', params: { view: 'appointments', status, from: new Date(start).toISOString(), to: new Date(end).toISOString() } })} style={[styles.count, { backgroundColor: theme.surface, borderColor: theme.border }]}><ThemedText type="subheading" themeColor={status === 'SCHEDULED' ? 'primary' : 'text'}>{counts[status]}</ThemedText><ThemedText type="micro" themeColor="textSecondary">{STATUS_LABELS[status]}</ThemedText></Pressable>)}</View> : null}
  </>;
}
const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.three },
  card: { padding: Spacing.three, gap: Spacing.twoHalf, borderWidth: 1, borderRadius: Radius.card },
  metricRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: Spacing.two },
  metric: { fontFamily: Fonts.bold, fontSize: ReportLayout.metricSize, lineHeight: ReportLayout.metricLine, flexShrink: 1 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.twoHalf },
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
});
