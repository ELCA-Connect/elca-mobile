import assert from 'node:assert/strict';

import {
  cleanPhone,
  profileChanges,
  serverErrors,
  validateProfile,
} from '../src/utils/profile-form.ts';

const saved = { lastName: 'Nguyễn Văn', firstName: 'Nam', phoneNumber: '0901234567' };
const blank = { lastName: null, firstName: null, phoneNumber: null };

assert.equal(cleanPhone(' 090 123.45-67 '), '0901234567');
assert.equal(cleanPhone('(+84) 901 234 567'), '+84901234567');

// Valid as saved, and with a +84 number typed with spaces.
assert.deepEqual(validateProfile(saved, saved), {});
assert.deepEqual(validateProfile({ ...saved, phoneNumber: '+84 901 234 567' }, saved), {});

// Names are required and capped at 100 characters.
assert.deepEqual(validateProfile({ ...saved, lastName: '   ', firstName: '' }, saved), {
  lastName: 'Nhập họ của bạn.',
  firstName: 'Nhập tên của bạn.',
});
assert.equal(validateProfile({ ...saved, firstName: 'a'.repeat(100) }, saved).firstName, undefined);
assert.ok(validateProfile({ ...saved, firstName: 'a'.repeat(101) }, saved).firstName);

// Phone: wrong length, wrong prefix and letters are rejected.
for (const phoneNumber of ['090123456', '09012345678', '1901234567', '+85901234567', '09o1234567']) {
  assert.ok(validateProfile({ ...saved, phoneNumber }, saved).phoneNumber, phoneNumber);
}
// An empty phone is fine when none was saved, and an error when one was.
assert.equal(validateProfile({ ...saved, phoneNumber: '' }, blank).phoneNumber, undefined);
assert.ok(validateProfile({ ...saved, phoneNumber: ' ' }, saved).phoneNumber);

// Only what changed is sent, trimmed and cleaned. Nothing changed gives an empty body.
assert.deepEqual(profileChanges(saved, saved), {});
assert.deepEqual(profileChanges({ ...saved, firstName: ' Nam ' }, saved), {});
assert.deepEqual(profileChanges({ ...saved, phoneNumber: '090 123 4567' }, saved), {});
assert.deepEqual(
  profileChanges({ lastName: 'Trần', firstName: ' An ', phoneNumber: '090 999 8888' }, saved),
  { lastName: 'Trần', firstName: 'An', phoneNumber: '0909998888' },
);
assert.deepEqual(profileChanges({ lastName: 'Trần', firstName: 'An', phoneNumber: '' }, blank), {
  lastName: 'Trần',
  firstName: 'An',
});

// Server errors for fields the form does not have are dropped.
assert.deepEqual(
  serverErrors([
    { field: 'phoneNumber', message: 'Số đã được dùng' },
    { field: 'email', message: 'x' },
  ]),
  { phoneNumber: 'Số đã được dùng' },
);

console.log('profile-form: ok');
