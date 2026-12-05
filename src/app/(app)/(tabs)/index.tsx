import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { DateBlock } from '@/components/date-block';
import { DoseRow } from '@/components/dose-row';
import { ElderTab } from '@/components/elder-tab';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { HealthMetrics, WearableHealth } from '@/components/health-metrics';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/skeleton';
import { StatusPill } from '@/components/status-pill';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { healthDemoEnabled } from '@/constants/env';
import { Fonts, HomeLayout, Radius, Spacing, cardShadow, type ThemeColor } from '@/constants/theme';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';
import { useTheme } from '@/hooks/use-theme';
import {
  canEdit, getAppointments, getElderIntakes, getMedications, getNotifications, markIntakeTaken, skipIntake,
  type AppNotification, type Appointment, type ElderProfile, type Medication, type MedicationIntake,
} from '@/services/api';
import { openFromPush } from '@/services/notification-links';
import { refreshUnread } from '@/services/unread';
import { ApiError, errorMessage } from '@/utils/api-request';
import { placeLine, whenText } from '@/utils/appointments';
import { loadTodayDoses, summarizeToday } from '@/utils/home';
import { dayBounds, noteBody, PAGE_SIZE, readDoses } from '@/utils/intakes';
import { inboxSource, notificationLabel, severityTone, subline, typeIcon } from '@/utils/notifications';

type Day = ReturnType<typeof dayBounds> & { revision: number };
type Remote<T> = { data?: T; error?: string; loading: boolean };
type Today = { medications: Medication[]; intakes: MedicationIntake[] };

