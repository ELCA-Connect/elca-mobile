// Rules of the medication form and the dose schedule form. They mirror MedicationCreationRequest,
// MedicationUpdateRequest, MedicationScheduleCreationRequest and MedicationScheduleUpdateRequest
// in docs/design/api/openapi-2026-10-23.json.
// Pure on purpose (no React Native or `@/` imports at run time): scripts/check-medication-form.mjs
// runs it in Node. Node runs the file as it is and tsc refuses `.ts` import paths, so the few
// number and date helpers it shares with elder-form.ts are repeated here instead of imported.

import type {
  Medication,
  MedicationBody,
  MedicationSchedule,
  ScheduleBody,
  Weekday,
} from '@/services/api';

/** Every schedule is entered in Vietnamese time. */
export const ZONE_ID = 'Asia/Ho_Chi_Minh';

const pad = (value: number) => String(value).padStart(2, '0');
const decimal = (value: number) => String(value).replace('.', ',');

/** Accepts a decimal comma, which is what a Vietnamese keyboard types. */
export function parseAmount(text: string) {
  const normal = text.trim().replace(',', '.');
  const amount = Number(normal);
  return /^\d+(\.\d+)?$/.test(normal) && Number.isFinite(amount) ? amount : undefined;
}

/** "2026-10-01" to "01/10/2026". */
export const formatDay = (iso: string) => iso.split('-').reverse().join('/');

