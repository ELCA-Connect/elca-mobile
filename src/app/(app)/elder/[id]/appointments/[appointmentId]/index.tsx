import { router, Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DateBlock } from '@/components/date-block';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { StatusPill } from '@/components/status-pill';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  canEdit,
  cancelAppointment,
  completeAppointment,
  getAppointment,
  getElderProfile,
  getReminders,
  type Appointment,
  type AppointmentReminder,
  type ElderProfileDetail,
} from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { doctorLine, reminderRow, statusPill, timeRange, typeLabel } from '@/utils/appointments';

export default function AppointmentDetailScreen() {
  const { id, appointmentId, notice } = useLocalSearchParams<{
    id: string;
    appointmentId: string;
    notice?: string;
  }>();
  const focused = useIsFocused();
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [data, setData] = useState<{ elder: ElderProfileDetail; appointment: Appointment }>();
  const [reminders, setReminders] = useState<AppointmentReminder[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [asking, setAsking] = useState<'complete' | 'cancel'>();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string>();

  // Read again whenever the screen comes back into view, e.g. after "Sửa".
  useEffect(() => {
    if (!focused) return;
    let active = true;
    Promise.all([
      getElderProfile(id),
      getAppointment(appointmentId),
      // Only the "Nhắc lịch" block depends on this.
      getReminders(appointmentId).catch(() => undefined),
    ]).then(
      ([elder, appointment, found]) => {
        if (!active) return;
        setData({ elder, appointment });
        setReminders(found);
        setError(undefined);
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [focused, id, appointmentId, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  function ask(action: 'complete' | 'cancel') {
    setReason('');
    setDialogError(undefined);
    setAsking(action);
  }

  async function act() {
    if (!asking || busy) return;
    setBusy(true);
    setDialogError(undefined);
    try {
      const updated =
        asking === 'complete'
          ? await completeAppointment(appointmentId)
          : await cancelAppointment(appointmentId, reason.trim() || undefined);
      setData((known) => known && { ...known, appointment: updated });
      setAsking(undefined);
      // The backend cancels the reminders still waiting, so read them again.
      setAttempt((count) => count + 1);
    } catch (caught) {
      setDialogError(errorMessage(caught));
      // Someone else completed or cancelled it first: read the appointment again behind the dialog.
      if (
        caught instanceof ApiError &&
        (caught.code === 'MEDICAL_APPOINTMENT_COMPLETION_NOT_ALLOWED' ||
          caught.code === 'MEDICAL_APPOINTMENT_CANCELLATION_NOT_ALLOWED')
      ) {
        setAttempt((count) => count + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  const edit = () => {
    // Clear the notice so it does not outlive a successful retry.
    router.setParams({ notice: undefined });
    router.push({ pathname: '/elder/[id]/appointments/[appointmentId]/edit', params: { id, appointmentId } });
  };

  const appointment = data?.appointment;
  const editable = !!data && canEdit(data.elder.currentUserRole) && appointment?.status === 'SCHEDULED';
  // Copy then sort: Hermes on Android has no Array.prototype.toSorted.
  const rows = [...(reminders ?? [])]
    .sort((a, b) => Date.parse(a.remindAt) - Date.parse(b.remindAt))
    .flatMap((reminder) => {
      const row = reminderRow(reminder);
      return row ? [{ id: reminder.reminderId, sent: reminder.status === 'TRIGGERED', ...row }] : [];
    });

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight: editable
            ? () => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sửa lịch khám"
                  hitSlop={8}
                  style={styles.headerButton}
                  onPress={edit}>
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
          <View accessible accessibilityLabel="Đang tải lịch khám" style={styles.block}>
            <Skeleton width="100%" height={160} radius={Radius.card} />
            <Skeleton width="100%" height={200} radius={Radius.card} />
            <Skeleton width="100%" height={120} radius={Radius.card} />
          </View>
        ) : null}
        {notice === 'reminders' && editable ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            Đã lưu lịch khám nhưng chưa đặt được nhắc lịch. Bấm Đổi để thử lại.
          </ThemedText>
        ) : null}
        {data && appointment ? (
          <>
            <Card style={styles.summary}>
              <View style={styles.pills}>
                <StatusPill {...statusPill(appointment)} />
                {typeLabel(appointment.appointmentType) ? (
                  <StatusPill label={typeLabel(appointment.appointmentType)!} tone="neutral" />
                ) : null}
              </View>
              <ThemedText type="subheading">{appointment.title}</ThemedText>
              <View style={styles.row}>
                <DateBlock date={new Date(appointment.appointmentAt)} />
                <View style={styles.flex}>
                  <ThemedText type="subheading">{timeRange(appointment)}</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {[
                      appointment.estimatedDurationMinutes &&
                        `Khoảng ${appointment.estimatedDurationMinutes} phút`,
                      data.elder.fullName,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </ThemedText>
                </View>
              </View>
            </Card>
            <Facts appointment={appointment} />
            {editable || rows.length || reminders === undefined ? (
              <View style={styles.block}>
                <View style={styles.blockHeader}>
                  <ThemedText type="cardTitle" accessibilityRole="header">
                    Nhắc lịch
                  </ThemedText>
                  {editable ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Đổi nhắc lịch"
                      hitSlop={8}
                      style={styles.headerButton}
                      onPress={edit}>
                      <ThemedText type="label" themeColor="primary">
                        Đổi
                      </ThemedText>
                    </Pressable>
                  ) : null}
                </View>
                {reminders === undefined ? (
                  <ThemedText type="caption" themeColor="textSecondary">
                    Không tải được nhắc lịch.
                  </ThemedText>
                ) : rows.length ? (
                  <Card>
                    {rows.map((row, index) => (
                      <View
                        key={row.id}
                        style={[styles.fact, styles.row, index > 0 && styles.divided, { borderTopColor: theme.border }]}>
                        <Icon
                          name={row.sent ? 'check-circle' : 'notifications'}
                          color={row.sent ? theme.success : theme.secondary}
                        />
                        <View style={styles.flex}>
                          <ThemedText type="label">{row.title}</ThemedText>
                          <ThemedText type="micro" themeColor="textSecondary">
                            {row.detail}
                          </ThemedText>
                        </View>
                      </View>
                    ))}
                  </Card>
                ) : (
                  <ThemedText type="caption" themeColor="textSecondary">
                    Chưa đặt nhắc lịch.
                  </ThemedText>
                )}
              </View>
            ) : null}
            {editable ? (
              <View style={styles.actions}>
                <Button label="Đánh dấu đã khám" onPress={() => ask('complete')} />
                <Button variant="danger" label="Hủy lịch khám" onPress={() => ask('cancel')} />
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
      <ConfirmDialog
        visible={asking === 'complete'}
        title="Đánh dấu đã khám?"
        message={`${appointment?.title ?? 'Lịch khám'} sẽ chuyển sang Đã khám. Nhắc lịch chưa gửi sẽ dừng.`}
        confirmLabel="Đã khám"
        confirmVariant="primary"
        busy={busy}
        error={dialogError}
        onConfirm={act}
        onCancel={() => setAsking(undefined)}
      />
      <ConfirmDialog
        visible={asking === 'cancel'}
        title="Hủy lịch khám?"
        message={`${appointment?.title ?? 'Lịch khám'} sẽ chuyển sang Đã hủy. Nhắc lịch chưa gửi sẽ dừng.`}
        confirmLabel="Hủy lịch"
        cancelLabel="Giữ lịch"
        busy={busy}
        error={dialogError}
        onConfirm={act}
        onCancel={() => setAsking(undefined)}>
        <TextField
          label="Lý do hủy (không bắt buộc)"
          value={reason}
          onChangeText={setReason}
          multiline
          maxLength={500}
          editable={!busy}
        />
      </ConfirmDialog>
    </ThemedView>
  );
}

function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <ThemedView
      type="surface"
      style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }, style]}>
      {children}
    </ThemedView>
  );
}

/** Bác sĩ, Lý do khám, Nơi khám (with a call button), Ghi chú, Lý do hủy. Empty ones are left out. */
function Facts({ appointment }: { appointment: Appointment }) {
  const theme = useTheme();
  const doctor = doctorLine(appointment);
  const facts: { label: string; value: string; sub?: string | null; phone?: string | null }[] = [];
  if (doctor) facts.push({ label: 'Bác sĩ', value: doctor });
  if (appointment.reason) facts.push({ label: 'Lý do khám', value: appointment.reason });
  if (appointment.facilityName || appointment.facilityAddress) {
    facts.push({
      label: 'Nơi khám',
      value: (appointment.facilityName || appointment.facilityAddress)!,
      sub: appointment.facilityName ? appointment.facilityAddress : null,
      phone: appointment.facilityPhone,
    });
  }
  if (appointment.notes) facts.push({ label: 'Ghi chú', value: appointment.notes });
  if (appointment.cancellationReason) {
    facts.push({ label: 'Lý do hủy', value: appointment.cancellationReason });
  }
  if (!facts.length) return null;

  return (
    <Card style={styles.facts}>
      {facts.map((fact, index) => (
        <View
          key={fact.label}
          style={[styles.fact, styles.row, index > 0 && styles.divided, { borderTopColor: theme.border }]}>
          <View style={styles.flex}>
            <ThemedText type="caption" themeColor="textSecondary">
              {fact.label}
            </ThemedText>
            <ThemedText type="label">{fact.value}</ThemedText>
            {fact.sub ? (
              <ThemedText type="caption" themeColor="textSecondary">
                {fact.sub}
              </ThemedText>
            ) : null}
          </View>
          {fact.phone ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gọi nơi khám"
              onPress={() => Linking.openURL(`tel:${fact.phone}`)}
              style={({ pressed }) => [
                styles.call,
                { backgroundColor: theme.backgroundSelected },
                pressed && styles.pressed,
              ]}>
              <Icon name="call" color={theme.primary} />
            </Pressable>
          ) : null}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.three },
  block: { gap: Spacing.twoHalf },
  card: { borderWidth: 1, borderRadius: Radius.card, paddingHorizontal: Spacing.three },
  summary: { gap: Spacing.three, padding: 20 },
  facts: { paddingVertical: Spacing.one },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf },
  flex: { flex: 1, minWidth: 0, gap: Spacing.half },
  fact: { paddingVertical: Spacing.twoHalf },
  divided: { borderTopWidth: 1 },
  call: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  headerButton: {
    minWidth: 44,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { gap: Spacing.two, marginTop: Spacing.three },
});
