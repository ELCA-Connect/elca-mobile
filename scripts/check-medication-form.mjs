import assert from 'node:assert/strict';

import {
  dateRange,
  formatDay,
  maskTime,
  medicationBody,
  medicationLine,
  medicationServerErrors,
  medicationTitle,
  medicationValues,
  parseAmount,
  parseDay,
  parseTime,
  recurrenceText,
  scheduleBody,
  scheduleChanges,
  scheduleLine,
  scheduleSentence,
  scheduleServerErrors,
  scheduleValues,
  timeText,
  validateMedication,
  validateSchedule,
} from '../src/utils/medication-form.ts';

// Numbers take a decimal comma.
assert.equal(parseAmount('0,5'), 0.5);
assert.equal(parseAmount(' 5 '), 5);
assert.equal(parseAmount('5mg'), undefined);
assert.equal(parseAmount(''), undefined);
assert.equal(parseAmount('9'.repeat(309)), undefined);
assert.equal(parseAmount('-1'), undefined);

// Dates: real days only, and the future is fine (unlike a birth date).
assert.equal(parseDay('26/10/2030'), '2030-10-26');
assert.equal(parseDay('31/04/2026'), undefined);
assert.equal(parseDay('2026-10-26'), undefined);
assert.equal(parseDay('29/02/2028'), '2028-02-29');
assert.equal(parseDay('29/02/2026'), undefined);
assert.equal(formatDay('2026-10-01'), '01/10/2026');

// Times.
assert.equal(maskTime('8'), '8');
assert.equal(maskTime('080'), '08:0');
assert.equal(maskTime('08001'), '08:00');
assert.equal(parseTime('08:00'), '08:00');
assert.equal(parseTime('23:59'), '23:59');
assert.equal(parseTime('24:00'), undefined);
assert.equal(parseTime('8:00'), undefined);
assert.equal(timeText('08:00:00'), '08:00');
assert.equal(timeText('08:00'), '08:00');

// --- Medication form

const saved = {
  medicationId: 'm1',
  name: 'Amlodipine',
  strengthValue: 5,
  strengthUnit: 'mg',
  form: 'Viên nén',
  purpose: 'Huyết áp',
  instructions: null,
  prescribedBy: null,
  notes: 'Tránh ăn bưởi',
};

const empty = medicationValues();
assert.equal(Object.keys(empty).length, 8);
assert.deepEqual(validateMedication(empty), { name: 'Nhập tên thuốc.' });
assert.deepEqual(validateMedication({ ...empty, name: 'A', strengthValue: '0,5' }), {
  strengthUnit: 'Nhập đơn vị khi có hàm lượng.',
});
assert.deepEqual(validateMedication({ ...empty, name: 'x'.repeat(201) }), {
  name: 'Tối đa 200 ký tự.',
});
assert.deepEqual(validateMedication({ ...empty, name: 'A', strengthValue: 'năm' }), {
  strengthValue: 'Chỉ nhập số, ví dụ 5 hoặc 0,5.',
});
assert.deepEqual(validateMedication({ ...empty, name: 'A', strengthValue: '0' }), {
  strengthValue: 'Tối thiểu 0,01.',
});
assert.deepEqual(validateMedication({ ...empty, name: 'A', strengthUnit: 'x'.repeat(31) }), {
  strengthUnit: 'Tối đa 30 ký tự.',
});

// A new medication sends only what is filled in, trimmed, with the strength as a number.
assert.deepEqual(
  medicationBody({ ...empty, name: ' Amlodipine ', strengthValue: '0,5', strengthUnit: 'mg' }),
  { name: 'Amlodipine', strengthValue: 0.5, strengthUnit: 'mg' },
);

// Editing: saved values come back as text, and only changes are sent.
const values = medicationValues(saved);
assert.deepEqual(validateMedication({ ...values, strengthUnit: '' }, saved), {
  strengthUnit: 'Nhập đơn vị khi có hàm lượng.',
});
assert.equal(values.strengthValue, '5');
assert.equal(values.instructions, '');
assert.deepEqual(medicationBody(values, saved), {});
assert.deepEqual(medicationBody({ ...values, notes: '', purpose: 'Tim mạch' }, saved), {
  purpose: 'Tim mạch',
  notes: '',
});
// A saved strength can be replaced but not emptied: PATCH has no way to send "none".
assert.deepEqual(validateMedication({ ...values, strengthValue: '' }, saved), {
  strengthValue: 'Chưa xóa được hàm lượng. Nhập giá trị mới.',
});

assert.deepEqual(
  medicationServerErrors([
    { field: 'name', message: 'Bắt buộc' },
    { field: 'elderProfileId', message: 'x' },
  ]),
  { name: 'Bắt buộc' },
);

assert.equal(medicationTitle(saved), 'Amlodipine 5 mg');
assert.equal(
  medicationTitle({ name: 'Vitamin C', strengthValue: 0.5, strengthUnit: null }),
  'Vitamin C 0,5',
);
assert.equal(
  medicationTitle({ name: 'Siro ho', strengthValue: null, strengthUnit: 'ml' }),
  'Siro ho',
);

