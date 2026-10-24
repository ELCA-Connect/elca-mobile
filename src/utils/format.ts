// Pure on purpose (no React Native or `@/` imports): scripts/check-format.mjs runs it in Node.

type Person = { firstName: string | null; lastName: string | null; email: string };

/** Vietnamese order: family name first. Falls back to the email when no name is set. */
export function displayName({ firstName, lastName, email }: Person) {
  return [lastName, firstName].filter(Boolean).join(' ') || email;
}

/** First letters of the first and last word: "Nguyễn Thị Mai" gives "NM". */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => [...word][0].toUpperCase()).join('');
}

/** Full years since a YYYY-MM-DD date, or undefined when it is missing, invalid or in the future. */
export function ageFrom(dateOfBirth: string | null, today = new Date()) {
  // Split by hand: `new Date('YYYY-MM-DD')` is UTC midnight, which is the day before in some zones.
  const [year, month, day] = (dateOfBirth ?? '').split('-').map(Number);
  if (!year || !month || !day) return undefined;

  const thisMonth = today.getMonth() + 1;
  const hadBirthday = thisMonth > month || (thisMonth === month && today.getDate() >= day);
  const age = today.getFullYear() - year - (hadBirthday ? 0 : 1);
  return age >= 0 ? age : undefined;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** HH:mm of a date-time, in the device's time zone. */
export function timeOf(dateTime: string | Date) {
  const date = new Date(dateTime);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** dd/MM of a date-time, in the device's time zone: the day column of a dose history. */
export function dayMonth(dateTime: string | Date) {
  const date = new Date(dateTime);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** Vietnamese decimal comma: 0.5 gives "0,5". */
export function decimal(value: number) {
  return String(value).replace('.', ',');
}

/** "CN", "Th 2" … "Th 7". */
export function weekdayShort(date: Date) {
  const day = date.getDay();
  return day === 0 ? 'CN' : `Th ${day + 1}`;
}

/** "Thứ 2" … "Thứ 7", "Chủ nhật". */
export function weekdayLong(date: Date) {
  const day = date.getDay();
  return day === 0 ? 'Chủ nhật' : `Thứ ${day + 1}`;
}
