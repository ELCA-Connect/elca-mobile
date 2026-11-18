import assert from 'node:assert/strict';

import { loadTodayDoses, MAX_MEDICATION_PAGES, summarizeToday } from '../src/utils/home.ts';

const at = (hour) => new Date(2026, 10, 3, hour).toISOString();
const dose = (intakeId, status = 'PENDING', scheduledAt = at(8)) => ({
  intakeId, status, scheduledAt, takenAt: null,
});
const counts = (items) => {
  const { next, ...summary } = summarizeToday(items);
  return summary;
};

assert.deepEqual(summarizeToday([]), { total: 0, taken: 0, missed: 0, skipped: 0, pending: 0 });
const pending = dose('pending', 'PENDING', at(6));
const mixed = [dose('cancelled', 'CANCELLED'), dose('taken', 'TAKEN'), dose('missed', 'MISSED'), dose('skipped', 'SKIPPED'), pending];
assert.deepEqual(counts(mixed), { total: 4, taken: 1, missed: 1, skipped: 1, pending: 1 });
assert.equal(summarizeToday(mixed).next, pending, 'An overdue PENDING stays next; the device clock does not mark it MISSED');
assert.equal(summarizeToday([dose('taken', 'TAKEN')]).taken, 1, 'TAKEN without takenAt still counts');
assert.equal(summarizeToday([dose('missed', 'MISSED'), dose('skipped', 'SKIPPED')]).next, undefined);
const tied = [dose('z'), dose('a'), dose('early', 'PENDING', at(7)), dose('later', 'PENDING', at(20))];
assert.equal(summarizeToday(tied).next.intakeId, 'early');
assert.equal(summarizeToday([dose('z'), dose('a')]).next.intakeId, 'a', 'Equal times sort by intakeId');
assert.equal(tied[0].intakeId, 'z', 'Summarizing must not mutate its input');
assert.deepEqual(counts([dose('x', 'CANCELLED')]), counts([]));

const page = (content, last = true) => ({ content, last });
const medication = (medicationId) => ({ medicationId, status: 'ACTIVE' });

// Page two must contribute medications; reading only the first page loses instructions.
{
  const pages = [];
  let doseReads = 0;
  const result = await loadTodayDoses(async (number) => {
    pages.push(number);
    return number === 0
      ? page(Array.from({ length: 6 }, (_, index) => medication(String(index))), false)
      : page([medication('last'), medication('0')]);
  }, async () => {
    doseReads += 1;
    return [
      { ...dose('a'), medicationId: '0' },
      { ...dose('b'), medicationId: 'last' },
      { ...dose('archived'), medicationId: 'archived' },
    ];
  });
  assert.deepEqual(pages, [0, 1]);
  assert.equal(result.medications.length, 7, 'A medication on two pages is listed once');
  assert.deepEqual(result.intakes.map((item) => item.intakeId), ['a', 'b'], 'Doses of a medication no longer ACTIVE are left out');
  assert.equal(doseReads, 1, 'The day is one dose read for the whole elder');
}
assert.deepEqual(await loadTodayDoses(async () => page([]), async () => []), { medications: [], intakes: [] });
await assert.rejects(loadTodayDoses(async () => page([medication('x')], false), async () => []), /Không tải đủ danh sách thuốc/);
let pages = 0;
await assert.rejects(loadTodayDoses(async () => {
  pages += 1;
  return page([medication(String(pages))], false);
}, async () => []), /Không tải đủ danh sách thuốc/);
assert.equal(pages, MAX_MEDICATION_PAGES);
await assert.rejects(loadTodayDoses(async () => { throw new Error('Medication page failed'); }, async () => []), /Medication page failed/);
await assert.rejects(loadTodayDoses(async () => page([medication('x')]), async () => { throw new Error('Dose page failed'); }), /Dose page failed/);

console.log('Home summary, complete paging and one dose read: PASS');