const daily = {
  recurrenceType: 'DAILY',
  daysOfWeek: null,
  scheduledTime: '20:00:00',
  status: 'ACTIVE',
};
const weekly = {
  recurrenceType: 'WEEKLY',
  daysOfWeek: ['FRIDAY', 'MONDAY', 'WEDNESDAY'],
  scheduledTime: '08:00',
  status: 'ACTIVE',
};
assert.equal(recurrenceText(daily), 'Hằng ngày');
assert.equal(recurrenceText(weekly), 'T2, T4, T6');
assert.equal(scheduleLine(daily), 'Hằng ngày 20:00');
assert.equal(
  medicationLine(saved, [daily, weekly]),
  'Viên nén • Huyết áp • Hằng ngày 20:00; T2, T4, T6 08:00',
);
assert.equal(medicationLine({ form: null, purpose: null }, []), '');
assert.equal(
  dateRange({ startDate: '2026-10-01', endDate: null }),
  'Từ 01/10/2026 • Không có ngày kết thúc',
);
assert.equal(
  dateRange({ startDate: '2026-10-01', endDate: '2026-11-30' }),
  'Từ 01/10/2026 đến 30/11/2026',
);

// --- Schedule form

const now = new Date(2026, 9, 26);
const fresh = scheduleValues(undefined, now);
assert.deepEqual(fresh, {
  doseAmount: '1',
  doseUnit: 'viên',
  scheduledTime: '08:00',
  recurrenceType: 'DAILY',
  daysOfWeek: [],
  startDate: '26/10/2026',
  endDate: '',
});
assert.deepEqual(validateSchedule(fresh), {});
assert.deepEqual(scheduleBody(fresh), {
  doseAmount: 1,
  doseUnit: 'viên',
  scheduledTime: '08:00',
  recurrenceType: 'DAILY',
  startDate: '2026-10-26',
  zoneId: 'Asia/Ho_Chi_Minh',
});
assert.equal(scheduleSentence(fresh), 'Uống 1 viên lúc 08:00 mỗi ngày, từ 26/10/2026.');

// Weekly needs a day; days go out in week order whatever order they were tapped in.
const week = { ...fresh, recurrenceType: 'WEEKLY' };
assert.deepEqual(validateSchedule(week), { daysOfWeek: 'Chọn ít nhất một ngày.' });
assert.equal(scheduleSentence(week), undefined);
const picked = { ...week, daysOfWeek: ['FRIDAY', 'MONDAY', 'WEDNESDAY'], endDate: '30/11/2026' };
assert.deepEqual(scheduleBody(picked).daysOfWeek, ['MONDAY', 'WEDNESDAY', 'FRIDAY']);
assert.equal(scheduleBody(picked).endDate, '2026-11-30');
assert.equal(
  scheduleSentence(picked),
  'Uống 1 viên lúc 08:00 vào thứ 2, thứ 4 và thứ 6, từ 26/10/2026 đến 30/11/2026.',
);
assert.equal(
  scheduleSentence({ ...fresh, doseAmount: '0.5' }),
  'Uống 0,5 viên lúc 08:00 mỗi ngày, từ 26/10/2026.',
);

assert.deepEqual(
  validateSchedule({
    ...fresh,
    doseAmount: '',
    doseUnit: ' ',
    scheduledTime: '25:00',
    startDate: '1/1/2026',
  }),
  {
    doseAmount: 'Nhập liều mỗi lần.',
    doseUnit: 'Nhập đơn vị.',
    scheduledTime: 'Giờ chưa đúng. Ví dụ: 08:00.',
    startDate: 'Ngày chưa đúng. Ví dụ: 26/10/2026.',
  },
);
assert.deepEqual(validateSchedule({ ...fresh, endDate: '25/10/2026' }), {
  endDate: 'Ngày kết thúc phải từ ngày bắt đầu trở đi.',
});
assert.deepEqual(validateSchedule({ ...fresh, endDate: '26/10/2026' }), {});

// Editing sends only what changed; an emptied end date is cleared with clearEndDate.
const savedSchedule = {
  scheduleId: 's1',
  doseAmount: 1,
  doseUnit: 'viên',
  scheduledTime: '08:00:00',
  recurrenceType: 'WEEKLY',
  daysOfWeek: ['WEDNESDAY', 'MONDAY'],
  startDate: '2026-10-01',
  endDate: '2026-12-31',
  zoneId: 'Asia/Ho_Chi_Minh',
  status: 'ACTIVE',
};
const editing = scheduleValues(savedSchedule);
assert.equal(editing.scheduledTime, '08:00');
assert.equal(editing.endDate, '31/12/2026');
assert.deepEqual(scheduleChanges(editing, savedSchedule), {});
assert.deepEqual(scheduleChanges({ ...editing, endDate: '' }, savedSchedule), {
  clearEndDate: true,
});
assert.deepEqual(
  scheduleChanges({ ...editing, scheduledTime: '09:30', doseAmount: '2' }, savedSchedule),
  {
    doseAmount: 2,
    scheduledTime: '09:30',
  },
);
assert.deepEqual(scheduleChanges({ ...editing, recurrenceType: 'DAILY' }, savedSchedule), {
  recurrenceType: 'DAILY',
  daysOfWeek: [],
});

assert.deepEqual(validateSchedule({ ...fresh, doseAmount: '0', doseUnit: 'x'.repeat(31) }), {
  doseAmount: 'Tối thiểu 0,01.',
  doseUnit: 'Tối đa 30 ký tự.',
});
assert.deepEqual(
  scheduleServerErrors([
    { field: 'daysOfWeek', message: 'Chọn ngày' },
    { field: 'medicationId', message: 'x' },
  ]),
  { daysOfWeek: 'Chọn ngày' },
);

console.log('medication-form: all checks passed');
