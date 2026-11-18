import assert from 'node:assert/strict';

import {
  byTime,
  dayBounds,
  intakeDetail,
  MAX_PAGES,
  PAGE_SIZE,
  readDoses,
  missedNotice,
  noteBody,
  resolverName,
} from '../src/utils/intakes.ts';

// Local times, so the checks pass in any time zone.
const at = (day, hours, minutes = 0) => new Date(2026, 9, day, hours, minutes).toISOString();
const dose = (id, scheduledAt, extra = {}) => ({
  intakeId: id,
  scheduleId: 'schedule-1',
  medicationId: 'medication-1',
  medicationName: 'Amlodipine',
  elderProfileId: 'elder-1',
  scheduledAt,
  zoneId: 'Asia/Ho_Chi_Minh',
  doseAmount: 1,
  doseUnit: 'viên',
  status: 'PENDING',
  takenAt: null,
  resolvedAt: null,
  resolvedByUserId: null,
  resolutionSource: null,
  notes: null,
  createdAt: scheduledAt,
  updatedAt: scheduledAt,
  ...extra,
});

const { start, end } = dayBounds(new Date(2026, 9, 25, 15, 30));
assert.equal(start, new Date(2026, 9, 25).getTime());
assert.equal(end, new Date(2026, 9, 26).getTime());

// Every page is read until the last; CANCELLED is left out and the result is earliest first.
{
  const pages = [
    [dose('t2', at(25, 12, 30)), dose('x', at(25, 9), { status: 'CANCELLED' })],
    [dose('t1', at(25, 7)), dose('t3', at(25, 20))],
  ];
  const asked = [];
  const found = await readDoses(async (page) => {
    asked.push(page);
    return { content: pages[page], last: page === pages.length - 1 };
  });
  assert.deepEqual(found.map((item) => item.intakeId), ['t1', 't2', 't3']);
  assert.deepEqual(asked, [0, 1]);
}

// An empty list or an empty page ends the read.
assert.deepEqual(await readDoses(async () => ({ content: [], last: true })), []);
assert.deepEqual(await readDoses(async () => ({ content: [], last: false })), []);

// A dose seen on two pages is kept once, in the later version.
assert.deepEqual(
  (await readDoses(async (page) => page === 0
    ? { content: [dose('same', at(25, 8))], last: false }
    : { content: [dose('same', at(25, 8), { status: 'TAKEN' })], last: true })).map((item) => item.status),
  ['TAKEN'],
);

// A complete last page within the limit succeeds; an unfinished last allowed page rejects
// without requesting another, never returning a short day.
assert.equal(MAX_PAGES, 5);
assert.equal(PAGE_SIZE, 100);
{
  const asked = [];
  const found = await readDoses(async (page) => {
    asked.push(page);
    return { content: [dose(String(page), at(25, 23 - page))], last: page === 4 };
  });
  assert.deepEqual(asked, [0, 1, 2, 3, 4]);
  assert.deepEqual(found.map((item) => item.intakeId), ['4', '3', '2', '1', '0']);

  const limited = [];
  await assert.rejects(readDoses(async (page) => {
    limited.push(page);
    return { content: [dose(String(page), at(25, 8))], last: false };
  }), /Không đọc đủ/);
  assert.deepEqual(limited, [0, 1, 2, 3, 4]);

  const wider = [];
  await readDoses(async (page) => {
    wider.push(page);
    return { content: [dose(String(page), at(25, 8))], last: page === 9 };
  }, 10);
  assert.equal(wider.length, 10, 'A caller may allow more pages, as the 30-day report does');
}

// A failed later page rejects the entire read, rather than returning a partial day.
{
  const failure = new Error('Page unavailable');
  await assert.rejects(readDoses(async (page) => {
    if (page === 1) throw failure;
    return { content: [dose('today', at(25, 20))], last: false };
  }), (error) => error === failure);
}

// Midnight bounds cross month/year and daylight-saving transitions using the local calendar.
assert.deepEqual(dayBounds(new Date(2026, 11, 31, 23, 59)), {
  start: new Date(2026, 11, 31).getTime(),
  end: new Date(2027, 0, 1).getTime(),
});
assert.deepEqual(dayBounds(new Date(2026, 10, 1, 12)), {
  start: new Date(2026, 10, 1).getTime(),
  end: new Date(2026, 10, 2).getTime(),
});

