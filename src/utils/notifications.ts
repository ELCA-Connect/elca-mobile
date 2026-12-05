// Rules of the notification inbox and of opening a notification: day groups, times, the badge,
// colours, filter queries and where a tap leads. NotificationResponse in
// docs/design/api/openapi-2026-10-30.json; the push payload in the notification guide, section 11.2.
// Pure on purpose (no React Native or `@/` imports at run time): scripts/check-notifications.mjs
// runs it in Node. Node runs the file as it is and tsc refuses `.ts` import paths, so the small
// date helpers it shares with format.ts are repeated.

import type { AppNotification, NotificationType } from '@/services/api';

const DAY = 86_400_000;
const pad = (value: number) => String(value).padStart(2, '0');

/** Calendar days from `at` back to `now`, on the device's calendar. Rounding absorbs a DST hour. */
function daysBefore(now: Date, at: Date) {
  const midnight = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((midnight(now) - midnight(at)) / DAY);
}

export type DayGroup = 'Hôm nay' | 'Hôm qua' | 'Trước đó';

/** The heading a notification sits under. A time ahead of the device clock counts as today. */
export function dayGroup(dateTime: string, now = new Date()): DayGroup {
  const days = daysBefore(now, new Date(dateTime));
  if (days <= 0) return 'Hôm nay';
  return days === 1 ? 'Hôm qua' : 'Trước đó';
}

/** "07:05" today and yesterday, "20/10" before. */
export function timeText(dateTime: string, now = new Date()) {
  const at = new Date(dateTime);
  return dayGroup(dateTime, now) === 'Trước đó'
    ? `${pad(at.getDate())}/${pad(at.getMonth() + 1)}`
    : `${pad(at.getHours())}:${pad(at.getMinutes())}`;
}

/** Consecutive items under their day heading. The list order (newest first) is kept. */
export function groupByDay<T extends { occurredAt: string }>(items: T[], now = new Date()) {
  const groups: { title: DayGroup; items: T[] }[] = [];
  for (const item of items) {
    const title = dayGroup(item.occurredAt, now);
    const last = groups.at(-1);
    if (last?.title === title) last.items.push(item);
    else groups.push({ title, items: [item] });
  }
  return groups;
}

/** The bell's badge: hidden at 0, "9+" above 9. */
export function badgeText(count: number) {
  if (count <= 0) return undefined;
  return count > 9 ? '9+' : String(count);
}

/** Emergency red only for CRITICAL (falls, SOS); a missed dose is a WARNING. */
export function severityTone(severity: AppNotification['severity']) {
  if (severity === 'CRITICAL') return 'emergency';
  return severity === 'WARNING' ? 'warning' : 'primary';
}

export function typeIcon(type: NotificationType) {
  if (type === 'MEDICATION_REMINDER') return 'medication';
  return type === 'APPOINTMENT_REMINDER' ? 'calendar-month' : 'notifications';
}

export type Filter = 'ALL' | 'UNREAD' | 'MEDICATION_REMINDER' | 'APPOINTMENT_REMINDER';

/** The inbox filters one type at a time; the device alert list covers both emergency types. */
export const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'UNREAD', label: 'Chưa đọc' },
  { value: 'MEDICATION_REMINDER', label: 'Thuốc' },
  { value: 'APPOINTMENT_REMINDER', label: 'Lịch khám' },
];

/** The query of GET /notifications for a chip. */
export function filterQuery(filter: Filter): { read?: boolean; type?: NotificationType } {
  if (filter === 'ALL') return {};
  if (filter === 'UNREAD') return { read: false };
  return { type: filter };
}

type Row = Pick<AppNotification, 'title' | 'body' | 'elderProfileName' | 'occurredAt'>;

/** "Lê Thị Lan • 09:00". */
export const subline = (item: Row, now = new Date()) =>
  [item.elderProfileName, timeText(item.occurredAt, now)].filter(Boolean).join(' • ');

/** What a screen reader says for a row. */
export const notificationLabel = (item: Row, read: boolean, now = new Date()) =>
  [read ? undefined : 'Chưa đọc', item.title, item.body, subline(item, now)]
    .filter(Boolean)
    // A body that already ends in a full stop would otherwise read "..".
    .map((part) => (part as string).replace(/[.\s]+$/, ''))
    .join('. ');

export type NotificationTarget =
  | { kind: 'appointment'; elderId: string; appointmentId: string }
  | { kind: 'intake'; intakeId: string }
  | { kind: 'emergencyAlert'; elderId: string; alertId: string }
  | { kind: 'inbox' };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Where a notification opens. `source` is a push's `data` (every value a string) or an inbox item
 * from inboxSource(). Anything missing or unknown opens the inbox instead of failing.
 */
export function notificationTarget(source: Record<string, unknown> | undefined): NotificationTarget {
  const text = (key: string) => {
    const value = source?.[key];
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  };
  const type = text('type');
  if (type === 'APPOINTMENT_REMINDER') {
    // sourceId is the reminder's id, which opens nothing; the appointment id comes in data.
    const elderId = text('elderProfileId');
    const appointmentId = text('appointmentId');
    if (elderId && appointmentId) return { kind: 'appointment', elderId, appointmentId };
  }
  if (type === 'MEDICATION_REMINDER') {
    const intakeId = text('sourceId');
    if (intakeId) return { kind: 'intake', intakeId };
  }
  if (type === 'FALL_ALERT' || type === 'SOS_ALERT') {
    const elderId = text('elderProfileId');
    const alertId = text('alertId');
    if (elderId && alertId && UUID.test(elderId) && UUID.test(alertId)) return { kind: 'emergencyAlert', elderId, alertId };
  }
  return { kind: 'inbox' };
}

/** An inbox item in the shape notificationTarget() reads: `data`, then the item's own non-null fields. */
export function inboxSource(
  item: Pick<AppNotification, 'type' | 'sourceId' | 'elderProfileId' | 'data'>,
): Record<string, unknown> {
  const own = { type: item.type, sourceId: item.sourceId, elderProfileId: item.elderProfileId };
  return {
    ...item.data,
    ...Object.fromEntries(Object.entries(own).filter(([, value]) => value != null)),
  };
}
