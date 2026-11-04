import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { DateBlock } from '@/components/date-block';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon, type IconName } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { StatusPill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { usePagedList } from '@/hooks/use-paged-list';
import { useTheme } from '@/hooks/use-theme';
import { appointmentReportRange } from '@/utils/reports';
import {
  canEdit,
  getAppointments,
  getReminders,
  type Appointment,
  type AppointmentStatus,
  type ElderProfile,
} from '@/services/api';
import {
  addressLine,
  configuredOffsets,
  doctorLine,
  offsetText,
  placeLine,
  statusPill,
  whenText,
} from '@/utils/appointments';

const FILTERS: { value: AppointmentStatus; label: string }[] = [
  { value: 'SCHEDULED', label: 'Sắp tới' },
  { value: 'COMPLETED', label: 'Đã khám' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const EMPTY: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Chưa có lịch khám sắp tới',
  COMPLETED: 'Chưa có lịch đã khám',
  CANCELLED: 'Chưa có lịch đã hủy',
};

/** The "Lịch khám" pane of the Schedule tab: one elder's appointments, by status. */
export function AppointmentPane({ elder, initialStatus = 'SCHEDULED', range }: {
  elder: ElderProfile;
  initialStatus?: AppointmentStatus;
  range?: { from: string; to: string };
}) {
  const focused = useIsFocused();
  const [status, setStatus] = useState<AppointmentStatus>(initialStatus);
  // Counts each return to the tab, so the list reads again after an add, edit, complete or cancel.
  const [seen, setSeen] = useState({ focused, visit: 0 });
  if (seen.focused !== focused) setSeen({ focused, visit: seen.visit + (focused ? 1 : 0) });
  // ponytail: a new key starts the list over, so it shows its skeleton again on each return.
  // Give usePagedList a refresh that keeps the old items if that ever bothers anyone.
  const list = usePagedList(`${elder.id}:${status}:${range?.from}:${range?.to}:${seen.visit}`, (page) => {
    const effective = range && appointmentReportRange(status, range);
    if (effective && Date.parse(effective.from) >= Date.parse(effective.to)) return Promise.resolve({
      content: [], number: page, size: 20, totalElements: 0, totalPages: 0, first: true, last: true, empty: true,
    });
    return getAppointments(elder.id, {
      status,
      from: effective?.from,
      to: effective?.to,
      page,
      size: 20,
      sort: [status === 'SCHEDULED' ? 'appointmentAt,asc' : 'appointmentAt,desc'],
    });
  });
  const now = new Date();
  // The first one still ahead gets the full card. SCHEDULED ones already past sit above it,
  // waiting for "Đánh dấu đã khám".
  const next =
    status === 'SCHEDULED'
      ? list.items.find((item) => Date.parse(item.appointmentAt) >= now.getTime())
      : undefined;
  const nextId = next?.appointmentId;
  const add = () =>
    router.push({ pathname: '/elder/[id]/appointments/new', params: { id: elder.id } });
  const canAdd = status === 'SCHEDULED' && canEdit(elder.currentUserRole);
  const [offsets, setOffsets] = useState<{ id: string; minutes: number[] }>();

  useEffect(() => {
    if (!nextId) return;
    let active = true;
    // Only the "Nhắc trước" line depends on this; without it the card leaves the line out.
    getReminders(nextId).then(
      (reminders) => {
        if (active) setOffsets({ id: nextId, minutes: configuredOffsets(reminders) });
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [nextId, seen.visit]);

  // Before the first page arrives the pager is neither loading nor done.
  const waiting = list.loading || (!list.done && !list.items.length && !list.error);

  return (
    <View style={styles.list}>
      {range ? <ThemedText type="caption" themeColor="textSecondary">
        {new Date(range.from).toLocaleDateString('vi-VN')} – {new Date(Date.parse(range.to) - 1).toLocaleDateString('vi-VN')}
      </ThemedText> : null}
      <ChoiceChips
        label="Trạng thái lịch khám"
        labelHidden
        options={FILTERS}
        value={status}
        onChange={(value) => setStatus(value as AppointmentStatus)}
      />
      {list.items.map((appointment) => (
        <AppointmentCard
          key={appointment.appointmentId}
          appointment={appointment}
          now={now}
          expanded={appointment.appointmentId === nextId}
          offsets={offsets?.id === appointment.appointmentId ? offsets.minutes : undefined}
          onPress={() =>
            router.push({
              pathname: '/elder/[id]/appointments/[appointmentId]',
              params: { id: elder.id, appointmentId: appointment.appointmentId },
            })
          }
        />
      ))}
      {waiting ? (
        <View accessible accessibilityLabel="Đang tải lịch khám" style={styles.list}>
          {[0, 1].map((key) => (
            <Skeleton key={key} width="100%" height={112} radius={Radius.card} />
          ))}
        </View>
      ) : null}
      {list.error ? <ErrorNotice message={list.error} onRetry={list.more} /> : null}
      {list.items.length && !list.done && !list.loading && !list.error ? (
        <Button variant="outline" label="Xem thêm" onPress={list.more} />
      ) : null}
      {list.done && !list.items.length ? (
        <EmptyState
          icon="calendar-month"
          title={EMPTY[status]}
          message={`Lịch khám của ${elder.fullName} sẽ hiện ở đây.`}
          action={canAdd ? { label: 'Thêm lịch khám', onPress: add } : undefined}
        />
      ) : null}
      {canAdd && list.items.length ? (
        <Button variant="outline" label="Thêm lịch khám" onPress={add} />
      ) : null}
    </View>
  );
}

type AppointmentCardProps = {
  appointment: Appointment;
  now: Date;
  /** The next appointment: place, notes and reminders shown, teal day tile. */
  expanded: boolean;
  offsets?: number[];
  onPress?: () => void;
};

function AppointmentCard({ appointment, now, expanded, offsets, onPress }: AppointmentCardProps) {
  const theme = useTheme();
  const pill = statusPill(appointment, now);
  const second = expanded ? doctorLine(appointment) : placeLine(appointment);
  const address = expanded ? addressLine(appointment) : undefined;
  const notes = expanded ? appointment.notes : null;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          boxShadow: cardShadow(theme.shadow),
        },
        pressed && styles.pressed,
      ]}>
      <View style={styles.row}>
        <DateBlock
          date={new Date(appointment.appointmentAt)}
          tone={expanded ? 'primary' : 'secondary'}
        />
        <View style={styles.flex}>
          <ThemedText type="micro" themeColor={expanded ? 'primary' : 'secondary'}>
            {whenText(appointment, now)}
          </ThemedText>
          <ThemedText type="cardTitle">{appointment.title}</ThemedText>
          {second ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {second}
            </ThemedText>
          ) : null}
          {pill.tone === 'warning' ? (
            <View style={styles.pill}>
              <StatusPill {...pill} />
            </View>
          ) : null}
        </View>
        {onPress && !expanded ? <Icon name="chevron-right" color={theme.textSecondary} /> : null}
      </View>
      {address || notes ? (
        <View style={[styles.facts, { backgroundColor: theme.background }]}>
          {address ? <Line icon="location-on" text={address} /> : null}
          {notes ? <Line icon="notes" text={notes} /> : null}
        </View>
      ) : null}
      {offsets?.length ? (
        <View style={styles.reminders}>
          <Icon name="notifications" size={16} color={theme.textSecondary} />
          <ThemedText type="micro" themeColor="textSecondary">
            Nhắc trước
          </ThemedText>
          {offsets.map((minutes) => (
            <StatusPill key={minutes} label={offsetText(minutes)} tone="secondary" />
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

function Line({ icon, text }: { icon: IconName; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.line}>
      <Icon name={icon} size={18} color={icon === 'location-on' ? theme.primary : theme.secondary} />
      <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  card: { gap: Spacing.twoHalf, padding: Spacing.three, borderWidth: 1, borderRadius: Radius.card },
  pressed: { opacity: 0.7 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.twoHalf },
  flex: { flex: 1, minWidth: 0, gap: Spacing.half },
  pill: { alignSelf: 'flex-start', marginTop: Spacing.one },
  facts: { gap: Spacing.one, padding: Spacing.twoHalf, borderRadius: Radius.button },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  reminders: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.one },
});
