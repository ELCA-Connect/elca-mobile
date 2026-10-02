export type FieldErrors<K extends string> = Partial<Record<K, string>>;

export type SignInValues = { identifier: string; password: string };
export type SignUpValues = { name: string; email: string; phone: string; password: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^0\d{9}$/;

const isEmail = (value: string) => EMAIL.test(value.trim());
const isPhone = (value: string) => PHONE.test(value.replace(/\s/g, ''));

export function validateSignIn({ identifier, password }: SignInValues) {
  const errors: FieldErrors<keyof SignInValues> = {};

  if (!identifier.trim()) errors.identifier = 'Nhập email hoặc số điện thoại';
  else if (!isEmail(identifier) && !isPhone(identifier))
    errors.identifier = 'Email hoặc số điện thoại chưa đúng';
  if (!password) errors.password = 'Nhập mật khẩu';

  return errors;
}

export function validateSignUp({ name, email, phone, password }: SignUpValues) {
  const errors: FieldErrors<keyof SignUpValues> = {};

  if (name.trim().length < 2) errors.name = 'Nhập họ và tên';
  if (!isEmail(email)) errors.email = 'Email chưa đúng định dạng';
  if (!isPhone(phone)) errors.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0';
  if (password.length < 8) errors.password = 'Mật khẩu cần ít nhất 8 ký tự';

  return errors;
}
