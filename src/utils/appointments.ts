// Rules of the appointment screens: the words on a card, the reminder rows and the form.
// MedicalAppointmentCreationRequest, MedicalAppointmentUpdateRequest and
// AppointmentReminderReplaceRequest in docs/design/api/openapi-2026-10-30.json.
// Pure on purpose (no React Native or `@/` imports at run time): scripts/check-appointments.mjs
// runs it in Node. Node runs the file as it is and tsc refuses `.ts` import paths, so the small
// date, time and phone helpers it shares with medication-form.ts and elder-form.ts are repeated.

import type { PillTone } from '@/components/status-pill';
import type { Appointment, AppointmentBody, AppointmentReminder } from '@/services/api';

/**
 * Every appointment is saved with Vietnamese time as its zone.
 * ponytail: times are typed and shown on the device clock and sent as an instant, while zoneId is always
 * Asia/Ho_Chi_Minh, so a member abroad sees device time, not zoneId time; use Intl timeZone when needed.
 */
export const ZONE_ID = 'Asia/Ho_Chi_Minh';

const MINUTE = 60_000;
const DAY = 86_400_000;
const pad = (value: number) => String(value).padStart(2, '0');

/** HH:mm of a date-time, in the device's time zone. */
function timeOf(dateTime: string | number) {
  const date = new Date(dateTime);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Calendar days from `now` to `at`, on the device's calendar. Rounding absorbs a DST hour. */
function daysFrom(now: Date, at: Date) {
  const midnight = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((midnight(at) - midnight(now)) / DAY);
}

// --- Cards and the detail screen

/** Quick picks for "Loại khám". The API stores free text, so a pick is saved as its code. */
export const APPOINTMENT_TYPES = [
  { value: 'FIRST_VISIT', label: 'Khám mới' },
  { value: 'FOLLOW_UP', label: 'Tái khám' },
  { value: 'LAB_TEST', label: 'Xét nghiệm' },
  { value: 'OTHER', label: 'Khác' },
];

/** The label of a known code, or the saved text itself. */
export function typeLabel(type: string | null) {
  if (!type) return undefined;
  return APPOINTMENT_TYPES.find((option) => option.value === type)?.label ?? type;
}

/** "Hôm nay", "Ngày mai", "Hôm qua", "Sau 7 ngày" up to 30 days ahead, else "dd/MM/yyyy". */
export function dayText(dateTime: string, now = new Date()) {
  const at = new Date(dateTime);
  const days = daysFrom(now, at);
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Ngày mai';
  if (days === -1) return 'Hôm qua';
  if (days > 1 && days <= 30) return `Sau ${days} ngày`;
  return `${pad(at.getDate())}/${pad(at.getMonth() + 1)}/${at.getFullYear()}`;
}

type When = Pick<Appointment, 'appointmentAt' | 'estimatedDurationMinutes'>;

/** "09:00 - 10:00", or "09:00" without a duration. */
export function timeRange({ appointmentAt, estimatedDurationMinutes }: When) {
  const start = timeOf(appointmentAt);
  if (!estimatedDurationMinutes) return start;
  return `${start} - ${timeOf(Date.parse(appointmentAt) + estimatedDurationMinutes * MINUTE)}`;
}

/** "Ngày mai • 09:00 - 10:00". */
export const whenText = (appointment: When, now = new Date()) =>
  `${dayText(appointment.appointmentAt, now)} • ${timeRange(appointment)}`;

/** "BS. Lê Hoàng Mai • Tim mạch": the next appointment's card and the detail screen. */
export function doctorLine({ doctorName, specialty }: Pick<Appointment, 'doctorName' | 'specialty'>) {
  return [doctorName, specialty].filter(Boolean).join(' • ') || undefined;
}

/** "PK Đa khoa Tâm Anh • Nội tiết": a short card, the doctor when no place is set. */
export function placeLine({
  facilityName,
  doctorName,
  specialty,
}: Pick<Appointment, 'facilityName' | 'doctorName' | 'specialty'>) {
  return [facilityName || doctorName, specialty].filter(Boolean).join(' • ') || undefined;
}

/** "BV Đại học Y Dược TP.HCM, 215 Hồng Bàng, Q.5". */
export function addressLine({
  facilityName,
  facilityAddress,
}: Pick<Appointment, 'facilityName' | 'facilityAddress'>) {
  return [facilityName, facilityAddress].filter(Boolean).join(', ') || undefined;
}

/** The pill of the detail screen. A SCHEDULED one past its time waits to be marked. */
export function statusPill(
  { status, appointmentAt }: Pick<Appointment, 'status' | 'appointmentAt'>,
  now = new Date(),
): { label: string; tone: PillTone } {
  if (status === 'COMPLETED') return { label: 'Đã khám', tone: 'success' };
  if (status === 'CANCELLED') return { label: 'Đã hủy', tone: 'neutral' };
  if (Date.parse(appointmentAt) < now.getTime()) {
    return { label: 'Chưa đánh dấu đã khám', tone: 'warning' };
  }
  return { label: `Sắp tới • ${dayText(appointmentAt, now)}`, tone: 'primary' };
}

// --- Reminders

/** The reminder chips of the form, in minutes before the appointment. */
export const REMINDER_OFFSETS = [10080, 1440, 180, 60, 30];

/** What a new appointment starts with: a day and an hour before. */
export const DEFAULT_REMINDERS = [1440, 60];

/** "1 tuần", "1 ngày", "3 giờ", "30 phút". */
export function offsetText(minutes: number) {
  if (minutes % 10080 === 0) return `${minutes / 10080} tuần`;
  if (minutes % 1440 === 0) return `${minutes / 1440} ngày`;
  if (minutes % 60 === 0) return `${minutes / 60} giờ`;
  return `${minutes} phút`;
}

/** The offsets set on an appointment, longest first: sent or still waiting, not cancelled. */
export function configuredOffsets(reminders: AppointmentReminder[]) {
  const set = reminders
    .filter((reminder) => reminder.status !== 'CANCELLED')
    .map((reminder) => reminder.offsetMinutes);
  return [...new Set(set)].sort((a, b) => b - a);
}

/** "hôm nay", "ngày mai", "hôm qua" or "ngày 02/11". */
function onDay(dateTime: string, now: Date) {
  const date = new Date(dateTime);
  const days = daysFrom(now, date);
  if (days === 0) return 'hôm nay';
  if (days === 1) return 'ngày mai';
  if (days === -1) return 'hôm qua';
  return `ngày ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** One row of "Nhắc lịch": "Trước 1 ngày" / "Đã gửi lúc 09:00 hôm nay". Cancelled ones are hidden. */
export function reminderRow(reminder: AppointmentReminder, now = new Date()) {
  if (reminder.status === 'CANCELLED') return undefined;
  const sent = reminder.status === 'TRIGGERED';
  const at = (sent && reminder.triggeredAt) || reminder.remindAt;
  return {
    title: `Trước ${offsetText(reminder.offsetMinutes)}`,
    detail: `${sent ? 'Đã gửi' : 'Sẽ gửi'} lúc ${timeOf(at)} ${onDay(at, now)}`,
  };
}

/**
 * What to do with the reminders once the appointment is saved: nothing, PUT the whole new set,
 * or DELETE the waiting ones (the handoff document says a PUT list must not be empty).
 * `moved`: the time changed, so the same offsets fall at new moments.
 */
export function reminderPlan(next: number[], current: number[], moved: boolean) {
  const same = next.length === current.length && next.every((minutes) => current.includes(minutes));
  if (same && !moved) return 'keep';
  if (next.length === 0) return current.length ? 'clear' : 'keep';
  return 'replace';
}

// --- Form

/** "Thời gian dự kiến" chips. The value is minutes as text, '' when none. */
export const DURATIONS = [
  { value: '30', label: '30 phút' },
  { value: '60', label: '1 giờ' },
  { value: '120', label: '2 giờ' },
  { value: '240', label: 'Nửa ngày' },
];

export type AppointmentKey =
  | 'title'
  | 'appointmentType'
  | 'date'
  | 'time'
  | 'duration'
  | 'doctorName'
  | 'specialty'
  | 'facilityName'
  | 'facilityAddress'
  | 'facilityPhone'
  | 'reason'
  | 'notes';

/** What the form holds. The date is dd/MM/yyyy and the time HH:mm, as typed. */
export type AppointmentValues = Record<AppointmentKey, string> & { reminders: number[] };
export type AppointmentErrors = Partial<Record<AppointmentKey, string>>;

/** MedicalAppointmentUpdateRequest. */
export type AppointmentUpdate = Partial<AppointmentBody> & { clearEstimatedDuration?: boolean };

/** Longest text per field, from the schema. */
const TEXT_MAX = {
  title: 150,
  appointmentType: 100,
  doctorName: 150,
  specialty: 150,
  facilityName: 200,
  facilityAddress: 500,
  reason: 500,
  notes: 2000,
} as const;

type TextKey = keyof typeof TEXT_MAX;
const TEXT_KEYS = Object.keys(TEXT_MAX) as TextKey[];
const KEYS: AppointmentKey[] = [...TEXT_KEYS, 'date', 'time', 'duration', 'facilityPhone'];

// The backend's pattern for facilityPhone.
const PHONE = /^\+?[0-9]{8,15}$/;
const cleanPhone = (value: string) => value.replace(/[\s.\-()]/g, '');

/** [year, month, day] of a real dd/MM/yyyy day, else undefined. */
function parseDay(text: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return undefined;
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  // A day that does not exist rolls over into the next month.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  return [year, month, day];
}

/** [hours, minutes] of an HH:mm time of day, else undefined. */
function parseClock(text: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text.trim());
  return match ? [Number(match[1]), Number(match[2])] : undefined;
}

/** The form's starting values: the defaults for a new appointment, or the saved one as text. */
export function appointmentValues(saved?: Appointment, offsets = DEFAULT_REMINDERS): AppointmentValues {
  const values = { reminders: [...offsets] } as AppointmentValues;
  for (const key of [...TEXT_KEYS, 'facilityPhone'] as const) values[key] = saved?.[key] ?? '';
  if (!saved) {
    values.date = '';
    values.time = '08:00';
    values.duration = '60';
    return values;
  }
  const at = new Date(saved.appointmentAt);
  values.date = `${pad(at.getDate())}/${pad(at.getMonth() + 1)}/${at.getFullYear()}`;
  values.time = timeOf(saved.appointmentAt);
  values.duration = saved.estimatedDurationMinutes == null ? '' : String(saved.estimatedDurationMinutes);
  values.appointmentType =
    APPOINTMENT_TYPES.find((option) => option.label === values.appointmentType)?.value ?? values.appointmentType;
  return values;
}

/** The ISO instant the date and time name on the device's clock, or undefined while invalid. */
export function appointmentInstant({ date, time }: Pick<AppointmentValues, 'date' | 'time'>) {
  const day = parseDay(date);
  const clock = parseClock(time);
  if (!day || !clock) return undefined;
  return new Date(day[0], day[1] - 1, day[2], clock[0], clock[1]).toISOString();
}

/** The offsets whose reminder time is still ahead of `now`; the backend rejects a PUT holding a past one. */
export function futureOffsets(
  offsets: number[],
  values: Pick<AppointmentValues, 'date' | 'time'>,
  now = new Date(),
) {
  const at = appointmentInstant(values);
  if (!at) return [];
  return offsets.filter((minutes) => Date.parse(at) - minutes * MINUTE > now.getTime());
}

const minuteOf = (dateTime: string) => Math.floor(Date.parse(dateTime) / MINUTE);

/** True when the form names another minute than the saved appointment. */
export function isMoved(
  values: Pick<AppointmentValues, 'date' | 'time'>,
  saved: Pick<Appointment, 'appointmentAt'>,
) {
  const at = appointmentInstant(values);
  return at !== undefined && minuteOf(at) !== minuteOf(saved.appointmentAt);
}

export function validateAppointment(values: AppointmentValues, saved?: Appointment, now = new Date()) {
  const errors: AppointmentErrors = {};

  for (const key of TEXT_KEYS) {
    const text = values[key].trim();
    if (key === 'title' && !text) errors.title = 'Nhập tên lịch khám.';
    else if (text.length > TEXT_MAX[key]) errors[key] = `Tối đa ${TEXT_MAX[key]} ký tự.`;
  }

  if (!parseDay(values.date)) {
    errors.date = values.date.trim() ? 'Ngày chưa đúng. Ví dụ: 24/10/2026.' : 'Nhập ngày khám.';
  }
  if (!parseClock(values.time)) errors.time = 'Giờ chưa đúng. Ví dụ: 09:00.';

  const at = appointmentInstant(values);
  // The backend takes only a time ahead of now when an appointment is created or moved.
  if (at && (!saved || isMoved(values, saved)) && Date.parse(at) <= now.getTime()) {
    errors.date = 'Chọn ngày giờ sau thời điểm hiện tại.';
  }

  const phone = cleanPhone(values.facilityPhone);
  if (phone && !PHONE.test(phone)) errors.facilityPhone = 'Số điện thoại gồm 8 đến 15 chữ số.';
  // The backend refuses an empty phone (400 on PATCH), so a saved number can only be replaced.
  if (!phone && saved?.facilityPhone) errors.facilityPhone = 'Chưa xóa được số điện thoại. Nhập số mới.';

  return errors;
}

/** The creation body: every filled-in field. Call it only after validateAppointment() found nothing. */
export function appointmentBody(values: AppointmentValues): AppointmentBody {
  const body: Record<string, string | number> = {};
  for (const key of TEXT_KEYS) {
    const text = values[key].trim();
    if (text) body[key] = text;
  }
  const phone = cleanPhone(values.facilityPhone);
  if (phone) body.facilityPhone = phone;
  body.appointmentAt = appointmentInstant(values)!;
  body.zoneId = ZONE_ID;
  if (values.duration) body.estimatedDurationMinutes = Number(values.duration);
  return body as AppointmentBody;
}

/**
 * The PATCH body: only what differs from `saved`, where an emptied text goes as '' to clear it
 * and an emptied duration as `clearEstimatedDuration`. `{}` means nothing changed.
 * Call it only after validateAppointment() found nothing.
 */
export function appointmentChanges(values: AppointmentValues, saved: Appointment): AppointmentUpdate {
  const changes: Record<string, string | number | boolean> = {};
  for (const key of TEXT_KEYS) {
    const text = values[key].trim();
    if (text !== (saved[key] ?? '')) changes[key] = text;
  }
  const phone = cleanPhone(values.facilityPhone);
  if (phone !== (saved.facilityPhone ?? '')) changes.facilityPhone = phone;
  if (isMoved(values, saved)) changes.appointmentAt = appointmentInstant(values)!;
  const duration = values.duration ? Number(values.duration) : null;
  if (duration !== saved.estimatedDurationMinutes) {
    if (duration) changes.estimatedDurationMinutes = duration;
    else changes.clearEstimatedDuration = true;
  }
  return changes as AppointmentUpdate;
}

/** The backend's per-field errors of a 400, moved onto the inputs that hold them. */
export function appointmentServerErrors(errors: { field: string; message: string }[]) {
  const found: AppointmentErrors = {};
  for (const { field, message } of errors) {
    const key =
      field === 'appointmentAt' ? 'date' : field === 'estimatedDurationMinutes' ? 'duration' : field;
    if (!(KEYS as string[]).includes(key)) continue;
    // The backend's messages are English codes; the form shows its own words.
    found[key as AppointmentKey] =
      message === 'MEDICAL_APPOINTMENT_AT_MUST_BE_FUTURE'
        ? 'Chọn ngày giờ sau thời điểm hiện tại.'
        : key === 'facilityPhone'
          ? 'Số điện thoại gồm 8 đến 15 chữ số.'
          : /^[A-Z0-9_]+$/.test(message)
            ? 'Thông tin chưa hợp lệ.'
            : message;
  }
  return found;
}
