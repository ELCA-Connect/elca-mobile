// Fields and rules of the elder profile form and the invite form. They mirror
// CreateElderProfileRequest, UpdateElderProfileRequest and AddElderProfileMemberRequest in the
// backend's Swagger.
// Pure on purpose (no React Native or `@/` imports): scripts/check-elder-form.mjs runs it in Node.

export type ElderKey =
  | 'fullName'
  | 'dateOfBirth'
  | 'gender'
  | 'phoneNumber'
  | 'address'
  | 'creatorRelationshipType'
  | 'bloodType'
  | 'heightCm'
  | 'weightKg'
  | 'chronicConditions'
  | 'allergies'
  | 'medicalHistory'
  | 'mobilityLevel'
  | 'independenceLevel'
  | 'dietaryNotes'
  | 'usualSleepNotes'
  | 'careRequirements'
  | 'behaviorNotes'
  | 'emergencyContactName'
  | 'emergencyContactPhone'
  | 'emergencyContactRelationship';

export type Option = { value: string; label: string; description?: string };

export type ElderField = {
  key: ElderKey;
  label: string;
  kind: 'text' | 'multiline' | 'phone' | 'date' | 'number' | 'choice';
  /** Longest text for text kinds, largest value for a number. */
  max?: number;
  required?: boolean;
  helper?: string;
  placeholder?: string;
  options?: Option[];
  /** Shares its row with the next half-width field. */
  half?: boolean;
  /** Only CreateElderProfileRequest has it. */
  createOnly?: boolean;
};

export type ElderSection = {
  title: string;
  optional: boolean;
  /** Optional, but worth filling in: shown as "Nên điền". */
  recommended?: boolean;
  fields: ElderField[];
};

const options = (labels: Record<string, string>): Option[] =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export const ELDER_SECTIONS: ElderSection[] = [
  {
    title: 'Thông tin cơ bản',
    optional: false,
    fields: [
      { key: 'fullName', label: 'Họ và tên (bắt buộc)', kind: 'text', max: 150, required: true },
      {
        key: 'dateOfBirth',
        label: 'Ngày sinh',
        kind: 'date',
        helper: 'Ngày/tháng/năm, ví dụ 02/03/1958.',
      },
      {
        key: 'gender',
        label: 'Giới tính',
        kind: 'choice',
        // `gender` is free text in the API, so the label itself is what gets stored.
        options: options({ Nam: 'Nam', Nữ: 'Nữ', Khác: 'Khác' }),
      },
      { key: 'phoneNumber', label: 'Số điện thoại', kind: 'phone' },
      { key: 'address', label: 'Địa chỉ', kind: 'multiline', max: 1000 },
      {
        key: 'creatorRelationshipType',
        label: 'Quan hệ của bạn với người này',
        kind: 'text',
        max: 50,
        placeholder: 'Ví dụ: Con trai',
        createOnly: true,
      },
    ],
  },
  {
    title: 'Sức khỏe',
    optional: true,
    fields: [
      {
        key: 'bloodType',
        label: 'Nhóm máu',
        kind: 'choice',
        // With the Rh sign, as in the Stitch screen "Tạo / Sửa hồ sơ người lớn tuổi".
        options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((type) => ({
          value: type,
          label: type,
        })),
      },
      { key: 'heightCm', label: 'Chiều cao (cm)', kind: 'number', max: 300, half: true },
      { key: 'weightKg', label: 'Cân nặng (kg)', kind: 'number', max: 500, half: true },
      { key: 'chronicConditions', label: 'Bệnh mạn tính', kind: 'multiline', max: 5000 },
      {
        key: 'allergies',
        label: 'Dị ứng',
        kind: 'multiline',
        max: 5000,
        placeholder: 'Thuốc, thức ăn hoặc thứ khác',
      },
      { key: 'medicalHistory', label: 'Tiền sử bệnh', kind: 'multiline', max: 5000 },
    ],
  },
  {
    title: 'Sinh hoạt và chăm sóc',
    optional: true,
    fields: [
      {
        key: 'mobilityLevel',
        label: 'Khả năng vận động',
        kind: 'choice',
        options: options({
          INDEPENDENT: 'Tự đi lại',
          NEEDS_ASSISTANCE: 'Cần hỗ trợ',
          WHEELCHAIR: 'Dùng xe lăn',
          BEDRIDDEN: 'Nằm tại giường',
        }),
      },
      {
        key: 'independenceLevel',
        label: 'Mức độ tự lập',
        kind: 'choice',
        options: options({
          INDEPENDENT: 'Tự lập',
          PARTIALLY_DEPENDENT: 'Phụ thuộc một phần',
          FULLY_DEPENDENT: 'Phụ thuộc hoàn toàn',
        }),
      },
      { key: 'dietaryNotes', label: 'Ăn uống', kind: 'multiline', max: 3000 },
      { key: 'usualSleepNotes', label: 'Giấc ngủ', kind: 'multiline', max: 3000 },
      { key: 'careRequirements', label: 'Yêu cầu chăm sóc', kind: 'multiline', max: 5000 },
      { key: 'behaviorNotes', label: 'Hành vi cần lưu ý', kind: 'multiline', max: 3000 },
    ],
  },
  {
    title: 'Liên hệ khẩn cấp',
    optional: true,
    recommended: true,
    fields: [
      { key: 'emergencyContactName', label: 'Họ và tên', kind: 'text', max: 150 },
      { key: 'emergencyContactPhone', label: 'Số điện thoại', kind: 'phone' },
      {
        key: 'emergencyContactRelationship',
        label: 'Quan hệ với người thân',
        kind: 'text',
        max: 50,
        placeholder: 'Ví dụ: Con gái',
      },
    ],
  },
];

