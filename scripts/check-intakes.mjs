import assert from 'node:assert/strict';

import {
  byTime,
  dayBounds,
  dosesBetween,
  intakeDetail,
  MAX_PAGES,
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

// Newest-first pages: future doses, then today, then the past. Reading stops at the first page
// that reaches back past midnight.
{
  const pages = [
    [dose('f2', at(27, 8)), dose('f1', at(26, 8)), dose('t3', at(25, 20))],
    [
      dose('t2', at(25, 12, 30)),
      dose('x', at(25, 9), { status: 'CANCELLED' }),
      dose('t1', at(25, 7)),
    ],
    [dose('p1', at(24, 20))],
    [dose('never', at(23, 20))],
  ];
  const asked = [];
  const found = await dosesBetween(
    async (page) => {
      asked.push(page);
      return { content: pages[page], last: page === pages.length - 1 };
    },
    start,
    end,
  );
  assert.deepEqual(
    found.map((item) => item.intakeId),
    ['t1', 't2', 't3'],
  );
  assert.deepEqual(asked, [0, 1, 2]);
}

// An empty list or a last page ends the read.
assert.deepEqual(await dosesBetween(async () => ({ content: [], last: true }), start, end), []);
{
  let calls = 0;
  const found = await dosesBetween(
    async () => {
      calls += 1;
      return { content: [dose('t', at(25, 8))], last: true };
    },
    start,
    end,
  );
  assert.equal(found.length, 1);
  assert.equal(calls, 1);
}

// A plan so far ahead that today is never reached is an error, never a silently short day.
await assert.rejects(
  dosesBetween(async () => ({ content: [dose('f', at(30, 8))], last: false }), start, end),
);
assert.equal(MAX_PAGES, 5);

// Include midnight today, exclude midnight tomorrow, even when both are on the same page.
assert.deepEqual(
  (await dosesBetween(async () => ({
    content: [dose('tomorrow', at(26, 0)), dose('late', at(25, 23, 59)), dose('midnight', at(25, 0))],
    last: true,
  }), start, end)).map((item) => item.intakeId),
  ['midnight', 'late'],
);

// A complete fifth page succeeds; an unfinished fifth page rejects without requesting a sixth.
{
  const asked = [];
  const found = await dosesBetween(async (page) => {
    asked.push(page);
    return { content: [dose(String(page), at(25, 23 - page))], last: page === 4 };
  }, start, end);
  assert.deepEqual(asked, [0, 1, 2, 3, 4]);
  assert.deepEqual(found.map((item) => item.intakeId), ['4', '3', '2', '1', '0']);

  const limited = [];
  await assert.rejects(dosesBetween(async (page) => {
    limited.push(page);
    return { content: [dose(String(page), at(25, 23 - page))], last: false };
  }, start, end));
  assert.deepEqual(limited, [0, 1, 2, 3, 4]);
}

// A failed later page rejects the entire read, rather than returning a partial day.
{
  const failure = new Error('Page unavailable');
  await assert.rejects(dosesBetween(async (page) => {
    if (page === 1) throw failure;
    return { content: [dose('today', at(25, 20))], last: false };
  }, start, end), (error) => error === failure);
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