export default function HomeScreen() {
  const theme = useTheme();
  const bottom = useTabContentInset();
  const focused = useIsFocused();
  const [day, setDay] = useState<Day>(() => ({ ...dayBounds(), revision: 0 }));

  useEffect(() => {
    if (!focused) return;
    let timer: ReturnType<typeof setTimeout>;
    function update(refresh: boolean) {
      clearTimeout(timer);
      const bounds = dayBounds();
      setDay((previous) => refresh || previous.start !== bounds.start
        ? { ...bounds, revision: previous.revision + 1 } : previous);
      timer = setTimeout(() => update(true), Math.max(1, bounds.end - Date.now()));
    }
    if (AppState.currentState === 'active' || AppState.currentState === null) update(false);
    const subscription = AppState.addEventListener('change', (state) => {
      clearTimeout(timer);
      if (state === 'active') update(true);
    });
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [focused]);

  return (
    <ElderTab>
      {(elder) => (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
          {healthDemoEnabled ? <HealthMetrics elderId={elder.id} /> : <WearableHealth elderId={elder.id} />}
          <ListCard>
            <ListRow title="Vòng tay" leading={<Icon name="pulse" color={theme.primary} />}
              trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
              onPress={() => router.push({ pathname: '/elder/[id]/wearables', params: { id: elder.id } })} />
            <ListRow divided title="Cảnh báo thiết bị" leading={<Icon name="notifications" color={theme.primary} />}
              trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
              onPress={() => router.push({ pathname: '/elder/[id]/device-alerts', params: { id: elder.id } })} />
          </ListCard>
          <Overview key={day.start} elder={elder} day={day} />
        </ScrollView>
      )}
    </ElderTab>
  );
}

function Overview({ elder, day }: { elder: ElderProfile; day: Day }) {
  const focused = useIsFocused();
  const theme = useTheme();
  const [today, setToday] = useState<Remote<Today>>({ loading: true });
  const [appointment, setAppointment] = useState<Remote<Appointment | null>>({ loading: true });
  const [notifications, setNotifications] = useState<Remote<AppNotification[]>>({ loading: true });
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(false);
  const recorded = useRef(new Map<string, MedicationIntake>());
  const [actionError, setActionError] = useState<string>();
  const [skipping, setSkipping] = useState<MedicationIntake>();
  const [note, setNote] = useState('');
  const [skipError, setSkipError] = useState<string>();
  const canRecord = canEdit(elder.currentUserRole);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!focused) return;
    let active = true;
    const updates = new Map<string, MedicationIntake>();
    recorded.current = updates;
    refreshUnread();

    loadTodayDoses(
      (page) => getMedications(elder.id, { status: 'ACTIVE', page, size: 100, sort: ['name,asc'] }),
      () => readDoses((page) => getElderIntakes(elder.id, {
        from: new Date(day.start).toISOString(), to: new Date(day.end).toISOString(), page, size: PAGE_SIZE,
      })),
    ).then(
      (data) => {
        if (active) setToday({ data: { ...data, intakes: data.intakes.map((item) => updates.get(item.intakeId) ?? item) }, loading: false });
      },
      (caught: unknown) => {
        // An incomplete dose read must never produce a summary or an actionable next dose.
        if (active) setToday({ error: errorMessage(caught), loading: false });
      },
    );

    const now = new Date();
    // ponytail: the same ten-year future window as elder detail; replace when the API offers next.
    const later = new Date(now.getFullYear() + 10, now.getMonth(), now.getDate());
    getAppointments(elder.id, {
      status: 'SCHEDULED', from: now.toISOString(), to: later.toISOString(),
      page: 0, size: 1, sort: ['appointmentAt,asc'],
    }).then(
      (page) => { if (active) setAppointment({ data: page.content[0] ?? null, loading: false }); },
      (caught: unknown) => { if (active) setAppointment((known) => ({ ...known, error: errorMessage(caught), loading: false })); },
    );
    // These are the account's newest notifications: the endpoint has no elder filter.
    getNotifications({ page: 0, size: 3 }).then(
      (page) => { if (active) setNotifications({ data: page.content, loading: false }); },
      (caught: unknown) => { if (active) setNotifications((known) => ({ ...known, error: errorMessage(caught), loading: false })); },
    );
    return () => { active = false; };
  }, [focused, elder.id, day, attempt]);

  function retry() {
    setToday((known) => ({ ...known, error: undefined, loading: true }));
    setAppointment((known) => ({ ...known, error: undefined, loading: true }));
    setNotifications((known) => ({ ...known, error: undefined, loading: true }));
    setAttempt((value) => value + 1);
  }

  async function record(intake: MedicationIntake, send: () => Promise<MedicationIntake>) {
    if (!canRecord || intake.status !== 'PENDING' || pending.current || today.loading) return;
    pending.current = true;
    setBusy(true);
    try {
      const updated = await send();
      if (!mounted.current) return;
      recorded.current.set(updated.intakeId, updated);
      setToday((known) => known.data ? { ...known, data: { ...known.data,
        intakes: known.data.intakes.map((item) => item.intakeId === updated.intakeId ? updated : item),
      } } : known);
      retry();
    } catch (caught) {
      if (!mounted.current) return;
      if (caught instanceof ApiError && caught.code === 'MEDICATION_INTAKE_NOT_RESOLVABLE') {
        retry();
        return 'Liều không còn chờ ghi nhận. Vui lòng kiểm tra lại.';
      }
      return errorMessage(caught);
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  async function take(intake: MedicationIntake) {
    setActionError(undefined);
    const failed = await record(intake, () => markIntakeTaken(intake.intakeId));
    if (mounted.current && failed) setActionError(failed);
  }

  async function skip() {
    if (!skipping || pending.current || today.loading) return;
    setSkipError(undefined);
    const failed = await record(skipping, () => skipIntake(skipping.intakeId, noteBody(note)));
    if (!mounted.current) return;
    if (failed) setSkipError(failed);
    else setSkipping(undefined);
  }

  const summary = today.data && summarizeToday(today.data.intakes);
  const next = summary?.next;
  const instructions = today.data?.medications.find((item) => item.medicationId === next?.medicationId)?.instructions;
  const schedule = () => router.navigate({ pathname: '/schedule', params: { view: 'medications' } });
  const appointments = () => router.navigate({ pathname: '/schedule', params: { view: 'appointments' } });
  const inbox = () => router.push('/notifications');

  return (
    <>
      {today.loading && !today.data ? <Loading label="Đang tải thuốc hôm nay" /> : null}
      {today.error ? <ErrorNotice message={today.error} onRetry={retry} /> : null}
      {today.data && summary ? (
        <>
          <Summary intakes={today.data.intakes} />
          <View style={styles.section}>
            <SectionHeading title="Liều tiếp theo" label="Lịch trình" onPress={schedule} />
            {actionError ? <ThemedText type="caption" themeColor="error" accessibilityRole="alert">{actionError}</ThemedText> : null}
            {next ? (
              <DoseRow key={next.intakeId} overview intake={next} detail={instructions ?? undefined} busy={busy || today.loading}
                onTaken={canRecord ? () => take(next) : undefined}
                onSkip={canRecord ? () => { setNote(''); setSkipError(undefined); setSkipping(next); } : undefined} />
            ) : summary.total > 0 ? (
              <ThemedText type="body" themeColor="textSecondary">Đã xong thuốc hôm nay</ThemedText>
            ) : (
              <EmptyState icon="medication" title={today.data.medications.length ? 'Hôm nay chưa có liều thuốc' : 'Chưa có thuốc đang dùng'}
                message="Liều thuốc được lên lịch trong ngày sẽ hiện ở đây."
                action={{ label: 'Lịch trình', onPress: schedule }} />
            )}
          </View>
        </>
      ) : null}

      {appointment.loading && appointment.data === undefined ? <Loading label="Đang tải lịch khám sắp tới" /> : null}
      {appointment.error || appointment.data ? (
        <View style={styles.section}>
          <SectionHeading title="Lịch khám sắp tới" label="Xem tất cả" onPress={appointments} />
          {appointment.error ? <ErrorNotice message={appointment.error} onRetry={retry} /> : null}
          {appointment.data ? <Upcoming appointment={appointment.data} /> : null}
        </View>
      ) : null}

      <View style={styles.section}>
        <SectionHeading title="Thông báo gần đây" label="Xem tất cả" onPress={inbox} />
        {notifications.loading && !notifications.data ? <Loading label="Đang tải thông báo gần đây" /> : null}
        {notifications.error ? <ErrorNotice message={notifications.error} onRetry={retry} /> : null}
        {notifications.data?.length ? (
          <ListCard>{notifications.data.map((item, index) => {
            const tone = severityTone(item.severity);
            const color = tone === 'emergency' ? theme.emergency : tone === 'warning' ? theme.warningStrong : theme.primary;
            const backgroundColor = tone === 'emergency' ? theme.emergencySoft : tone === 'warning' ? theme.warningSoft : theme.backgroundSelected;
            return (
              <Pressable key={item.notificationId} accessibilityRole="button"
                accessibilityLabel={notificationLabel(item, item.read)}
                onPress={() => openFromPush({ ...inboxSource(item), notificationId: item.notificationId })}
                style={({ pressed }) => [styles.notification, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }, pressed && styles.pressed]}>
                <View style={[styles.notificationTile, { backgroundColor }]}>
                  <Icon name={typeIcon(item.type)} size={HomeLayout.notificationIcon} color={color} />
                </View>
                <View style={styles.flex}>
                  <ThemedText type="caption" style={!item.read && styles.bold}>{item.title}</ThemedText>
                  {item.body ? <ThemedText type="micro" themeColor="textSecondary">{item.body}</ThemedText> : null}
                  <ThemedText type="micro" themeColor="textSecondary">{subline(item)}</ThemedText>
                </View>
                {!item.read ? <View style={[styles.dot, { backgroundColor: theme.primary }]} /> : null}
              </Pressable>
            );
          })}</ListCard>
        ) : notifications.data ? (
          <EmptyState icon="notifications" title="Chưa có thông báo nào"
            message="Thông báo mới của tài khoản sẽ hiện ở đây."
            action={{ label: 'Xem tất cả', onPress: inbox }} />
        ) : null}
      </View>

      <ConfirmDialog visible={!!skipping} title="Bỏ qua liều này?"
        message={skipping ? `Liều ${skipping.medicationName} sẽ được ghi là bỏ qua.` : ''}
        confirmLabel="Bỏ qua" confirmVariant="primary" busy={busy} error={skipError}
        onConfirm={skip} onCancel={() => setSkipping(undefined)}>
        <TextField label="Ghi chú (không bắt buộc)" value={note} onChangeText={setNote}
          maxLength={1000} multiline editable={!busy} />
      </ConfirmDialog>
    </>
  );
}