const FIELDS = ELDER_SECTIONS.flatMap((section) => section.fields);

/** What the form holds: every field as the text on screen, '' when empty. */
export type ElderValues = Record<ElderKey, string>;
export type ElderErrors = Partial<Record<ElderKey, string>>;
/** The saved profile, as ElderProfileResponse returns it. */
export type ElderSaved = Partial<Record<ElderKey, string | number | null>>;
export type ElderBody = Partial<Record<ElderKey, string | number>>;

// The backend's pattern for the elder's and the emergency contact's phone.
const PHONE = /^\+?[0-9]{8,15}$/;

const cleanPhone = (value: string) => value.replace(/[\s.\-()]/g, '');

/** Keeps the digits and puts the slashes in while the user types: "02031958" gives "02/03/1958". */
export function maskDate(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('/');
}

/** "02/03/1958" to "1958-03-02". Undefined unless it is a real day, 1900 or later, not after today. */
export function parseDate(text: string, today = new Date()) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return undefined;
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  // A day that does not exist rolls over into the next month.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  if (year < 1900 || date > today) return undefined;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

const formatDate = (iso: string) => iso.split('-').reverse().join('/');

/** Accepts a decimal comma, which is what a Vietnamese keyboard types. */
function parseNumber(text: string) {
  const normal = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(normal) ? Number(normal) : undefined;
}

/** The form's starting values: empty for a new profile, or the saved profile as text. */
export function elderValues(saved: ElderSaved = {}): ElderValues {
  const values = {} as ElderValues;
  for (const { key, kind } of FIELDS) {
    const value = saved[key];
    if (value === null || value === undefined) values[key] = '';
    else values[key] = kind === 'date' ? formatDate(String(value)) : String(value);
  }
  return values;
}

/** What one field sends to the API, or undefined when the text cannot be sent. */
function convert(field: ElderField, text: string, today: Date): string | number | undefined {
  if (field.kind === 'date') return parseDate(text, today);
  if (field.kind === 'number') return parseNumber(text);
  if (field.kind === 'phone') return cleanPhone(text);
  return text.trim();
}

/** One message per invalid field. `saved` is the profile being edited, absent for a new one. */
export function validateElder(
  values: ElderValues,
  saved?: ElderSaved,
  today = new Date(),
): ElderErrors {
  const errors: ElderErrors = {};

  for (const field of FIELDS) {
    if (field.createOnly && saved) continue;
    const text = values[field.key].trim();

    if (!text) {
      if (field.required) errors[field.key] = 'Nhập họ và tên.';
      // PATCH leaves a field alone unless a value is sent, so a saved date or number can be
      // replaced but not emptied.
      else if (saved?.[field.key] != null && (field.kind === 'date' || field.kind === 'number')) {
        errors[field.key] = 'Chưa xóa được thông tin này. Nhập giá trị mới.';
      }
      continue;
    }

    const value = convert(field, text, today);
    if (field.kind === 'date') {
      if (value === undefined) errors[field.key] = 'Ngày sinh chưa đúng. Ví dụ: 02/03/1958.';
    } else if (field.kind === 'number') {
      if (value === undefined) errors[field.key] = 'Chỉ nhập số.';
      else if ((value as number) > (field.max ?? Infinity)) {
        errors[field.key] = `Tối đa ${field.max}.`;
      }
    } else if (field.kind === 'phone') {
      if (!PHONE.test(value as string)) errors[field.key] = 'Số điện thoại gồm 8 đến 15 chữ số.';
    } else if (field.max && text.length > field.max) {
      errors[field.key] = `Tối đa ${field.max} ký tự.`;
    }
  }

  return errors;
}

