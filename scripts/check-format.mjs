import assert from 'node:assert/strict';

import {
  ageFrom,
  dayMonth,
  decimal,
  displayName,
  initials,
  timeOf,
  weekdayLong,
  weekdayShort,
} from '../src/utils/format.ts';

// Family name first, and the email when there is no name at all.
assert.equal(
  displayName({ firstName: 'Nam', lastName: 'Nguyễn Văn', email: 'a@b.c' }),
  'Nguyễn Văn Nam',
);
assert.equal(displayName({ firstName: 'Nam', lastName: null, email: 'a@b.c' }), 'Nam');
assert.equal(displayName({ firstName: null, lastName: null, email: 'a@b.c' }), 'a@b.c');

assert.equal(initials('Nguyễn Thị Mai'), 'NM');
assert.equal(initials('  đỗ   an '), 'ĐA');
assert.equal(initials('Lan'), 'L');
assert.equal(initials('nam.nguyen@email.com'), 'N');
assert.equal(initials(''), '');

// The birthday itself counts; the day before does not.
const today = new Date(2026, 9, 13);
assert.equal(ageFrom('1958-10-13', today), 68);
assert.equal(ageFrom('1958-10-14', today), 67);
assert.equal(ageFrom('1958-01-01', today), 68);
assert.equal(ageFrom('1958-12-31', today), 67);
assert.equal(ageFrom(null, today), undefined);
assert.equal(ageFrom('not-a-date', today), undefined);
assert.equal(ageFrom('2030-01-01', today), undefined);

// Local time, zero-padded; decimal comma; Sunday is CN and Monday is Th 2.
assert.equal(timeOf(new Date(2026, 9, 24, 7, 5)), '07:05');
assert.equal(decimal(0.5), '0,5');
assert.equal(decimal(2), '2');
assert.equal(weekdayShort(new Date(2026, 9, 25)), 'CN');
assert.equal(weekdayShort(new Date(2026, 9, 26)), 'Th 2');
assert.equal(weekdayShort(new Date(2026, 9, 24)), 'Th 7');

assert.equal(dayMonth(new Date(2026, 9, 2, 20, 0)), '02/10');
assert.equal(weekdayLong(new Date(2026, 9, 23)), 'Thứ 6');
assert.equal(weekdayLong(new Date(2026, 9, 25)), 'Chủ nhật');

console.log('format: ok');