const DOSE_COLORS: Record<MedicationIntake['status'], ThemeColor> = {
  TAKEN: 'primary', MISSED: 'warning', SKIPPED: 'outline', PENDING: 'backgroundSelected', CANCELLED: 'neutralSoft',
};

function Summary({ intakes }: { intakes: MedicationIntake[] }) {
  const theme = useTheme();
  const summary = summarizeToday(intakes);
  const doses = intakes.filter((item) => item.status !== 'CANCELLED').sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
  return (
    <Card>
      <View style={styles.summaryHeader}>
        <View style={styles.flex}>
          <ThemedText type="overline" themeColor="textSecondary">Thuốc hôm nay</ThemedText>
          <ThemedText type="metric">{summary.taken}/{summary.total}{' '}
            <ThemedText type="cardTitle" themeColor="textSecondary" style={styles.regular}>liều đã uống</ThemedText>
          </ThemedText>
        </View>
        {summary.missed > 0 ? <StatusPill label={`${summary.missed} liều bị lỡ`} tone="warning" /> : null}
      </View>
      {summary.total > 0 ? (
        <View accessible accessibilityRole="image"
          accessibilityLabel={`${summary.taken} liều đã uống, ${summary.missed} liều bị lỡ, ${summary.skipped} liều bỏ qua, ${summary.pending} liều đang chờ`}
          style={[styles.progress, { gap: summary.total > HomeLayout.maxSpacedSegments ? 0 : Spacing.one }]}>
          {doses.map((item) => <View key={item.intakeId} style={[styles.segment, { backgroundColor: theme[DOSE_COLORS[item.status]] }]} />)}
        </View>
      ) : null}
      <View style={styles.legend}>
        {(['TAKEN', 'MISSED', 'SKIPPED', 'PENDING'] as const).map((status) => (
          <View key={status} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: theme[DOSE_COLORS[status]] }]} />
            <ThemedText type="micro" themeColor="textSecondary">
              {{ TAKEN: 'Đã uống', MISSED: 'Bị lỡ', SKIPPED: 'Bỏ qua', PENDING: 'Đang chờ' }[status]}
            </ThemedText>
          </View>
        ))}
      </View>
    </Card>
  );
}

