import type { SignUpValues } from '@/utils/auth-validation';

// ponytail: mock data standing in for the auth API, which does not exist yet.
// When it does, replace the bodies of signIn / signUp / signInWithGoogle with real
// requests and delete everything above them. Keep their signatures: screens depend
// only on those three functions.

export type AuthResult =
  | { ok: true }
  | { ok: false; field?: 'email' | 'phone'; message: string };

export type MockAccount = { name: string; email: string; phone: string; password: string };

// Demo account for trying the flow. Fake data, not a real credential.
const accounts: MockAccount[] = [
  { name: 'Nguyễn Văn A', email: 'demo@elca.vn', phone: '0901234567', password: 'elca1234' },
];

const RESPONSE_DELAY_MS = 800;

const normalizeEmail = (value: string) => value.trim().toLowerCase();
const normalizePhone = (value: string) => value.replace(/\s/g, '');

export function matchAccount(
  list: MockAccount[],
  identifier: string,
  password: string,
): AuthResult {
  const account = list.find(
    (item) =>
      item.email === normalizeEmail(identifier) || item.phone === normalizePhone(identifier),
  );

  // One message for both cases, so the form does not reveal which accounts exist.
  if (!account || account.password !== password)
    return { ok: false, message: 'Email, số điện thoại hoặc mật khẩu chưa đúng' };

  return { ok: true };
}

export function registerAccount(list: MockAccount[], values: SignUpValues): AuthResult {
  const email = normalizeEmail(values.email);
  const phone = normalizePhone(values.phone);

  if (list.some((item) => item.email === email))
    return { ok: false, field: 'email', message: 'Email này đã có tài khoản' };
  if (list.some((item) => item.phone === phone))
    return { ok: false, field: 'phone', message: 'Số điện thoại này đã có tài khoản' };

  list.push({ name: values.name.trim(), email, phone, password: values.password });
  return { ok: true };
}

function respond(result: AuthResult) {
  return new Promise<AuthResult>((resolve) => setTimeout(() => resolve(result), RESPONSE_DELAY_MS));
}

export function signIn(identifier: string, password: string) {
  return respond(matchAccount(accounts, identifier, password));
}

export function signUp(values: SignUpValues) {
  return respond(registerAccount(accounts, values));
}

export function signInWithGoogle() {
  return respond({ ok: true });
}
