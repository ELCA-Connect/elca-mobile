// Today's doses on the Schedule tab and the words around one dose. MedicationIntakeResponse in
// docs/design/api/openapi-2026-10-30.json.
// Pure on purpose (no React Native or `@/` imports at run time): scripts/check-intakes.mjs runs it
// in Node. The small time helper is repeated from format.ts because Node runs the file as it is
// and tsc refuses `.ts` import paths.

import type { MedicationIntake } from '@/services/api';
import type { Page } from '@/utils/pager';

const pad = (value: number) => String(value).padStart(2, '0');

function timeOf(dateTime: string) {
  const date = new Date(dateTime);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Midnight to midnight of the device's day, in epoch ms. */
export function dayBounds(now = new Date()) {
  const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()];
  return {
    start: new Date(year, month, day).getTime(),
    end: new Date(year, month, day + 1).getTime(),
  };
}

/** Earliest first. */
export const byTime = (a: MedicationIntake, b: MedicationIntake) =>
  Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt);

/** Doses per page, and how many pages one read may take. */
export const PAGE_SIZE = 100;
export const MAX_PAGES = 5;

/**
 * Every dose of one range, page after page until the last, earliest first, CANCELLED left out.
 * `fetchPage` reads one page of GET /elder-profiles/{id}/medication-intakes for that range.
 * A dose seen on two pages (the list moved between them) is kept once, in its later version.
 * ponytail: at most `maxPages` pages; past that the read fails rather than shows a short list.
 */
export async function readDoses(
  fetchPage: (page: number) => Promise<Page<MedicationIntake>>,
  maxPages = MAX_PAGES,
) {
  const found = new Map<string, MedicationIntake>();
  for (let page = 0; page < maxPages; page += 1) {
    const { content, last } = await fetchPage(page);
    for (const intake of content) found.set(intake.intakeId, intake);
    if (last || content.length === 0) {
      return [...found.values()].filter((intake) => intake.status !== 'CANCELLED').sort(byTime);
    }
  }
  // Better a visible error than a day that silently misses doses.
  throw new Error('Không đọc đủ danh sách liều.');
}

/** Who recorded the dose: a member's name, the wristband or the system. */
export function resolverName(intake: MedicationIntake, names: Record<string, string>) {
  if (intake.resolutionSource === 'DEVICE') return 'Vòng tay';
  if (intake.resolutionSource === 'SYSTEM') return 'Hệ thống';
  if (!intake.resolvedByUserId) return undefined;
  // A member who has since been revoked is still the one who recorded it.
  return names[intake.resolvedByUserId] ?? 'Thành viên khác';
}

/**
 * The line under a dose. Taken: "Uống lúc 07:12 • Nguyễn Văn Nam". Skipped: who, and the note.
 * Still open (PENDING, MISSED): `open`, e.g. the medication's instructions.
 */
export function intakeDetail(
  intake: MedicationIntake,
  names: Record<string, string>,
  open?: string,
) {
  const parts =
    intake.status === 'TAKEN'
      ? [
          intake.takenAt && `Uống lúc ${timeOf(intake.takenAt)}`,
          resolverName(intake, names),
          intake.notes,
        ]
      : intake.status === 'SKIPPED'
        ? [resolverName(intake, names), intake.notes]
        : intake.status === 'CANCELLED'
          ? []
          : [open];
  return parts.filter(Boolean).join(' • ') || undefined;
}

/** "a", "a và b", "a, b và c". */
function list(items: string[]) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} và ${items.at(-1)}`;
}

/** The warning card above today's doses, or undefined when nothing was missed. */
export function missedNotice(doses: MedicationIntake[]) {
  const missed = doses.filter((intake) => intake.status === 'MISSED');
  if (missed.length === 0) return undefined;
  const which = missed.map((intake) => `${intake.medicationName} lúc ${timeOf(intake.scheduledAt)}`);
  return {
    title: `${missed.length} liều bị lỡ hôm nay`,
    message: `${list(which)} chưa được xác nhận.`,
  };
}

/** The skip body: trim the note, or return {} when empty. The field limits input to 1000 chars. */
export function noteBody(text: string) {
  const notes = text.trim();
  return notes ? { notes } : {};
}