/** "26/10/2026" to "2026-10-26". Undefined unless it is a real day. Unlike a birth date, it may be ahead. */
export function parseDay(text: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return undefined;
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  // A day that does not exist rolls over into the next month.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/** Keeps the digits and puts the colon in while the user types: "0800" gives "08:00". */
export function maskTime(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** "08:00" when it is a time of day, else undefined. */
export function parseTime(text: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text.trim()) ? text.trim() : undefined;
}

// --- Medication form

export type MedicationKey =
  | 'name'
  | 'strengthValue'
  | 'strengthUnit'
  | 'form'
  | 'purpose'
  | 'instructions'
  | 'prescribedBy'
  | 'notes';

export type MedicationValues = Record<MedicationKey, string>;
export type MedicationErrors = Partial<Record<MedicationKey, string>>;

/** Longest text per field, from the schema. */
const MAX: Record<Exclude<MedicationKey, 'strengthValue'>, number> = {
  name: 200,
  strengthUnit: 30,
  form: 50,
  purpose: 255,
  instructions: 2000,
  prescribedBy: 200,
  notes: 2000,
};

const KEYS: MedicationKey[] = [
  'name',
  'strengthValue',
  'strengthUnit',
  'form',
  'purpose',
  'instructions',
  'prescribedBy',
  'notes',
];

/** Quick picks for "Dạng thuốc". The API stores free text, so a pick is saved as its label. */
export const MEDICATION_FORMS = ['Viên nén', 'Viên nang', 'Siro', 'Thuốc tiêm'];

/** The form's starting values: empty for a new medication, or the saved one as text. */
export function medicationValues(saved?: Medication): MedicationValues {
  const values = {} as MedicationValues;
  for (const key of KEYS) {
    const value = saved?.[key];
    values[key] = value == null ? '' : typeof value === 'number' ? decimal(value) : value;
  }
  return values;
}

export function validateMedication(values: MedicationValues, saved?: Medication) {
  const errors: MedicationErrors = {};

  for (const key of KEYS) {
    const text = values[key].trim();
    if (key === 'strengthValue') {
      if (!text) {
        // PATCH leaves a field alone unless a value is sent, so a saved number cannot be emptied.
        if (saved?.strengthValue != null) {
          errors.strengthValue = 'Chưa xóa được hàm lượng. Nhập giá trị mới.';
        }
        continue;
      }
      const value = parseAmount(text);
      if (value === undefined) errors.strengthValue = 'Chỉ nhập số, ví dụ 5 hoặc 0,5.';
      else if (value < 0.01) errors.strengthValue = 'Tối thiểu 0,01.';
    } else if (key === 'name' && !text) {
      errors.name = 'Nhập tên thuốc.';
    } else if (text.length > MAX[key]) {
      errors[key] = `Tối đa ${MAX[key]} ký tự.`;
    }
  }

  if (values.strengthValue.trim() && !errors.strengthValue && !values.strengthUnit.trim()) {
    errors.strengthUnit = 'Nhập đơn vị khi có hàm lượng.';
  }

  return errors;
}

/**
 * The request body. New: every filled-in field. Edit: only what differs from `saved`, where an
 * emptied text goes as '' to clear it. `status` is never sent from the form.
 * Call it only after validateMedication() found nothing.
 */
export function medicationBody(values: MedicationValues, saved?: Medication) {
  const body: Record<string, string | number> = {};

  for (const key of KEYS) {
    const text = values[key].trim();
    const value = key === 'strengthValue' ? (text ? parseAmount(text) : undefined) : text;
    if (value === undefined) continue;
    if (!saved) {
      if (value !== '') body[key] = value;
    } else if (value !== (saved[key] ?? '')) {
      body[key] = value;
    }
  }

  return body as Partial<MedicationBody>;
}

/** The backend's per-field errors of a 400, kept for the fields this form has. */
export function medicationServerErrors(errors: { field: string; message: string }[]) {
  const found: MedicationErrors = {};
  for (const { field, message } of errors) {
    if ((KEYS as string[]).includes(field)) found[field as MedicationKey] = message;
  }
  return found;
}

/** "Amlodipine 5 mg". */
export function medicationTitle({
  name,
  strengthValue,
  strengthUnit,
}: Pick<Medication, 'name' | 'strengthValue' | 'strengthUnit'>) {
  if (strengthValue == null) return name;
  return [name, decimal(strengthValue), strengthUnit].filter(Boolean).join(' ');
}

// --- Schedules

export const WEEKDAYS: { value: Weekday; short: string; long: string }[] = [
  { value: 'MONDAY', short: 'T2', long: 'thứ 2' },
  { value: 'TUESDAY', short: 'T3', long: 'thứ 3' },
  { value: 'WEDNESDAY', short: 'T4', long: 'thứ 4' },
  { value: 'THURSDAY', short: 'T5', long: 'thứ 5' },
  { value: 'FRIDAY', short: 'T6', long: 'thứ 6' },
  { value: 'SATURDAY', short: 'T7', long: 'thứ 7' },
  { value: 'SUNDAY', short: 'CN', long: 'chủ nhật' },
];

/** In week order, Monday first, however they were picked. */
const inWeekOrder = (days: Weekday[] | null) => WEEKDAYS.filter((day) => days?.includes(day.value));

/** The first five characters: the backend may answer "08:00" or "08:00:00" (BE-03). */
export const timeText = (scheduledTime: string) => scheduledTime.slice(0, 5);

type ScheduleShape = Pick<MedicationSchedule, 'recurrenceType' | 'daysOfWeek' | 'scheduledTime'>;

/** "Hằng ngày", or the picked days: "T2, T4, T6". */
export function recurrenceText({ recurrenceType, daysOfWeek }: ScheduleShape) {
  if (recurrenceType === 'DAILY') return 'Hằng ngày';
  return inWeekOrder(daysOfWeek)
    .map((day) => day.short)
    .join(', ');
}

/** "Hằng ngày 20:00". */
export const scheduleLine = (schedule: ScheduleShape) =>
  `${recurrenceText(schedule)} ${timeText(schedule.scheduledTime)}`;

/** The second line of a row in "Thuốc đang dùng": "Viên nén • Huyết áp • Hằng ngày 20:00". */
export function medicationLine(
  { form, purpose }: Pick<Medication, 'form' | 'purpose'>,
  schedules: ScheduleShape[],
) {
  return [form, purpose, schedules.map(scheduleLine).join('; ')].filter(Boolean).join(' • ');
}

/** "Từ 01/10/2026 • Không có ngày kết thúc" or "Từ 01/10/2026 đến 30/11/2026". */
export function dateRange({
  startDate,
  endDate,
}: Pick<MedicationSchedule, 'startDate' | 'endDate'>) {
  const start = `Từ ${formatDay(startDate)}`;
  return endDate ? `${start} đến ${formatDay(endDate)}` : `${start} • Không có ngày kết thúc`;
}

/** What the schedule form holds. Dates are dd/MM/yyyy and the time HH:mm, as typed. */
export type ScheduleValues = {
  doseAmount: string;
  doseUnit: string;
  scheduledTime: string;
  recurrenceType: 'DAILY' | 'WEEKLY';
  daysOfWeek: Weekday[];
  startDate: string;
  endDate: string;
};

export type ScheduleErrors = Partial<Record<keyof ScheduleValues, string>>;

/** MedicationScheduleUpdateRequest. */
export type ScheduleUpdate = Partial<ScheduleBody> & { clearEndDate?: boolean };

/** One dose a day at 08:00 from today for a new schedule, or the saved one as text. */
export function scheduleValues(saved?: MedicationSchedule, now = new Date()): ScheduleValues {
  if (!saved) {
    return {
      doseAmount: '1',
      doseUnit: 'viên',
      scheduledTime: '08:00',
      recurrenceType: 'DAILY',
      daysOfWeek: [],
      startDate: `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`,
      endDate: '',
    };
  }
  return {
    doseAmount: decimal(saved.doseAmount),
    doseUnit: saved.doseUnit,
    scheduledTime: timeText(saved.scheduledTime),
    recurrenceType: saved.recurrenceType,
    daysOfWeek: inWeekOrder(saved.daysOfWeek).map((day) => day.value),
    startDate: formatDay(saved.startDate),
    endDate: saved.endDate ? formatDay(saved.endDate) : '',
  };
}

export function validateSchedule(values: ScheduleValues) {
  const errors: ScheduleErrors = {};

  const amount = parseAmount(values.doseAmount);
  if (amount === undefined) {
    errors.doseAmount = values.doseAmount.trim()
      ? 'Chỉ nhập số, ví dụ 1 hoặc 0,5.'
      : 'Nhập liều mỗi lần.';
  } else if (amount < 0.01) {
    errors.doseAmount = 'Tối thiểu 0,01.';
  }

  const unit = values.doseUnit.trim();
  if (!unit) errors.doseUnit = 'Nhập đơn vị.';
  else if (unit.length > 30) errors.doseUnit = 'Tối đa 30 ký tự.';

  if (!parseTime(values.scheduledTime)) errors.scheduledTime = 'Giờ chưa đúng. Ví dụ: 08:00.';
  if (values.recurrenceType === 'WEEKLY' && values.daysOfWeek.length === 0) {
    errors.daysOfWeek = 'Chọn ít nhất một ngày.';
  }

  const start = parseDay(values.startDate);
  if (!start) errors.startDate = 'Ngày chưa đúng. Ví dụ: 26/10/2026.';
  if (values.endDate.trim()) {
    const end = parseDay(values.endDate);
    if (!end) errors.endDate = 'Ngày chưa đúng. Ví dụ: 30/11/2026.';
    // ISO dates compare as text.
    else if (start && end < start) errors.endDate = 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
  }

  return errors;
}

/** The creation body. Call it only after validateSchedule() found nothing. */
export function scheduleBody(values: ScheduleValues): ScheduleBody {
  const days =
    values.recurrenceType === 'WEEKLY'
      ? inWeekOrder(values.daysOfWeek).map((day) => day.value)
      : [];
  const endDate = parseDay(values.endDate);
  return {
    doseAmount: parseAmount(values.doseAmount)!,
    doseUnit: values.doseUnit.trim(),
    scheduledTime: parseTime(values.scheduledTime)!,
    recurrenceType: values.recurrenceType,
    ...(days.length > 0 ? { daysOfWeek: days } : {}),
    startDate: parseDay(values.startDate)!,
    ...(endDate ? { endDate } : {}),
    zoneId: ZONE_ID,
  };
}

/**
 * The PATCH body: only what differs from `saved`. `{}` means nothing changed. An emptied end
 * date goes as `clearEndDate`, and leaving WEEKLY sends no days. Call after validateSchedule().
 */
export function scheduleChanges(values: ScheduleValues, saved: MedicationSchedule): ScheduleUpdate {
  const next = scheduleBody(values);
  const changes: ScheduleUpdate = {};
  const savedDays = inWeekOrder(saved.daysOfWeek).map((day) => day.value);
  const nextDays = next.daysOfWeek ?? [];

  if (next.doseAmount !== saved.doseAmount) changes.doseAmount = next.doseAmount;
  if (next.doseUnit !== saved.doseUnit) changes.doseUnit = next.doseUnit;
  if (next.scheduledTime !== timeText(saved.scheduledTime))
    changes.scheduledTime = next.scheduledTime;
  if (next.recurrenceType !== saved.recurrenceType) changes.recurrenceType = next.recurrenceType;
  if (nextDays.join() !== savedDays.join()) changes.daysOfWeek = nextDays;
  if (next.startDate !== saved.startDate) changes.startDate = next.startDate;
  if (next.endDate !== (saved.endDate ?? undefined)) {
    if (next.endDate) changes.endDate = next.endDate;
    else changes.clearEndDate = true;
  }

  return changes;
}

/** The backend's per-field errors of a 400, kept for the fields this form has. */
export function scheduleServerErrors(errors: { field: string; message: string }[]) {
  const keys = [
    'doseAmount',
    'doseUnit',
    'scheduledTime',
    'recurrenceType',
    'daysOfWeek',
    'startDate',
    'endDate',
  ];
  const found: ScheduleErrors = {};
  for (const { field, message } of errors) {
    if (keys.includes(field)) found[field as keyof ScheduleValues] = message;
  }
  return found;
}

/** "thứ 2, thứ 4 và thứ 6". */
function list(items: string[]) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} và ${items.at(-1)}`;
}

/** The sentence at the foot of the form that reads the choice back, or undefined while it is invalid. */
export function scheduleSentence(values: ScheduleValues) {
  if (Object.keys(validateSchedule(values)).length > 0) return undefined;
  const dose = `${decimal(parseAmount(values.doseAmount)!)} ${values.doseUnit.trim()}`;
  const when =
    values.recurrenceType === 'DAILY'
      ? 'mỗi ngày'
      : `vào ${list(inWeekOrder(values.daysOfWeek).map((day) => day.long))}`;
  const until = values.endDate.trim() ? ` đến ${values.endDate.trim()}` : '';
  return `Uống ${dose} lúc ${values.scheduledTime.trim()} ${when}, từ ${values.startDate.trim()}${until}.`;
}
