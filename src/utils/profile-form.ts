// Rules for the "Thông tin cá nhân" form. They mirror UpdateProfileRequest in the backend's Swagger.
// Pure on purpose (no React Native or `@/` imports): scripts/check-profile-form.mjs runs it in Node.

export type ProfileValues = { lastName: string; firstName: string; phoneNumber: string };
export type ProfileField = keyof ProfileValues;
export type ProfileErrors = Partial<Record<ProfileField, string>>;

type Saved = Record<ProfileField, string | null>;

/** In the order they appear on screen, so the first invalid one can take the focus. */
export const PROFILE_FIELDS: ProfileField[] = ['lastName', 'firstName', 'phoneNumber'];

const NAME_MAX = 100;
const PHONE = /^(\+84|0)[0-9]{9}$/;

/** Drops the spaces, dots, dashes and brackets people type inside a phone number. */
export const cleanPhone = (value: string) => value.replace(/[\s.\-()]/g, '');

/** One message per invalid field. An empty object means the form can be sent. */
export function validateProfile(values: ProfileValues, saved: Saved): ProfileErrors {
  const errors: ProfileErrors = {};

  const lastName = values.lastName.trim();
  if (!lastName) errors.lastName = 'Nhập họ của bạn.';
  else if (lastName.length > NAME_MAX) errors.lastName = `Họ dài tối đa ${NAME_MAX} ký tự.`;

  const firstName = values.firstName.trim();
  if (!firstName) errors.firstName = 'Nhập tên của bạn.';
  else if (firstName.length > NAME_MAX) errors.firstName = `Tên dài tối đa ${NAME_MAX} ký tự.`;

  const phone = cleanPhone(values.phoneNumber);
  if (phone) {
    if (!PHONE.test(phone)) errors.phoneNumber = 'Số điện thoại chưa đúng. Ví dụ: 0901234567.';
  } else if (saved.phoneNumber) {
    // The endpoint only accepts a valid number, so a saved one can be replaced but not removed.
    errors.phoneNumber = 'Nhập số điện thoại của bạn.';
  }

  return errors;
}

/** The PATCH body: only the fields that differ from what is saved. Empty when nothing changed. */
export function profileChanges(values: ProfileValues, saved: Saved): Partial<ProfileValues> {
  const next: ProfileValues = {
    lastName: values.lastName.trim(),
    firstName: values.firstName.trim(),
    phoneNumber: cleanPhone(values.phoneNumber),
  };

  const changes: Partial<ProfileValues> = {};
  for (const field of PROFILE_FIELDS) {
    if (next[field] && next[field] !== (saved[field] ?? '')) changes[field] = next[field];
  }
  return changes;
}

/** The backend's per-field errors of a 400, kept for the fields this form has. */
export function serverErrors(errors: { field: string; message: string }[]): ProfileErrors {
  const found: ProfileErrors = {};
  for (const { field, message } of errors) {
    if ((PROFILE_FIELDS as string[]).includes(field)) found[field as ProfileField] = message;
  }
  return found;
}
