import { router, useIsFocused, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, View } from 'react-native';

import { AppointmentPane } from '@/components/appointment-pane';
import { ElderTab } from '@/components/elder-tab';
import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DoseRow } from '@/components/dose-row';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { SegmentedControl } from '@/components/segmented-control';
import { Skeleton } from '@/components/skeleton';
import { StatusPill } from '@/components/status-pill';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';
import { useTheme } from '@/hooks/use-theme';
import {
  canEdit,
  getElderMembers,
  getIntakes,
  getMedications,
  getSchedules,
  markIntakeTaken,
  skipIntake,
  type ElderProfile,
  type Medication,
  type MedicationIntake,
} from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { dayMonth, displayName, timeOf, weekdayLong } from '@/utils/format';
import { byTime, dayBounds, dosesBetween, intakeDetail, missedNotice, noteBody } from '@/utils/intakes';
import { medicationLine, medicationTitle } from '@/utils/medication-form';

type Pane = 'medications' | 'appointments';

export default function ScheduleScreen() {
  const bottom = useTabContentInset();
  const focused = useIsFocused();
  const navigation = useNavigation<{ setParams: (params: { from?: string; to?: string; status?: string }) => void }>();
  // In the URL, so a shortcut elsewhere (Chi tiết hồ sơ) can open the pane it means.
  const { view: asked, status: askedStatus, from, to } = useLocalSearchParams<{ view?: string; status?: string; from?: string; to?: string }>();
  const appointmentStatus = askedStatus === 'COMPLETED' || askedStatus === 'CANCELLED' ? askedStatus : 'SCHEDULED';
  const appointmentRange = from && to && Number.isFinite(Date.parse(from)) && Number.isFinite(Date.parse(to)) && Date.parse(from) < Date.parse(to) ? { from, to } : undefined;
  useEffect(() => {
    if (!focused && (from || to || askedStatus)) navigation.setParams({ from: undefined, to: undefined, status: undefined });
  }, [focused, from, to, askedStatus, navigation]);
  const view: Pane = asked === 'appointments' ? 'appointments' : 'medications';
  const [day, setDay] = useState(() => ({ ...dayBounds(), revision: 0 }));

  useEffect(() => {
    if (!focused) return;
    let timer: ReturnType<typeof setTimeout>;
    function update(refresh: boolean) {
      clearTimeout(timer);
      const bounds = dayBounds();
      setDay((previous) =>
        refresh || previous.start !== bounds.start
          ? { ...bounds, revision: previous.revision + 1 }
          : previous,
      );
      timer = setTimeout(() => update(true), bounds.end - Date.now());
    }
    if (AppState.currentState === 'active' || AppState.currentState === null) update(false);
    const subscription = AppState.addEventListener('change', (state) => {
      clearTimeout(timer);
      if (state === 'active') update(true);
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [focused]);

  return (
    <ElderTab>
      {(elder) => (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={[styles.content, { paddingBottom: bottom }]}>
          <View style={styles.heading}>
            <ThemedText type="heading">Lịch trình</ThemedText>
            <StatusPill label={`${weekdayLong(new Date(day.start))}, ${dayMonth(new Date(day.start))}`} />
          </View>
          <SegmentedControl<Pane>
            label="Loại lịch"
            options={[
              { value: 'medications', label: 'Thuốc', icon: 'medication' },
              { value: 'appointments', label: 'Lịch khám', icon: 'calendar-month' },
            ]}
            value={view}
            onChange={(next) => router.setParams({ view: next })}
          />
          {view === 'medications' ? (
            <Medications key={day.start} elder={elder} day={day} />
          ) : (
            <View style={{ gap: Spacing.three }}>
              {appointmentRange ? <Button variant="outline" label="Xem tất cả lịch khám" onPress={() => router.setParams({ from: undefined, to: undefined, status: undefined })} /> : null}
              <AppointmentPane key={`${appointmentStatus}:${from}:${to}`} elder={elder} initialStatus={appointmentStatus} range={appointmentRange} />
            </View>
          )}
        </ScrollView>
      )}
    </ElderTab>
  );
}

function Medications({
  elder,
  day,
}: {
  elder: ElderProfile;
  day: { start: number; end: number; revision: number };
}) {
  const focused = useIsFocused();
  const theme = useTheme();
  const [rows, setRows] = useState<{ medication: Medication; line: string }[]>();
  const [today, setToday] = useState<MedicationIntake[]>();
  const [todayError, setTodayError] = useState<string>();
  const [names, setNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [busyIds, setBusyIds] = useState<string[]>([]);
  const pending = useRef(new Set<string>());
  const recorded = useRef(new Map<string, MedicationIntake>());
  const [actionError, setActionError] = useState<string>();
  const [skipping, setSkipping] = useState<MedicationIntake>();
  const [note, setNote] = useState('');
  const [skipError, setSkipError] = useState<string>();
  const canRecord = canEdit(elder.currentUserRole);

  useEffect(() => {
    if (!focused) return;
    let active = true;
    // Keep answers received during this read when an older dose page finishes afterwards.
    const updates = new Map<string, MedicationIntake>();
    recorded.current = updates;
    const { start, end } = day;
    // ponytail: one page of 100 medications, and per medication one schedule request plus up to
    // MAX_PAGES dose pages. BE-01 turns the dose part into one request per elder and day;
    // usePagedList and a backend schedule summary replace the medication limits when needed.
    Promise.all([
      getMedications(elder.id, { status: 'ACTIVE', size: 100, sort: ['name,asc'] }),
      // Only the names of who recorded a dose depend on this; without it a row loses the name.
      getElderMembers(elder.id).catch(() => []),
    ])
      .then(([page, members]) =>
        Promise.all(
          page.content.map(async (medication) => {
            const [schedules, doses] = await Promise.all([
              // A failed summary only shortens the second line.
              getSchedules(medication.medicationId, 'ACTIVE').catch(() => []),
              dosesBetween(
                (number) =>
                  getIntakes(medication.medicationId, {
                    page: number,
                    size: 20,
                    sort: ['scheduledAt,desc'],
                  }),
                start,
                end,
              ).catch(() => undefined),
            ]);
            return { medication, line: medicationLine(medication, schedules), doses };
          }),
        ).then((found) => ({ found, members })),
      )
      .then(
        ({ found, members }) => {
          if (!active) return;
          setRows(found.map(({ medication, line }) => ({ medication, line })));
          setNames(Object.fromEntries(members.map((member) => [member.appUserId, displayName(member)])));
          // One medication's doses missing would make the day look lighter than it is.
          if (found.some((item) => !item.doses)) {
            setToday(undefined);
            setTodayError('Không tải được liều hôm nay.');
          } else {
            setToday(
              found
                .flatMap((item) => item.doses ?? [])
                .map((intake) => updates.get(intake.intakeId) ?? intake)
                .sort(byTime),
            );
            setTodayError(undefined);
          }
          setError(undefined);
        },
        (caught: unknown) => {
          if (!active) return;
          setToday(undefined);
          setError(errorMessage(caught));
        },
      );
    return () => {
      active = false;
    };
  }, [focused, elder.id, attempt, day]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  /** Sends one dose's answer. Returns why it failed, or undefined. */
  async function record(intake: MedicationIntake, send: () => Promise<MedicationIntake>) {
    pending.current.add(intake.intakeId);
    setBusyIds([...pending.current]);
    try {
      const updated = await send();
      recorded.current.set(updated.intakeId, updated);
      setToday((doses) => doses?.map((item) => (item.intakeId === updated.intakeId ? updated : item)));
      return undefined;
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === 'MEDICATION_INTAKE_NOT_PENDING') {
        setAttempt((count) => count + 1);
        return 'Liều này không còn chờ ghi nhận. Danh sách đã được tải lại.';
      }
      return errorMessage(caught);
    } finally {
      pending.current.delete(intake.intakeId);
      setBusyIds([...pending.current]);
    }
  }

  async function take(intake: MedicationIntake) {
    if (!canRecord || pending.current.has(intake.intakeId)) return;
    setActionError(undefined);
    const failed = await record(intake, () => markIntakeTaken(intake.intakeId));
    if (failed) setActionError(failed);
  }

  async function skip() {
    if (!canRecord || !skipping || pending.current.has(skipping.intakeId)) return;
    setSkipError(undefined);
    const failed = await record(skipping, () => skipIntake(skipping.intakeId, noteBody(note)));
    if (failed) setSkipError(failed);
    else setSkipping(undefined);
  }

  const add = () =>
    router.push({ pathname: '/elder/[id]/medications/new', params: { id: elder.id } });
  const instructions = Object.fromEntries(
    (rows ?? []).map(({ medication }) => [medication.medicationId, medication.instructions]),
  );
  const notice = today ? missedNotice(today) : undefined;

  return (
    <View style={styles.list}>
      {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
      {!rows && !error ? (
        <View accessible accessibilityLabel="Đang tải thuốc" style={styles.list}>
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} width="100%" height={72} />
          ))}
        </View>
      ) : null}
      {rows?.length === 0 ? (
        <EmptyState
          icon="medication"
          title="Chưa có thuốc"
          message={`Thêm thuốc ${elder.fullName} đang dùng để được nhắc đúng giờ.`}
          action={
            canEdit(elder.currentUserRole) ? { label: 'Thêm thuốc', onPress: add } : undefined
          }
        />
      ) : null}
      {rows && rows.length > 0 ? (
        <>
          {notice ? <MissedCard {...notice} /> : null}
          <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">
            Hôm nay
          </ThemedText>
          {actionError ? (
            <ThemedText type="caption" themeColor="error" role="alert" accessibilityLiveRegion="polite">
              {actionError}
            </ThemedText>
          ) : null}
          {todayError ? (
            <ErrorNotice message={todayError} onRetry={retry} />
          ) : today?.length ? (
            today.map((intake) => (
              <DoseRow
                key={intake.intakeId}
                intake={intake}
                detail={intakeDetail(intake, names, instructions[intake.medicationId] ?? undefined)}
                busy={busyIds.includes(intake.intakeId)}
                onTaken={canRecord ? () => take(intake) : undefined}
                onSkip={
                  canRecord
                    ? () => {
                        if (pending.current.has(intake.intakeId)) return;
                        setNote('');
                        setSkipError(undefined);
                        setSkipping(intake);
                      }
                    : undefined
                }
              />
            ))
          ) : today ? (
            <ThemedText type="caption" themeColor="textSecondary">
              Hôm nay không có liều nào.
            </ThemedText>
          ) : null}
          <ThemedText
            type="overline" themeColor="textSecondary"
            accessibilityRole="header">{`Thuốc đang dùng (${rows.length})`}</ThemedText>
          <ListCard>
            {rows.map(({ medication, line }, index) => (
              <ListRow
                key={medication.medicationId}
                divided={index > 0}
                title={medicationTitle(medication)}
                subtitle={line || undefined}
                leading={
                  <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
                    <Icon name="medication" color={theme.primary} />
                  </View>
                }
                trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
                onPress={() =>
                  router.push({
                    pathname: '/elder/[id]/medications/[medicationId]',
                    params: { id: elder.id, medicationId: medication.medicationId },
                  })
                }
              />
            ))}
          </ListCard>
          {canEdit(elder.currentUserRole) ? <Button label="Thêm thuốc" onPress={add} /> : null}
        </>
      ) : null}
      {rows ? (
        <ListCard>
          <ListRow
            title="Thuốc tạm ngừng và đã lưu trữ"
            trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
            onPress={() =>
              router.push({ pathname: '/elder/[id]/medications', params: { id: elder.id } })
            }
          />
        </ListCard>
      ) : null}
      <ConfirmDialog
        visible={!!skipping}
        title={`Bỏ qua liều ${skipping ? timeOf(skipping.scheduledAt) : ''}?`}
        message={`${skipping?.medicationName ?? ''} sẽ được ghi là bỏ qua.`}
        confirmLabel="Bỏ qua liều"
        confirmVariant="primary"
        busy={!!skipping && busyIds.includes(skipping.intakeId)}
        error={skipError}
        onConfirm={skip}
        onCancel={() => setSkipping(undefined)}>
        <TextField
          label="Ghi chú (không bắt buộc)"
          value={note}
          onChangeText={setNote}
          placeholder="Ví dụ: Bà mệt, hẹn uống sau"
          multiline
          maxLength={1000}
          editable={!skipping || !busyIds.includes(skipping.intakeId)}
        />
      </ConfirmDialog>
    </View>
  );
}

function MissedCard({ title, message }: { title: string; message: string }) {
  const theme = useTheme();

  return (
    <View style={[styles.missed, { backgroundColor: theme.warningSoft, borderColor: theme.warning }]}>
      <Icon name="warning" size={24} color={theme.warningStrong} />
      <View style={[styles.flex, styles.missedBody]}>
        <View accessible accessibilityLabel={`${title}. ${message}`}>
          <ThemedText type="label" themeColor="onWarningSoft" style={styles.bold}>
            {title}
          </ThemedText>
          <ThemedText type="caption" themeColor="onWarningSoft">
            {message}
          </ThemedText>
        </View>
        {/* The one next step: Elly's new chat already suggests "Quên một liều thuốc… thì nên làm gì?". */}
        <Button variant="outline" label="Hỏi Elly nên làm gì" onPress={() => router.push('/ai/new')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.three },
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  list: { gap: Spacing.three },
  missed: {
    flexDirection: 'row',
    gap: Spacing.twoHalf,
    padding: Spacing.three,
    borderRadius: Radius.button,
    borderWidth: 1,
  },
  flex: { flex: 1 },
  missedBody: { gap: Spacing.twoHalf },
  bold: { fontFamily: Fonts.bold },
  tile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