function Upcoming({ appointment }: { appointment: Appointment }) {
  const theme = useTheme();
  return (
    <ListCard>
      <Pressable accessibilityRole="button" accessibilityLabel={`${whenText(appointment)}, ${appointment.title}`}
        onPress={() => router.push({ pathname: '/elder/[id]/appointments/[appointmentId]', params: {
          id: appointment.elderProfileId, appointmentId: appointment.appointmentId,
        } })}
        style={({ pressed }) => [styles.upcoming, pressed && styles.pressed]}>
        <DateBlock date={new Date(appointment.appointmentAt)} tone="secondary" />
        <View style={styles.flex}>
          <ThemedText type="micro" themeColor="primary">{whenText(appointment)}</ThemedText>
          <ThemedText type="label" style={styles.bold}>{appointment.title}</ThemedText>
          {placeLine(appointment) ? <ThemedText type="caption" themeColor="textSecondary">{placeLine(appointment)}</ThemedText> : null}
        </View>
        <Icon name="chevron-right" color={theme.textSecondary} />
      </Pressable>
    </ListCard>
  );
}

function SectionHeading({ title, label, onPress }: { title: string; label: string; onPress: () => void }) {
  return (
    <View style={styles.sectionHeading}>
      <ThemedText type="cardTitle" accessibilityRole="header" style={styles.flex}>{title}</ThemedText>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${title}`} onPress={onPress} style={styles.link}>
        <ThemedText type="caption" themeColor="primary">{label}</ThemedText>
      </Pressable>
    </View>
  );
}

function Card({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <ThemedView type="surface" style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>{children}</ThemedView>;
}

function Loading({ label }: { label: string }) {
  return <View accessible accessibilityLabel={label}><Skeleton width="100%" height={Spacing.six + Spacing.six} radius={Radius.card} /></View>;
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: Spacing.three, paddingTop: Spacing.three, gap: Spacing.four },
  section: { gap: Spacing.twoHalf },
  card: { padding: HomeLayout.cardPadding, borderRadius: Radius.card, borderWidth: 1, gap: Spacing.twoHalf },
  summaryHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: Spacing.two },
  flex: { flex: 1, minWidth: 0 },
  regular: { fontFamily: Fonts.regular },
  bold: { fontFamily: Fonts.bold },
  progress: { flexDirection: 'row', height: HomeLayout.progressHeight, borderRadius: HomeLayout.progressRadius, overflow: 'hidden' },
  segment: { flex: 1 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one + Spacing.half },
  dot: { width: HomeLayout.unreadDot, height: HomeLayout.unreadDot, borderRadius: HomeLayout.unreadDot / 2 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  link: { minHeight: HomeLayout.linkTarget, justifyContent: 'center', paddingHorizontal: Spacing.one },
  upcoming: { flexDirection: 'row', alignItems: 'center', padding: Spacing.three, gap: Spacing.twoHalf },
  notification: { flexDirection: 'row', alignItems: 'center', padding: Spacing.three, gap: Spacing.twoHalf },
  notificationTile: { width: HomeLayout.notificationTile, height: HomeLayout.notificationTile,
    borderRadius: HomeLayout.notificationTile / 2, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
});
