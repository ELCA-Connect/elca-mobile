// Pure on purpose: scripts/check-reports.mjs reads this directly in Node.
import type { AppointmentStatus, Medication, MedicationIntake, MedicationStatus } from '@/services/api';
import type { Page } from '@/utils/pager';

export function appointmentReportRange(status: AppointmentStatus, range: { from: string; to: string }, now = Date.now()) {
  return { from: status === 'SCHEDULED' ? new Date(Math.max(Date.parse(range.from), now)).toISOString() : range.from, to: range.to };
}

/** A bounded read never publishes a partial report. This is not the Home five-page limit. */
export const REPORT_MAX_PAGES = 100;

export async function readReportIntakes(
  medicationsPage: (status: MedicationStatus, page: number) => Promise<Page<Medication>>,
  intakesPage: (medicationId: string, page: number) => Promise<Page<MedicationIntake>>,
  start: number,
  end: number,
) {
  const ids = new Set<string>();
  for (const status of ['ACTIVE', 'INACTIVE', 'ARCHIVED'] as const) {
    let complete = false;
    for (let number = 0; number < REPORT_MAX_PAGES; number++) {
      const page = await medicationsPage(status, number);
      page.content.forEach((item) => ids.add(item.medicationId));
      if (page.last) { complete = true; break; }
      if (!page.content.length) break;
    }
    if (!complete) throw new Error('Không đọc đủ danh sách thuốc để lập báo cáo.');
  }
  const read = async (id: string) => {
    const found: MedicationIntake[] = [];
    for (let number = 0; number < REPORT_MAX_PAGES; number++) {
      const page = await intakesPage(id, number);
      found.push(...page.content.filter((item) => {
        const at = Date.parse(item.scheduledAt);
        return at >= start && at < end;
      }));
      const oldest = page.content.at(-1);
      if (page.last || (oldest && Date.parse(oldest.scheduledAt) < start)) return found;
      if (!oldest) break;
    }
    throw new Error('Không đọc đủ lịch sử liều để lập báo cáo.');
  };
  const result: MedicationIntake[] = [];
  const medications = [...ids];
  // ponytail: BE-01 has no per-elder/date endpoint; keep four medication reads in flight at most.
  for (let index = 0; index < medications.length; index += 4) {
    result.push(...(await Promise.all(medications.slice(index, index + 4).map(read))).flat());
  }
  return result;
}

/** Calendar days in the device zone, including today; the end is exclusive. */
export function reportBounds(days: 7 | 30, now = new Date()) {
  return {
    start: new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1).getTime(),
    end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime(),
  };
}

function counts(intakes: MedicationIntake[]) {
  const taken = intakes.filter((item) => item.status === 'TAKEN').length;
  const missed = intakes.filter((item) => item.status === 'MISSED').length;
  const skipped = intakes.filter((item) => item.status === 'SKIPPED').length;
  const pending = intakes.filter((item) => item.status === 'PENDING').length;
  const total = taken + missed + skipped;
  return { taken, missed, skipped, pending, total, warning: total > 0 && taken * 100 < total * 80,
    percentage: total ? Math.round(taken / total * 100) : undefined };
}

export function buildMedicationReport(intakes: MedicationIntake[], start: number, end: number) {
  const unique = new Map<string, MedicationIntake>();
  for (const item of intakes) {
    const previous = unique.get(item.intakeId);
    if (!previous || Date.parse(item.updatedAt) > Date.parse(previous.updatedAt)) unique.set(item.intakeId, item);
  }
  const ordered = [...unique.values()].filter((item) => {
    const at = Date.parse(item.scheduledAt);
    return at >= start && at < end && item.status !== 'CANCELLED';
  }).sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt) || a.intakeId.localeCompare(b.intakeId));
  const days: { start: number; intakes: MedicationIntake[] }[] = [];
  for (let cursor = start; cursor < end;) {
    const date = new Date(cursor);
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    days.push({ start: cursor, intakes: ordered.filter((item) => {
      const at = Date.parse(item.scheduledAt);
      return at >= cursor && at < next;
    }) });
    cursor = next;
  }
  const grouped = new Map<string, MedicationIntake[]>();
  for (const item of ordered) {
    const group = grouped.get(item.medicationId) ?? [];
    group.push(item);
    grouped.set(item.medicationId, group);
  }
  return {
    ...counts(ordered), days,
    medications: [...grouped].map(([medicationId, doses]) => ({
      medicationId, name: doses.at(-1)!.medicationName, ...counts(doses),
    })),
    exceptions: ordered.filter((item) => item.status === 'MISSED' || item.status === 'SKIPPED'),
  };
}

/** At most seven columns per group; groups stack in the screen's vertical ScrollView. */
export function reportWeeks<T>(days: T[]) {
  const groups: T[][] = [];
  for (let index = 0; index < days.length; index += 7) groups.push(days.slice(index, index + 7));
  return groups;
}

const PARTS_OF_DAY = [['buổi sáng', 4, 11], ['buổi trưa', 11, 14], ['buổi chiều', 14, 18]] as const;
const partOfDay = (iso: string) => {
  const hour = new Date(iso).getHours();
  return PARTS_OF_DAY.find(([, from, to]) => hour >= from && hour < to)?.[0] ?? 'buổi tối';
};

/** Missed and skipped doses folded into one row per medication (most missed first) and one sentence,
 *  so a long period reads as a pattern rather than a ledger of every dose. */
export function exceptionsByMedication(exceptions: MedicationIntake[]) {
  const grouped = new Map<string, { medicationId: string; name: string; missed: number; skipped: number; lastAt: string; lastNote?: string }>();
  const ordered = [...exceptions].sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt));
  for (const item of ordered) {
    const row = grouped.get(item.medicationId) ?? { medicationId: item.medicationId, name: item.medicationName, missed: 0, skipped: 0, lastAt: item.scheduledAt };
    if (item.status === 'MISSED') row.missed++; else row.skipped++;
    row.lastAt = item.scheduledAt;
    if (item.notes) row.lastNote = item.notes;
    grouped.set(item.medicationId, row);
  }
  const medications = [...grouped.values()].sort((a, b) => b.missed - a.missed || b.skipped - a.skipped || a.name.localeCompare(b.name));
  const missed = exceptions.filter((item) => item.status === 'MISSED').length;
  const skipped = exceptions.length - missed;
  if (!exceptions.length) return { medications, sentence: undefined };
  const counts = new Map<string, number>();
  for (const item of exceptions) counts.set(partOfDay(item.scheduledAt), (counts.get(partOfDay(item.scheduledAt)) ?? 0) + 1);
  const [part, most] = [...counts].sort((a, b) => b[1] - a[1])[0];
  const total = [missed ? `${missed} liều bị lỡ` : '', skipped ? `${skipped} liều bỏ qua` : ''].filter(Boolean).join(' và ');
  const pattern = exceptions.length >= 3 && most * 2 > exceptions.length ? `, phần lớn vào ${part}` : '';
  return { medications, sentence: `${total} trong kỳ${pattern}.` };
}
