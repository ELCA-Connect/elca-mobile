import assert from 'node:assert/strict';

import {
  addressLine,
  APPOINTMENT_TYPES,
  appointmentBody,
  appointmentChanges,
  appointmentInstant,
  appointmentServerErrors,
  appointmentValues,
  configuredOffsets,
  dayText,
  DEFAULT_REMINDERS,
  doctorLine,
  futureOffsets,
  isMoved,
  offsetText,
  placeLine,
  REMINDER_OFFSETS,
  reminderPlan,
  reminderRow,
  statusPill,
  timeRange,
  typeLabel,
  validateAppointment,
  whenText,
} from '../src/utils/appointments.ts';

// Local times, so the checks pass in any time zone. Friday 23/10/2026, 10:00.
const now = new Date(2026, 9, 23, 10, 0);
const at = (day, hours, minutes = 0, month = 9) =>
  new Date(2026, month, day, hours, minutes).toISOString();
const appointment = (extra = {}) => ({
  appointmentId: 'a1',
  elderProfileId: 'e1',
  createdByUserId: 'u1',
  title: 'Khám tim mạch định kỳ',
  appointmentType: 'FOLLOW_UP',
  reason: null,
  doctorName: 'BS. Lê Hoàng Mai',
  specialty: 'Tim mạch',
  facilityName: 'BV Đại học Y Dược TP.HCM',
  facilityAddress: '215 Hồng Bàng, Q.5',
  facilityPhone: null,
  appointmentAt: at(24, 9),
  zoneId: 'Asia/Ho_Chi_Minh',
  estimatedDurationMinutes: 60,
  notes: null,
  status: 'SCHEDULED',
  completedAt: null,
  cancelledAt: null,
  cancellationReason: null,
  createdAt: at(20, 8),
  updatedAt: at(20, 8),
  ...extra,
});

// The day in words.
assert.equal(dayText(at(23, 18), now), 'Hôm nay');
assert.equal(dayText(at(24, 0, 30), now), 'Ngày mai');
assert.equal(dayText(at(22, 23), now), 'Hôm qua');
assert.equal(dayText(at(30, 14, 30), now), 'Sau 7 ngày');
assert.equal(dayText(at(22, 9, 0, 10), now), 'Sau 30 ngày');
assert.equal(dayText(at(23, 9, 0, 10), now), '23/11/2026');
assert.equal(dayText(at(20, 9), now), '20/10/2026');

// The time line of a card.
assert.equal(timeRange(appointment()), '09:00 - 10:00');
assert.equal(timeRange(appointment({ estimatedDurationMinutes: null })), '09:00');
assert.equal(timeRange(appointment({ appointmentAt: at(24, 23, 30) })), '23:30 - 00:30');
assert.equal(whenText(appointment(), now), 'Ngày mai • 09:00 - 10:00');
assert.equal(whenText(appointment({ appointmentAt: at(30, 14, 30), estimatedDurationMinutes: null }), now), 'Sau 7 ngày • 14:30');

// Who and where.
assert.equal(doctorLine(appointment()), 'BS. Lê Hoàng Mai • Tim mạch');
assert.equal(doctorLine(appointment({ doctorName: null, specialty: null })), undefined);
assert.equal(placeLine(appointment()), 'BV Đại học Y Dược TP.HCM • Tim mạch');
assert.equal(placeLine(appointment({ facilityName: null })), 'BS. Lê Hoàng Mai • Tim mạch');
assert.equal(addressLine(appointment()), 'BV Đại học Y Dược TP.HCM, 215 Hồng Bàng, Q.5');
assert.equal(addressLine(appointment({ facilityName: null, facilityAddress: null })), undefined);

assert.equal(APPOINTMENT_TYPES.length, 4);
assert.equal(typeLabel('FOLLOW_UP'), 'Tái khám');
assert.equal(typeLabel('Khám sức khỏe'), 'Khám sức khỏe');
assert.equal(typeLabel(null), undefined);

// The status pill.
assert.deepEqual(statusPill(appointment(), now), { label: 'Sắp tới • Ngày mai', tone: 'primary' });
assert.deepEqual(statusPill(appointment({ appointmentAt: at(22, 9) }), now), {
  label: 'Chưa đánh dấu đã khám',
  tone: 'warning',
});
assert.deepEqual(statusPill(appointment({ status: 'COMPLETED' }), now), { label: 'Đã khám', tone: 'success' });
assert.deepEqual(statusPill(appointment({ status: 'CANCELLED' }), now), { label: 'Đã hủy', tone: 'neutral' });

