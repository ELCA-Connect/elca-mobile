import assert from 'node:assert/strict';
import { appointmentReportRange, buildMedicationReport, exceptionsByMedication, readReportIntakes, reportBounds, reportWeeks } from '../src/utils/reports.ts';

const now = new Date(2026, 10, 3, 15);
const { start, end } = reportBounds(7, now);
assert.equal(start, new Date(2026, 9, 28).getTime());
assert.equal(end, new Date(2026, 10, 4).getTime());
const intake = (id, status, extra = {}) => ({
  intakeId: id, medicationId: 'archived-medication', medicationName: 'Thuốc đã lưu trữ',
  scheduledAt: new Date(2026, 10, 2, 8).toISOString(), status, updatedAt: '2026-11-02T02:00:00Z',
  ...extra,
});
const items = [
  ...Array.from({ length: 17 }, (_, i) => intake(`taken-${i}`, 'TAKEN')),
  intake('missed-1', 'MISSED'), intake('missed-2', 'MISSED'), intake('skipped', 'SKIPPED'),
  intake('pending', 'PENDING'), intake('cancelled', 'CANCELLED'),
];
const report = buildMedicationReport([...items, items[0]], start, end);
assert.equal(report.percentage, 85);
assert.equal(report.total, 20);
assert.equal(report.taken, 17);
assert.equal(report.missed, 2);
assert.equal(report.skipped, 1);
assert.equal(report.pending, 1);
assert.equal(report.medications.length, 1);
assert.equal(report.medications[0].percentage, 85);
assert.equal(report.exceptions.length, 3);
assert.equal(report.days.length, 7);
assert.equal(report.days.flatMap((day) => day.intakes).length, 21);
assert.equal(buildMedicationReport([], start, end).percentage, undefined);
assert.equal(buildMedicationReport([intake('p', 'PENDING')], start, end).percentage, undefined);
assert.equal(buildMedicationReport([intake('c', 'CANCELLED')], start, end).days.flatMap((day) => day.intakes).length, 0);
assert.equal(buildMedicationReport([
  intake('start', 'TAKEN', { scheduledAt: new Date(start).toISOString() }),
  intake('end', 'TAKEN', { scheduledAt: new Date(end).toISOString() }),
], start, end).taken, 1);
// Page overlap must use the latest version of an intake, independent of page arrival order.
const older = intake('same', 'PENDING');
const newer = intake('same', 'TAKEN', { updatedAt: '2026-11-03T02:00:00Z' });
assert.equal(buildMedicationReport([newer, older], start, end).taken, 1);
assert.equal(buildMedicationReport([older, newer], start, end).pending, 0);
const thirty = reportBounds(30, now);
const weeks = reportWeeks(buildMedicationReport([], thirty.start, thirty.end).days);
assert.deepEqual(weeks.map((week) => week.length), [7, 7, 7, 7, 2]);
assert.equal(weeks.flat().length, 30);
assert.equal(items.length, 22);
console.log('Reports: counts, range boundaries, deduplication and vertical day groups PASS');

const requested = [];
const fetched = await readReportIntakes(async (status, page) => {
  requested.push(`${status}:${page}`);
  return { content: [{ medicationId: status }], last: true };
}, async (id, page) => ({ content: [intake(id + page, 'TAKEN')], last: true }), start, end);
assert.deepEqual(requested, ['ACTIVE:0', 'INACTIVE:0', 'ARCHIVED:0']);
assert.equal(fetched.length, 3);
await assert.rejects(readReportIntakes(async () => ({ content: [], last: false }), async () => [], start, end));
await assert.rejects(readReportIntakes(async () => ({ content: [{ medicationId: 'x' }], last: true }), async () => { throw new Error('Missing dose page'); }, start, end), /Missing dose page/);
let dosePages = 0;
await assert.rejects(readReportIntakes(async () => ({ content: [{ medicationId: 'x' }], last: true }), async () => {
  dosePages++; return { content: [intake('x', 'TAKEN')], last: false };
}, start, end), /đủ/);
assert.ok(dosePages > 5, 'Reports must not reuse the five-page Home limit');
console.log('Reports: all medication statuses, complete reads and visible truncation errors PASS');
const borderline = buildMedicationReport(Array.from({ length: 49 }, (_, index) => intake(`threshold-${index}`, index < 39 ? 'TAKEN' : 'MISSED')), start, end);
assert.equal(borderline.percentage, 80);
assert.equal(borderline.warning, true, 'A rounded 80% must still warn when the actual rate is below80');
const from = new Date(start).toISOString();
const to = new Date(end).toISOString();
assert.equal(appointmentReportRange('SCHEDULED', { from, to }, now.getTime()).from, now.toISOString());
assert.equal(appointmentReportRange('COMPLETED', { from, to }, now.getTime()).from, from);
assert.equal(appointmentReportRange('CANCELLED', { from, to }, now.getTime()).from, from);

// Missed and skipped doses grouped per medication, most missed first, with one summary sentence.
const at = (day, hour) => new Date(2026, 10, day, hour).toISOString();
const grouped = exceptionsByMedication([
  intake('a1', 'MISSED', { medicationId: 'a', medicationName: 'Amlodipine', scheduledAt: at(1, 8) }),
  intake('a2', 'MISSED', { medicationId: 'a', medicationName: 'Amlodipine', scheduledAt: at(2, 9) }),
  intake('a3', 'SKIPPED', { medicationId: 'a', medicationName: 'Amlodipine', scheduledAt: at(3, 7), notes: 'Mẹ mệt' }),
  intake('b1', 'MISSED', { medicationId: 'b', medicationName: 'Metformin', scheduledAt: at(2, 20) }),
]);
assert.deepEqual(grouped.medications.map((m) => [m.medicationId, m.missed, m.skipped, m.lastNote]), [
  ['a', 2, 1, 'Mẹ mệt'], ['b', 1, 0, undefined],
]);
assert.equal(grouped.medications[0].lastAt, at(3, 7));
assert.equal(grouped.sentence, '3 liều bị lỡ và 1 liều bỏ qua trong kỳ, phần lớn vào buổi sáng.');
assert.equal(exceptionsByMedication([intake('x', 'MISSED', { scheduledAt: at(1, 20) })]).sentence, '1 liều bị lỡ trong kỳ.');
assert.equal(exceptionsByMedication([]).sentence, undefined);
console.log('Reports: missed and skipped doses grouped per medication PASS');
