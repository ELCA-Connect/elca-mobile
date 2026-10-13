import assert from 'node:assert/strict';

import { ageFrom, displayName, initials } from '../src/utils/format.ts';

// Family name first, and the email when there is no name at all.
assert.equal(displayName({ firstName: 'Nam', lastName: 'Nguyễn Văn', email: 'a@b.c' }), 'Nguyễn Văn Nam');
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

console.log('format: ok');