// Reminders.
assert.deepEqual(REMINDER_OFFSETS.map(offsetText), ['1 tuần', '1 ngày', '3 giờ', '1 giờ', '30 phút']);
assert.equal(offsetText(45), '45 phút');
assert.equal(offsetText(2880), '2 ngày');

const reminder = (offsetMinutes, status, remindAt, triggeredAt = null) => ({
  reminderId: `r-${offsetMinutes}-${status}`,
  appointmentId: 'a1',
  offsetMinutes,
  remindAt,
  status,
  triggeredAt,
  cancelledAt: null,
  createdAt: at(20, 8),
  updatedAt: at(20, 8),
});
const reminders = [
  reminder(60, 'PENDING', at(24, 8)),
  reminder(1440, 'TRIGGERED', at(23, 9), at(23, 9)),
  reminder(30, 'CANCELLED', at(24, 8, 30)),
  reminder(1440, 'CANCELLED', at(22, 9)),
];
assert.deepEqual(configuredOffsets(reminders), [1440, 60]);
assert.deepEqual(configuredOffsets([]), []);
assert.deepEqual(reminderRow(reminders[0], now), { title: 'Trước 1 giờ', detail: 'Sẽ gửi lúc 08:00 ngày mai' });
assert.deepEqual(reminderRow(reminders[1], now), { title: 'Trước 1 ngày', detail: 'Đã gửi lúc 09:00 hôm nay' });
assert.equal(reminderRow(reminders[2], now), undefined);
assert.equal(reminderRow(reminder(10080, 'PENDING', at(2, 9, 0, 10)), now).detail, 'Sẽ gửi lúc 09:00 ngày 02/11');

// What to do with the reminders after saving.
assert.equal(reminderPlan([1440, 60], [60, 1440], false), 'keep');
assert.equal(reminderPlan([1440, 60], [60, 1440], true), 'replace');
assert.equal(reminderPlan([60], [60, 1440], false), 'replace');
assert.equal(reminderPlan([30], [], false), 'replace');
assert.equal(reminderPlan([], [60], false), 'clear');
assert.equal(reminderPlan([], [], true), 'keep');

// Form values.
const fresh = appointmentValues();
assert.equal(fresh.date, '');
assert.equal(fresh.time, '08:00');
assert.equal(fresh.duration, '60');
assert.deepEqual(fresh.reminders, DEFAULT_REMINDERS);
const savedValues = appointmentValues(appointment(), [1440, 60]);
assert.equal(savedValues.date, '24/10/2026');
assert.equal(savedValues.time, '09:00');
assert.equal(savedValues.duration, '60');
assert.equal(savedValues.appointmentType, 'FOLLOW_UP');
assert.equal(savedValues.reason, '');
// A type saved as a quick-pick label maps to that pick, so the form shows no duplicate chip.
assert.equal(appointmentValues(appointment({ appointmentType: 'Tái khám' }), []).appointmentType, 'FOLLOW_UP');
assert.equal(appointmentValues(appointment({ appointmentType: 'Răng hàm mặt' }), []).appointmentType, 'Răng hàm mặt');
assert.equal(appointmentValues(appointment({ estimatedDurationMinutes: null }), []).duration, '');

// Date and time to an instant.
assert.equal(appointmentInstant({ date: '24/10/2026', time: '09:00' }), at(24, 9));
assert.equal(appointmentInstant({ date: '31/02/2026', time: '09:00' }), undefined);
assert.equal(appointmentInstant({ date: '24/10/2026', time: '24:00' }), undefined);
assert.equal(appointmentInstant({ date: '24/10/26', time: '09:00' }), undefined);