assert.deepEqual(
  [dose('b', at(25, 12)), dose('a', at(25, 7))].sort(byTime).map((item) => item.intakeId),
  ['a', 'b'],
);

// Who recorded the dose.
const names = { u1: 'Nguyễn Văn Nam' };
const by = (resolvedByUserId, resolutionSource) =>
  dose('d', at(25, 7), { resolvedByUserId, resolutionSource });
assert.equal(resolverName(by('u1', 'FAMILY_MEMBER'), names), 'Nguyễn Văn Nam');
assert.equal(resolverName(by('gone', 'FAMILY_MEMBER'), names), 'Thành viên khác');
assert.equal(resolverName(by(null, 'DEVICE'), names), 'Vòng tay');
assert.equal(resolverName(by(null, 'SYSTEM'), names), 'Hệ thống');
assert.equal(resolverName(by(null, null), names), undefined);
assert.equal(resolverName(by('u1', 'DEVICE'), names), 'Vòng tay');
assert.equal(resolverName(by('u1', 'SYSTEM'), names), 'Hệ thống');

// The line under a dose.
const taken = dose('d', at(25, 7), {
  status: 'TAKEN',
  takenAt: at(25, 7, 12),
  resolvedByUserId: 'u1',
  resolutionSource: 'FAMILY_MEMBER',
});
assert.equal(intakeDetail(taken, names, 'Uống sau ăn'), 'Uống lúc 07:12 • Nguyễn Văn Nam');
assert.equal(
  intakeDetail({ ...taken, status: 'SKIPPED', takenAt: null, notes: 'Bà mệt' }, names),
  'Nguyễn Văn Nam • Bà mệt',
);
assert.equal(intakeDetail(dose('d', at(25, 20)), names, 'Uống sau bữa tối'), 'Uống sau bữa tối');
assert.equal(intakeDetail(dose('d', at(25, 20), { status: 'MISSED' }), names), undefined);
assert.equal(intakeDetail({ ...taken, notes: 'Sau ăn' }, names), 'Uống lúc 07:12 • Nguyễn Văn Nam • Sau ăn');
assert.equal(intakeDetail({ ...taken, status: 'SKIPPED', notes: 'Bà mệt' }, {}), 'Thành viên khác • Bà mệt');
assert.equal(intakeDetail({ ...taken, status: 'CANCELLED' }, names, 'Uống sau ăn'), undefined);
assert.equal(intakeDetail(dose('d', at(25, 20), { status: 'MISSED' }), names, 'Uống sau ăn'), 'Uống sau ăn');

// The warning card.
assert.equal(missedNotice([taken, dose('d', at(25, 20))]), undefined);
assert.deepEqual(
  missedNotice([
    dose('m1', at(25, 12, 30), { status: 'MISSED', medicationName: 'Vitamin tổng hợp' }),
    taken,
  ]),
  { title: '1 liều bị lỡ hôm nay', message: 'Vitamin tổng hợp lúc 12:30 chưa được xác nhận.' },
);
assert.equal(
  missedNotice([
    dose('m1', at(25, 7), { status: 'MISSED', medicationName: 'A' }),
    dose('m2', at(25, 12), { status: 'MISSED', medicationName: 'B' }),
    dose('m3', at(25, 20), { status: 'MISSED', medicationName: 'C' }),
  ]).message,
  'A lúc 07:00, B lúc 12:00 và C lúc 20:00 chưa được xác nhận.',
);
assert.deepEqual(missedNotice([
  dose('m1', at(25, 7), { status: 'MISSED', medicationName: 'A' }),
  dose('skip', at(25, 10), { status: 'SKIPPED', medicationName: 'B' }),
  dose('m2', at(25, 12), { status: 'MISSED', medicationName: 'C' }),
]), { title: '2 liều bị lỡ hôm nay', message: 'A lúc 07:00 và C lúc 12:00 chưa được xác nhận.' });

assert.deepEqual(noteBody('  '), {});
assert.deepEqual(noteBody(' Bà mệt '), { notes: 'Bà mệt' });
assert.deepEqual(noteBody(''), {});
assert.deepEqual(noteBody('a'.repeat(1000)), { notes: 'a'.repeat(1000) });

console.log('intakes: all checks passed');
