import assert from 'node:assert/strict';

import {
  badgeText,
  dayGroup,
  filterQuery,
  FILTERS,
  groupByDay,
  inboxSource,
  notificationLabel,
  notificationTarget,
  severityTone,
  subline,
  timeText,
  typeIcon,
} from '../src/utils/notifications.ts';

// Local times, so the checks pass in any time zone.
const at = (day, hours, minutes = 0) => new Date(2026, 9, day, hours, minutes).toISOString();
const now = new Date(2026, 9, 31, 10, 0);

// Day groups, around midnight.
assert.equal(dayGroup(at(31, 0, 0), now), 'Hôm nay');
assert.equal(dayGroup(at(31, 23, 59), now), 'Hôm nay');
assert.equal(dayGroup(at(30, 23, 59), now), 'Hôm qua');
assert.equal(dayGroup(at(30, 0, 0), now), 'Hôm qua');
assert.equal(dayGroup(at(29, 23, 59), now), 'Trước đó');

// Time: HH:mm today and yesterday, dd/MM before.
assert.equal(timeText(at(31, 7, 5), now), '07:05');
assert.equal(timeText(at(30, 16, 42), now), '16:42');
assert.equal(timeText(at(20, 9, 0), now), '20/10');

// Grouping keeps the list order (the backend sends newest first).
const items = [
  { id: 'a', occurredAt: at(31, 9) },
  { id: 'b', occurredAt: at(31, 7) },
  { id: 'c', occurredAt: at(30, 16) },
  { id: 'd', occurredAt: at(20, 20) },
];
assert.deepEqual(
  groupByDay(items, now).map((group) => [group.title, group.items.map((item) => item.id)]),
  [
    ['Hôm nay', ['a', 'b']],
    ['Hôm qua', ['c']],
    ['Trước đó', ['d']],
  ],
);
assert.deepEqual(groupByDay([], now), []);

// Badge.
assert.equal(badgeText(0), undefined);
assert.equal(badgeText(-1), undefined);
assert.equal(badgeText(1), '1');
assert.equal(badgeText(9), '9');
assert.equal(badgeText(10), '9+');

// Colour and icon.
assert.equal(severityTone('INFO'), 'primary');
assert.equal(severityTone('WARNING'), 'warning');
assert.equal(severityTone('CRITICAL'), 'emergency');
assert.equal(typeIcon('MEDICATION_REMINDER'), 'medication');
assert.equal(typeIcon('APPOINTMENT_REMINDER'), 'calendar-month');
assert.equal(typeIcon('FALL_ALERT'), 'notifications');

// Filters.
assert.deepEqual(FILTERS.map((filter) => filter.label), ['Tất cả', 'Chưa đọc', 'Thuốc', 'Lịch khám']);
assert.deepEqual(filterQuery('ALL'), {});
assert.deepEqual(filterQuery('UNREAD'), { read: false });
assert.deepEqual(filterQuery('MEDICATION_REMINDER'), { type: 'MEDICATION_REMINDER' });
assert.deepEqual(filterQuery('APPOINTMENT_REMINDER'), { type: 'APPOINTMENT_REMINDER' });

// Rows.
const item = {
  notificationId: 'n-1',
  elderProfileId: 'elder-1',
  elderProfileName: 'Lê Thị Lan',
  type: 'APPOINTMENT_REMINDER',
  severity: 'INFO',
  sourceType: 'APPOINTMENT_REMINDER',
  sourceId: 'reminder-1',
  title: 'Nhắc lịch khám ngày mai',
  body: 'Khám tim mạch định kỳ lúc 09:00.',
  data: { appointmentId: 'appt-1' },
  occurredAt: at(31, 9),
  createdAt: at(31, 9),
  readAt: null,
  read: false,
};
assert.equal(subline(item, now), 'Lê Thị Lan • 09:00');
assert.equal(subline({ ...item, elderProfileName: null }, now), '09:00');
assert.equal(
  notificationLabel(item, false, now),
  'Chưa đọc. Nhắc lịch khám ngày mai. Khám tim mạch định kỳ lúc 09:00. Lê Thị Lan • 09:00',
);
assert.equal(
  notificationLabel({ ...item, body: null }, true, now),
  'Nhắc lịch khám ngày mai. Lê Thị Lan • 09:00',
);

// Where a notification opens.
assert.deepEqual(notificationTarget(inboxSource(item)), {
  kind: 'appointment',
  elderId: 'elder-1',
  appointmentId: 'appt-1',
});
// A push carries everything as strings in data.
assert.deepEqual(
  notificationTarget({
    notificationId: 'n-1',
    type: 'APPOINTMENT_REMINDER',
    sourceId: 'reminder-1',
    appointmentId: ' appt-1 ',
    elderProfileId: 'elder-1',
  }),
  { kind: 'appointment', elderId: 'elder-1', appointmentId: 'appt-1' },
);
assert.deepEqual(
  notificationTarget({ type: 'MEDICATION_REMINDER', sourceId: 'intake-1', elderProfileId: 'elder-1' }),
  { kind: 'intake', intakeId: 'intake-1' },
);
// Missing keys, other types, or nothing at all fall back to the inbox.
assert.deepEqual(notificationTarget({ type: 'APPOINTMENT_REMINDER', sourceId: 'reminder-1' }), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 'MEDICATION_REMINDER' }), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 'MEDICATION_REMINDER', sourceId: '' }), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 'FALL_ALERT', sourceId: 'x' }), { kind: 'inbox' });
const elderId = '0d90b0c2-2a5c-4eaf-bac8-032c63729cff';
const alertId = '4f593dc4-393a-4cbf-b10e-797db62bf866';
for (const type of ['FALL_ALERT', 'SOS_ALERT']) {
  assert.deepEqual(notificationTarget({ type, elderProfileId: elderId, alertId }), { kind: 'emergencyAlert', elderId, alertId });
  assert.deepEqual(notificationTarget(inboxSource({ ...item, type, elderProfileId: elderId, data: { alertId } })),
    { kind: 'emergencyAlert', elderId, alertId });
  assert.deepEqual(notificationTarget({ type, elderProfileId: elderId, sourceId: alertId }), { kind: 'inbox' });
  assert.deepEqual(notificationTarget({ type, elderProfileId: elderId, alertId: 'sos' }), { kind: 'inbox' });
}
assert.deepEqual(notificationTarget({ type: 'SYSTEM', elderProfileId: elderId, alertId }), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 'SOS_ALERT', elderProfileId: 'invalid', alertId }), { kind: 'inbox' });
assert.deepEqual(notificationTarget(undefined), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 42 }), { kind: 'inbox' });
// The item's own fields win over data; null fields do not erase data's keys.
assert.deepEqual(
  inboxSource({ ...item, elderProfileId: null, data: { elderProfileId: 'elder-2', appointmentId: 'appt-1' } }),
  { elderProfileId: 'elder-2', appointmentId: 'appt-1', type: 'APPOINTMENT_REMINDER', sourceId: 'reminder-1' },
);
assert.deepEqual(inboxSource({ ...item, data: null }), {
  type: 'APPOINTMENT_REMINDER',
  sourceId: 'reminder-1',
  elderProfileId: 'elder-1',
});

console.log('notifications: all checks passed');
