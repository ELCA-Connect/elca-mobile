// Pure on purpose: scripts/check-home.mjs runs this file directly in Node.
import type { Medication, MedicationIntake } from '@/services/api';
import type { Page } from '@/utils/pager';

export function summarizeToday(intakes: MedicationIntake[]) {
  const summary = { total: 0, taken: 0, missed: 0, skipped: 0, pending: 0 };
  let next: MedicationIntake | undefined;
  for (const intake of intakes) {
    if (intake.status === 'CANCELLED') continue;
    summary.total += 1;
    if (intake.status === 'TAKEN') summary.taken += 1;
    if (intake.status === 'MISSED') summary.missed += 1;
    if (intake.status === 'SKIPPED') summary.skipped += 1;
    if (intake.status === 'PENDING') {
      summary.pending += 1;
      const time = Date.parse(intake.scheduledAt);
      const nextTime = next ? Date.parse(next.scheduledAt) : Infinity;
      if (!next || time < nextTime || (time === nextTime && intake.intakeId < next.intakeId)) next = intake;
    }
  }
  return { ...summary, ...(next ? { next } : {}) };
}

export const MAX_MEDICATION_PAGES = 5;

/** The complete ACTIVE medication list. */
async function readMedications(fetchMedications: (page: number) => Promise<Page<Medication>>) {
  const medications: Medication[] = [];
  const ids = new Set<string>();
  for (let number = 0; number < MAX_MEDICATION_PAGES; number += 1) {
    const page = await fetchMedications(number);
    for (const medication of page.content) {
      if (!ids.has(medication.medicationId)) medications.push(medication);
      ids.add(medication.medicationId);
    }
    if (page.last) return medications;
    if (!page.content.length) break;
  }
  throw new Error('Không tải đủ danh sách thuốc. Vui lòng thử lại.');
}

/**
 * Today's doses of the ACTIVE medications. Either read failing fails both: no partial summary.
 * The per-elder dose list also keeps PENDING doses of archived or paused medications (measured
 * 2026-11-16), which must not be offered as the next dose.
 */
export async function loadTodayDoses(
  fetchMedications: (page: number) => Promise<Page<Medication>>,
  readDoses: () => Promise<MedicationIntake[]>,
) {
  const [medications, all] = await Promise.all([readMedications(fetchMedications), readDoses()]);
  const active = new Set(medications.map((medication) => medication.medicationId));
  return { medications, intakes: all.filter((intake) => active.has(intake.medicationId)) };
}
