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
const DOSE_CONCURRENCY = 4;

/** Reads the complete ACTIVE medication list before collecting any summary-worthy dose data. */
export async function loadTodayDoses(
  fetchMedications: (page: number) => Promise<Page<Medication>>,
  readDoses: (medication: Medication) => Promise<MedicationIntake[]>,
) {
  const medications: Medication[] = [];
  const ids = new Set<string>();
  let complete = false;
  for (let number = 0; number < MAX_MEDICATION_PAGES; number += 1) {
    const page = await fetchMedications(number);
    for (const medication of page.content) {
      if (!ids.has(medication.medicationId)) medications.push(medication);
      ids.add(medication.medicationId);
    }
    if (page.last) { complete = true; break; }
    if (!page.content.length) break;
  }
  if (!complete) throw new Error('Không tải đủ danh sách thuốc. Vui lòng thử lại.');
  const intakes: MedicationIntake[] = [];
  // ponytail: BE-01 still needs per-medication reads; replace with a per-elder/day endpoint.
  for (let index = 0; index < medications.length; index += DOSE_CONCURRENCY) {
    const batch = await Promise.all(medications.slice(index, index + DOSE_CONCURRENCY).map(readDoses));
    intakes.push(...batch.flat());
  }
  return { medications, intakes };
}