/**
 * The request body. For a new profile: every filled-in field. For an edit: only the fields that
 * differ from `saved`, where an emptied text field is sent as '' to clear it.
 * Call it only after validateElder() found nothing.
 */
export function elderBody(values: ElderValues, saved?: ElderSaved, today = new Date()): ElderBody {
  const body: ElderBody = {};

  for (const field of FIELDS) {
    if (field.createOnly && saved) continue;
    const text = values[field.key].trim();
    const value = text ? convert(field, text, today) : '';

    if (!saved) {
      if (value !== '' && value !== undefined) body[field.key] = value;
    } else if (value !== undefined && value !== (saved[field.key] ?? '')) {
      // Dates, numbers and choices cannot be emptied (see validateElder), so '' only reaches
      // here for text.
      if (value !== '' || field.kind === 'text' || field.kind === 'multiline' || field.kind === 'phone') {
        body[field.key] = value;
      }
    }
  }

  return body;
}

/** The backend's per-field errors of a 400, kept for the fields this form has. */
export function elderServerErrors(errors: { field: string; message: string }[]): ElderErrors {
  const found: ElderErrors = {};
  for (const { field, message } of errors) {
    if (FIELDS.some((known) => known.key === field)) found[field as ElderKey] = message;
  }
  return found;
}

/** How many of `fields` hold something: the "Hồ sơ đã điền x/y mục" count. */
export function filledCount(values: ElderValues, fields: ElderField[]) {
  return fields.filter((field) => values[field.key].trim() !== '').length;
}

/** The label a choice field shows for a stored value, e.g. NEEDS_ASSISTANCE gives "Cần hỗ trợ". */
export function choiceLabel(key: ElderKey, value: string) {
  const field = FIELDS.find((known) => known.key === key);
  return field?.options?.find((option) => option.value === value)?.label ?? value;
}

/**
 * BMI = kg / m², one decimal, with the WHO band. Undefined when either side is missing or not a
 * positive number. Takes the form's text or the saved number.
 */
export function bmi(heightCm: string | number | null | undefined, weightKg: string | number | null | undefined) {
  const height = parseNumber(String(heightCm ?? ''));
  const weight = parseNumber(String(weightKg ?? ''));
  if (!height || !weight) return undefined;

  const value = Math.round((weight / (height / 100) ** 2) * 10) / 10;
  const label =
    value < 18.5 ? 'Thiếu cân' : value < 25 ? 'Bình thường' : value < 30 ? 'Thừa cân' : 'Béo phì';
  return { value, label, normal: label === 'Bình thường' };
}

// --- Invite form

export type InviteValues = { email: string; memberRole: 'EDITOR' | 'VIEWER'; relationshipType: string };
export type InviteErrors = Partial<Record<'email' | 'relationshipType', string>>;

export const INVITE_ROLES: Option[] = [
  { value: 'VIEWER', label: 'Chỉ xem', description: 'Xem hồ sơ và nhóm chăm sóc.' },
  { value: 'EDITOR', label: 'Được chỉnh sửa', description: 'Xem và cập nhật hồ sơ, thuốc, lịch khám.' },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateInvite(values: InviteValues): InviteErrors {
  const errors: InviteErrors = {};
  const email = values.email.trim();
  if (!email) errors.email = 'Nhập email của người được mời.';
  else if (!EMAIL.test(email) || email.length > 320) {
    errors.email = 'Email chưa đúng. Ví dụ: ten@email.com.';
  }
  if (values.relationshipType.trim().length > 50) errors.relationshipType = 'Tối đa 50 ký tự.';
  return errors;
}

/** The AddElderProfileMemberRequest body. The relationship is left out when it is empty. */
export function inviteBody(values: InviteValues) {
  const relationshipType = values.relationshipType.trim();
  return {
    email: values.email.trim(),
    memberRole: values.memberRole,
    ...(relationshipType ? { relationshipType } : {}),
  };
}

// --- Member permissions form (UpdateElderProfileMemberRequest)

export type MemberValues = Pick<InviteValues, 'memberRole' | 'relationshipType'>;

export function validateMember(values: MemberValues): InviteErrors {
  return values.relationshipType.trim().length > 50 ? { relationshipType: 'Tối đa 50 ký tự.' } : {};
}

/**
 * The PATCH body, or undefined when nothing changed. `memberRole` is required by the API, so it is
 * always sent; an emptied relationship goes as '' to clear it.
 */
export function memberBody(
  values: MemberValues,
  saved: { memberRole: string; relationshipType: string | null },
) {
  const relationshipType = values.relationshipType.trim();
  const sameRelationship = relationshipType === (saved.relationshipType ?? '');
  if (values.memberRole === saved.memberRole && sameRelationship) return undefined;
  return { memberRole: values.memberRole, ...(sameRelationship ? {} : { relationshipType }) };
}