// Validation.
const filled = { ...fresh, title: ' Khám mắt ', date: '24/10/2026', time: '09:00' };
assert.deepEqual(validateAppointment(filled, undefined, now), {});
assert.deepEqual(validateAppointment({ ...fresh, title: '  ' }, undefined, now), {
  title: 'Nhập tên lịch khám.',
  date: 'Nhập ngày khám.',
});
assert.equal(validateAppointment({ ...filled, date: '31/02/2026' }, undefined, now).date, 'Ngày chưa đúng. Ví dụ: 24/10/2026.');
assert.equal(validateAppointment({ ...filled, time: '9h' }, undefined, now).time, 'Giờ chưa đúng. Ví dụ: 09:00.');
assert.equal(
  validateAppointment({ ...filled, date: '23/10/2026', time: '09:30' }, undefined, now).date,
  'Chọn ngày giờ sau thời điểm hiện tại.',
);
// A past appointment can still be edited while its time is left alone.
const past = appointment({ appointmentAt: at(22, 9) });
assert.deepEqual(validateAppointment(appointmentValues(past, []), past, now), {});
assert.equal(validateAppointment({ ...filled, title: 'x'.repeat(151) }, undefined, now).title, 'Tối đa 150 ký tự.');
assert.equal(validateAppointment({ ...filled, notes: 'x'.repeat(2001) }, undefined, now).notes, 'Tối đa 2000 ký tự.');
assert.equal(
  validateAppointment({ ...filled, facilityPhone: '0901 234' }, undefined, now).facilityPhone,
  'Số điện thoại gồm 8 đến 15 chữ số.',
);
assert.deepEqual(validateAppointment({ ...filled, facilityPhone: '090 123 4567' }, undefined, now), {});

// The creation body.
assert.deepEqual(appointmentBody({ ...filled, appointmentType: 'FOLLOW_UP', facilityPhone: '090 123 4567' }), {
  title: 'Khám mắt',
  appointmentType: 'FOLLOW_UP',
  facilityPhone: '0901234567',
  appointmentAt: at(24, 9),
  zoneId: 'Asia/Ho_Chi_Minh',
  estimatedDurationMinutes: 60,
});
assert.equal(appointmentBody({ ...filled, duration: '' }).estimatedDurationMinutes, undefined);

// The PATCH body: only what changed.
const saved = appointment();
assert.deepEqual(appointmentChanges(appointmentValues(saved, []), saved), {});
assert.deepEqual(
  appointmentChanges(
    { ...appointmentValues(saved, []), time: '10:00', duration: '', notes: 'Mang sổ khám', specialty: '' },
    saved,
  ),
  { appointmentAt: at(24, 10), clearEstimatedDuration: true, notes: 'Mang sổ khám', specialty: '' },
);
assert.equal(appointmentChanges({ ...appointmentValues(saved, []), duration: '120' }, saved).estimatedDurationMinutes, 120);
// Seconds kept by the backend are not a move.
const withSeconds = appointment({ appointmentAt: new Date(2026, 9, 24, 9, 0, 30).toISOString() });
assert.deepEqual(appointmentChanges(appointmentValues(withSeconds, []), withSeconds), {});
assert.equal(isMoved(appointmentValues(withSeconds, []), withSeconds), false);
assert.equal(isMoved({ date: '25/10/2026', time: '09:00' }, saved), true);
assert.equal(isMoved({ date: '', time: '09:00' }, saved), false);

// The backend's field errors.
assert.deepEqual(
  appointmentServerErrors([
    { field: 'appointmentAt', message: 'must be a future date' },
    { field: 'estimatedDurationMinutes', message: 'must be at least 5' },
    { field: 'facilityPhone', message: 'invalid' },
    { field: 'zoneId', message: 'not on the form' },
  ]),
  {
    date: 'must be a future date',
    duration: 'must be at least 5',
    facilityPhone: 'Số điện thoại gồm 8 đến 15 chữ số.',
  },
);
assert.deepEqual(
  appointmentServerErrors([
    { field: 'appointmentAt', message: 'MEDICAL_APPOINTMENT_AT_MUST_BE_FUTURE' },
    { field: 'facilityPhone', message: 'MEDICAL_APPOINTMENT_FACILITY_PHONE_INVALID' },
    { field: 'title', message: 'SOME_OTHER_CODE' },
  ]),
  {
    date: 'Chọn ngày giờ sau thời điểm hiện tại.',
    facilityPhone: 'Số điện thoại gồm 8 đến 15 chữ số.',
    title: 'Thông tin chưa hợp lệ.',
  },
);

// Reminders whose time is already past are dropped.
assert.deepEqual(futureOffsets([10080, 1440, 180, 60, 30], { date: '24/10/2026', time: '09:00' }, now), [180, 60, 30]);
assert.deepEqual(futureOffsets([1440, 60], { date: '', time: '09:00' }, now), []);

// A saved phone can be cleared: the PATCH sends '' and the backend stores null.
{
  const saved = appointment({ facilityPhone: '0901234567' });
  const cleared = { ...appointmentValues(saved, []), facilityPhone: '' };
  assert.deepEqual(validateAppointment(cleared, saved, now), {});
  assert.deepEqual(appointmentChanges(cleared, saved), { facilityPhone: '' });
}

console.log('appointments: all checks passed');
