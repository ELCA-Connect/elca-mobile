import assert from 'node:assert/strict';
import { adherenceMessage, appointmentReportRange, buildMedicationReport, chartIndex, daySummary, dayLine, doseDetail, exceptionsByMedication, INTAKE_STATUS_LABEL, REPORT_MAX_PAGES, reportBounds, reportWeeks } from '../src/utils/reports.ts';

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

assert.ok(REPORT_MAX_PAGES > 5, 'Reports must not reuse the five-page Home limit');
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

// Per-day counts, the 7-day marks, the wording and the chart's touch mapping.
const dayItems = [
  intake('d-taken', 'TAKEN', { scheduledAt: new Date(2026, 10, 2, 8).toISOString(), takenAt: new Date(2026, 10, 2, 8, 12).toISOString() }),
  intake('d-missed', 'MISSED', { scheduledAt: new Date(2026, 10, 2, 20).toISOString() }),
  intake('d-pending', 'PENDING', { scheduledAt: new Date(2026, 10, 3, 9).toISOString() }),
];
const daily = buildMedicationReport(dayItems, start, end);
const nov2 = daily.days.find((day) => day.start === new Date(2026, 10, 2).getTime());
const nov3 = daily.days.find((day) => day.start === new Date(2026, 10, 3).getTime());
assert.deepEqual([nov2.taken, nov2.missed, nov2.total, nov2.percentage, nov2.warning], [1, 1, 2, 50, true]);
assert.deepEqual([nov3.pending, nov3.total, nov3.percentage, nov3.warning], [1, 0, undefined, false]);
assert.equal(daySummary(nov2), 'missed');
assert.equal(daySummary(nov3), 'pending');
assert.equal(daySummary(daily.days[0]), 'none');
assert.equal(daySummary({ intakes: [1, 2, 3], missed: 0, skipped: 1, pending: 1 }), 'skipped');
assert.equal(daySummary({ intakes: [1], missed: 0, skipped: 0, pending: 0 }), 'all');
assert.equal(adherenceMessage({ percentage: undefined, warning: false }), 'Chưa có liều nào để tính trong kỳ này.');
assert.equal(adherenceMessage({ percentage: 85, warning: false }), 'Uống thuốc đều đặn trong kỳ.');
assert.equal(adherenceMessage({ percentage: 80, warning: true }), 'Dưới 80%: cần nhắc uống thuốc đúng giờ hơn.');
assert.equal(dayLine(nov2), '50% • 1/2 liều đã uống');
assert.equal(dayLine(nov3), '1 liều đang chờ, chưa tính');
assert.equal(dayLine(daily.days[0]), 'Không có liều theo lịch');
assert.equal(doseDetail(dayItems[0]), 'Uống lúc 08:12');
assert.equal(doseDetail(intake('t', 'TAKEN', { takenAt: null })), 'Đã uống');
assert.equal(doseDetail(intake('s', 'SKIPPED', { resolvedAt: new Date(2026, 10, 2, 8, 40).toISOString(), notes: 'Mẹ mệt' })), 'Bỏ qua lúc 08:40 • Mẹ mệt');
assert.equal(doseDetail(intake('s2', 'SKIPPED', { resolvedAt: null, notes: null })), 'Đã bỏ qua');
assert.equal(doseDetail(dayItems[1]), 'Không ghi nhận đã uống');
assert.equal(doseDetail(dayItems[2]), 'Chưa ghi nhận');
assert.equal(chartIndex(0, 300, 30), 0);
assert.equal(chartIndex(15, 300, 30), 1);
assert.equal(chartIndex(299.9, 300, 30), 29);
assert.equal(chartIndex(-5, 300, 30), 0);
assert.equal(chartIndex(350, 300, 30), 29);
assert.equal(chartIndex(10, 0, 30), 29, 'Before layout, the chart points at today');
assert.equal(INTAKE_STATUS_LABEL.PENDING, 'Đang chờ');
console.log('Reports: day counts, day marks, wording and chart touch PASS');
