import { router, Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/skeleton';
import { StatusPill, type PillTone } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { usePagedList } from '@/hooks/use-paged-list';
import { useTheme } from '@/hooks/use-theme';
import {
  archiveMedication,
  canEdit,
  getElderMembers,
  getElderProfile,
  getIntakes,
  getMedication,
  getSchedules,
  restoreMedication,
  updateMedication,
  type ElderProfileDetail,
  type IntakeStatus,
  type Medication,
  type MedicationSchedule,
} from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { dayMonth, decimal, displayName, timeOf } from '@/utils/format';
import { intakeDetail } from '@/utils/intakes';
import { dateRange, medicationTitle, recurrenceText, timeText } from '@/utils/medication-form';
import { leave } from '@/utils/navigation';

const INTAKE_PILLS: Record<IntakeStatus, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Sắp tới', tone: 'primary' },
  TAKEN: { label: 'Đã uống', tone: 'success' },
  MISSED: { label: 'Bị lỡ', tone: 'warning' },
  SKIPPED: { label: 'Bỏ qua', tone: 'neutral' },
  CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
};

export default function MedicationDetailScreen() {
  const { id, medicationId } = useLocalSearchParams<{ id: string; medicationId: string }>();
  const focused = useIsFocused();
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [data, setData] = useState<{
    elder: ElderProfileDetail;
    medication: Medication;
    schedules: MedicationSchedule[];
  }>();
  const [error, setError] = useState<string>();
  const [names, setNames] = useState<Record<string, string>>({});
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<'status' | 'archive'>();
  const [actionError, setActionError] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const [archiveError, setArchiveError] = useState<string>();
  const history = usePagedList(medicationId, (page) =>
    getIntakes(medicationId, { page, size: 10, sort: ['scheduledAt,desc'] }),
  );

  // Keep the previous answer visible while reading again after editing.
  useEffect(() => {
    if (!focused) return;
    let active = true;
    Promise.all([
      getElderProfile(id),
      getMedication(id, medicationId),
      getSchedules(medicationId),
      // Only the names in the dose history depend on this.
      getElderMembers(id).catch(() => []),
    ]).then(
      ([elder, medication, schedules, members]) => {
        if (!active) return;
        setData({
          elder,
          medication,
          schedules: schedules.filter((item) => item.status !== 'ARCHIVED'),
        });
        setNames(Object.fromEntries(members.map((member) => [member.appUserId, displayName(member)])));
        setError(undefined);
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [focused, id, medicationId, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  async function changeStatus() {
    if (!data || busy) return;
    setBusy('status');
    setActionError(undefined);
    try {
      const updated =
        data.medication.status === 'ARCHIVED'
          ? await restoreMedication(id, medicationId)
          : await updateMedication(id, medicationId, {
              status: data.medication.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
            });
      setData({ ...data, medication: updated });
    } catch (caught) {
      setActionError(errorMessage(caught));
    } finally {
      setBusy(undefined);
    }
  }

  async function archive() {
    setBusy('archive');
    setArchiveError(undefined);
    try {
      await archiveMedication(id, medicationId);
      setConfirming(false);
      leave('/schedule');
    } catch (caught) {
      setArchiveError(errorMessage(caught));
      setBusy(undefined);
    }
  }

  const medication = data?.medication;
  const details = medication
    ? [
        medication.strengthValue == null
          ? null
          : [decimal(medication.strengthValue), medication.strengthUnit].filter(Boolean).join(' '),
        medication.form,
        medication.purpose,
      ]
        .filter(Boolean)
        .join(' • ')
    : '';

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight:
            data && canEdit(data.elder.currentUserRole) && medication?.status !== 'ARCHIVED'
              ? () => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Sửa thuốc"
                    hitSlop={8}
                    style={styles.headerButton}
                    onPress={() =>
                      router.push({
                        pathname: '/elder/[id]/medications/[medicationId]/edit',
                        params: { id, medicationId },
                      })
                    }>
                    <ThemedText type="label" themeColor="primary">
                      Sửa
                    </ThemedText>
                  </Pressable>
                )
              : undefined,
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
        {!data && !error ? (
          <View accessible accessibilityLabel="Đang tải thuốc" style={styles.block}>
            <Skeleton width="100%" height={120} radius={Radius.card} />
            <Skeleton width="100%" height={160} radius={Radius.card} />
            <Skeleton width="100%" height={72} radius={Radius.card} />
          </View>
        ) : null}
        {data && medication ? (
          <>
            <ThemedView
              type="surface"
              style={[
                styles.card,
                styles.name,
                { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) },
              ]}>
              <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
                <Icon name="medication" size={30} color={theme.primary} />
              </View>
              <View style={styles.flex}>
                <ThemedText type="subheading">{medicationTitle(medication)}</ThemedText>
                {details ? (
                  <ThemedText type="caption" themeColor="textSecondary">
                    {details}
                  </ThemedText>
                ) : null}
                <View style={styles.pill}>
                  <StatusPill
                    label={
                      medication.status === 'ACTIVE'
                        ? 'Đang dùng'
                        : medication.status === 'INACTIVE'
                          ? 'Tạm ngừng'
                          : 'Đã lưu trữ'
                    }
                    tone={medication.status === 'ACTIVE' ? 'success' : 'neutral'}
                  />
                </View>
              </View>
            </ThemedView>
            {medication.instructions || medication.prescribedBy || medication.notes ? (
              <ThemedView
                type="surface"
                style={[
                  styles.card,
                  { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) },
                ]}>
                <Fact label="Cách dùng" value={medication.instructions} />
                <Fact label="Bác sĩ kê đơn" value={medication.prescribedBy} />
                <Fact label="Ghi chú" value={medication.notes} />
              </ThemedView>
            ) : null}
            <Block
              title="Lịch uống"
              action={
                canEdit(data.elder.currentUserRole) && medication.status !== 'ARCHIVED' ? (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={8}
                    style={styles.headerButton}
                    onPress={() =>
                      router.push({
                        pathname: '/elder/[id]/medications/[medicationId]/schedules/new',
                        params: { id, medicationId },
                      })
                    }>
                    <Icon name="add" color={theme.primary} />
                    <ThemedText type="label" themeColor="primary">
                      Thêm lịch
                    </ThemedText>
                  </Pressable>
                ) : undefined
              }>
              {data.schedules.length ? (
                <ListCard>
                  {data.schedules.map((schedule, index) => (
                    <ListRow
                      key={schedule.scheduleId}
                      divided={index > 0}
                      leading={
                        <ThemedText type="label" themeColor="primary" style={styles.time}>
                          {timeText(schedule.scheduledTime)}
                        </ThemedText>
                      }
                      title={`${decimal(schedule.doseAmount)} ${schedule.doseUnit} • ${recurrenceText(schedule)}`}
                      subtitle={dateRange(schedule)}
                      onPress={
                        canEdit(data.elder.currentUserRole) && medication.status !== 'ARCHIVED'
                          ? () =>
                              router.push({
                                pathname:
                                  '/elder/[id]/medications/[medicationId]/schedules/[scheduleId]',
                                params: { id, medicationId, scheduleId: schedule.scheduleId },
                              })
                          : undefined
                      }
                      trailing={
                        <View style={styles.trailing}>
                          {schedule.status === 'INACTIVE' ? (
                            <StatusPill label="Tạm ngừng" tone="neutral" />
                          ) : null}
                          {canEdit(data.elder.currentUserRole) &&
                          medication.status !== 'ARCHIVED' ? (
                            <Icon name="chevron-right" color={theme.textSecondary} />
                          ) : null}
                        </View>
                      }
                    />
                  ))}
                </ListCard>
              ) : (
                <ThemedText type="caption" themeColor="textSecondary">
                  Chưa có lịch uống. Thuốc chỉ được nhắc sau khi có lịch uống.
                </ThemedText>
              )}
            </Block>
            <Block title="Lịch sử uống">
              {history.items.length ? (
                <ListCard>
                  {history.items.map((intake, index) => {
                    const day =
                      new Date(intake.scheduledAt).toDateString() === new Date().toDateString()
                        ? 'Hôm nay'
                        : dayMonth(intake.scheduledAt);
                    const subtitle = intakeDetail(
                      intake,
                      names,
                      intake.status === 'PENDING' ? 'Chưa đến giờ' : undefined,
                    );
                    return (
                      <ListRow
                        key={intake.intakeId}
                        divided={index > 0}
                        title={`${day} • ${timeOf(intake.scheduledAt)}`}
                        subtitle={subtitle}
                        trailing={<StatusPill {...INTAKE_PILLS[intake.status]} />}
                      />
                    );
                  })}
                </ListCard>
              ) : null}
              {history.loading
                ? [0, 1, 2].map((key) => <Skeleton key={key} width="100%" height={56} />)
                : null}
              {history.error ? (
                <ErrorNotice message={history.error} onRetry={history.more} />
              ) : null}
              {!history.done && !history.loading && !history.error ? (
                <Button variant="outline" label="Xem thêm" onPress={history.more} />
              ) : null}
              {!history.items.length && history.done ? (
                <ThemedText type="caption" themeColor="textSecondary">
                  Chưa có liều nào.
                </ThemedText>
              ) : null}
            </Block>
            {canEdit(data.elder.currentUserRole) ? (
              <View style={[styles.actions, { borderTopColor: theme.border }]}>
                {actionError ? (
                  <ThemedText type="caption" themeColor="error" role="alert">
                    {actionError}
                  </ThemedText>
                ) : null}
                <Button
                  variant={medication.status === 'ACTIVE' ? 'outline' : 'primary'}
                  label={
                    busy === 'status'
                      ? 'Đang lưu…'
                      : medication.status === 'ACTIVE'
                        ? 'Tạm ngừng thuốc'
                        : medication.status === 'INACTIVE'
                          ? 'Dùng lại thuốc'
                          : 'Khôi phục thuốc'
                  }
                  loading={busy === 'status'}
                  disabled={Boolean(busy)}
                  onPress={changeStatus}
                />
                {medication.status === 'ARCHIVED' ? (
                  <ThemedText type="micro" themeColor="textSecondary">
                    Thuốc khôi phục ở trạng thái tạm ngừng; lịch uống cũ không tự chạy lại.
                  </ThemedText>
                ) : (
                  <Button
                    variant="danger"
                    label="Lưu trữ thuốc"
                    disabled={Boolean(busy)}
                    onPress={() => {
                      setArchiveError(undefined);
                      setConfirming(true);
                    }}
                  />
                )}
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
      <ConfirmDialog
        visible={confirming}
        title={`Lưu trữ ${medication?.name ?? 'thuốc'}?`}
        message="Thuốc sẽ không còn được nhắc. Bạn có thể khôi phục trong mục Thuốc tạm ngừng và đã lưu trữ."
        confirmLabel="Lưu trữ"
        busy={busy === 'archive'}
        error={archiveError}
        onConfirm={archive}
        onCancel={() => setConfirming(false)}
      />
    </ThemedView>
  );
}

function Block({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <View style={styles.block}>
      <View style={styles.blockHeader}>
        <ThemedText type="cardTitle" accessibilityRole="header">
          {title}
        </ThemedText>
        {action}
      </View>
      {children}
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.fact}>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="label">{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.three },
  block: { gap: Spacing.twoHalf },
  card: { borderWidth: 1, borderRadius: Radius.card, padding: Spacing.three },
  name: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: 20 },
  tile: {
    width: 60,
    height: 60,
    borderRadius: Radius.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: Spacing.one },
  pill: { alignSelf: 'flex-start' },
  fact: { paddingVertical: Spacing.twoHalf, gap: Spacing.half },
  time: { width: 52 },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
  },
  headerButton: {
    minWidth: 44,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
  actions: {
    gap: Spacing.two,
    borderTopWidth: 1,
    paddingTop: Spacing.three,
    marginTop: Spacing.three,
  },
});
