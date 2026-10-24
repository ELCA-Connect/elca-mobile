import assert from 'node:assert/strict';

import {
  bmi,
  choiceLabel,
  ELDER_SECTIONS,
  elderBody,
  elderServerErrors,
  elderValues,
  filledCount,
  inviteBody,
  maskDate,
  memberBody,
  parseDate,
  validateElder,
  validateInvite,
  validateMember,
} from '../src/utils/elder-form.ts';

const today = new Date(2026, 9, 13);

// The mask keeps digits only and adds the slashes.
assert.equal(maskDate('0'), '0');
assert.equal(maskDate('0203'), '02/03');
assert.equal(maskDate('02031958'), '02/03/1958');
assert.equal(maskDate('02/03/19589'), '02/03/1958');
assert.equal(maskDate('ab'), '');

// Real days only, 1900 or later, not after today.
assert.equal(parseDate('02/03/1958', today), '1958-03-02');
assert.equal(parseDate('29/02/1960', today), '1960-02-29');
assert.equal(parseDate('29/02/1958', today), undefined);
assert.equal(parseDate('31/04/1958', today), undefined);
assert.equal(parseDate('02/13/1958', today), undefined);
assert.equal(parseDate('2/3/1958', today), undefined);
assert.equal(parseDate('01/01/1899', today), undefined);
assert.equal(parseDate('13/10/2026', today), '2026-10-13');
assert.equal(parseDate('14/10/2026', today), undefined);

const empty = elderValues();
assert.equal(Object.keys(empty).length, 21);
assert.ok(Object.values(empty).every((value) => value === ''));

// A new profile needs only the name.
assert.deepEqual(validateElder(empty, undefined, today), { fullName: 'Nhập họ và tên.' });
assert.deepEqual(validateElder({ ...empty, fullName: 'Trần Thị Lan' }, undefined, today), {});

const filled = {
  ...empty,
  fullName: '  Trần Thị Lan ',
  dateOfBirth: '02/03/1958',
  gender: 'Nữ',
  phoneNumber: '091 234 5678',
  heightCm: '152',
  weightKg: '48,5',
  mobilityLevel: 'NEEDS_ASSISTANCE',
  creatorRelationshipType: 'Con trai',
};
assert.deepEqual(validateElder(filled, undefined, today), {});
assert.deepEqual(elderBody(filled, undefined, today), {
  fullName: 'Trần Thị Lan',
  dateOfBirth: '1958-03-02',
  gender: 'Nữ',
  phoneNumber: '0912345678',
  heightCm: 152,
  weightKg: 48.5,
  mobilityLevel: 'NEEDS_ASSISTANCE',
  creatorRelationshipType: 'Con trai',
});

// Each kind of field rejects what the backend would reject.
const bad = validateElder(
  {
    ...filled,
    dateOfBirth: '31/02/1958',
    phoneNumber: '12345',
    heightCm: '301',
    weightKg: 'nặng',
    address: 'a'.repeat(1001),
  },
  undefined,
  today,
);
assert.deepEqual(Object.keys(bad).sort(), ['address', 'dateOfBirth', 'heightCm', 'phoneNumber', 'weightKg']);

// Editing: the saved profile round-trips to the same text, and nothing changed sends nothing.
const saved = {
  fullName: 'Trần Thị Lan',
  dateOfBirth: '1958-03-02',
  gender: 'Nữ',
  phoneNumber: '0912345678',
  address: '12 Nguyễn Trãi',
  heightCm: 152,
  weightKg: 48.5,
  mobilityLevel: 'NEEDS_ASSISTANCE',
  allergies: null,
};
const loaded = elderValues(saved);
assert.equal(loaded.dateOfBirth, '02/03/1958');
assert.equal(loaded.weightKg, '48.5');
assert.equal(loaded.allergies, '');
assert.deepEqual(validateElder(loaded, saved, today), {});
assert.deepEqual(elderBody(loaded, saved, today), {});

// Only changes are sent; emptied text is sent as '' to clear it; the create-only field never is.
assert.deepEqual(
  elderBody(
    { ...loaded, weightKg: '50', address: '', allergies: 'Penicillin', creatorRelationshipType: 'Con' },
    saved,
    today,
  ),
  { weightKg: 50, address: '', allergies: 'Penicillin' },
);
// A saved date or number cannot be emptied.
assert.deepEqual(Object.keys(validateElder({ ...loaded, dateOfBirth: '', heightCm: '' }, saved, today)).sort(), [
  'dateOfBirth',
  'heightCm',
]);

assert.deepEqual(
  elderServerErrors([
    { field: 'fullName', message: 'x' },
    { field: 'version', message: 'y' },
  ]),
  { fullName: 'x' },
);

// Invite form.
const invite = { email: ' mai@email.com ', memberRole: 'VIEWER', relationshipType: ' Chị gái ' };
assert.deepEqual(validateInvite(invite), {});
assert.deepEqual(inviteBody(invite), {
  email: 'mai@email.com',
  memberRole: 'VIEWER',
  relationshipType: 'Chị gái',
});
assert.deepEqual(inviteBody({ ...invite, relationshipType: ' ' }), {
  email: 'mai@email.com',
  memberRole: 'VIEWER',
});
assert.ok(validateInvite({ ...invite, email: '' }).email);
assert.ok(validateInvite({ ...invite, email: 'mai@email' }).email);
assert.ok(validateInvite({ ...invite, relationshipType: 'a'.repeat(51) }).relationshipType);

// Filled count, choice labels and BMI (WHO bands).
const basics = ELDER_SECTIONS[0].fields;
assert.equal(filledCount(empty, basics), 0);
assert.equal(filledCount({ ...empty, fullName: 'Lan', address: '  ', gender: 'Nữ' }, basics), 2);
assert.equal(choiceLabel('mobilityLevel', 'NEEDS_ASSISTANCE'), 'Cần hỗ trợ');
assert.equal(choiceLabel('mobilityLevel', 'UNKNOWN'), 'UNKNOWN');
assert.deepEqual(bmi(155, 52), { value: 21.6, label: 'Bình thường', normal: true });
assert.deepEqual(bmi('155', '52,5'), { value: 21.9, label: 'Bình thường', normal: true });
assert.equal(bmi(160, 47).label, 'Thiếu cân');
// The band follows the rounded value on screen: 24,9 is normal, 25,0 is not.
assert.equal(bmi(160, 63.7).label, 'Bình thường');
assert.equal(bmi(160, 64).label, 'Thừa cân');
assert.equal(bmi(160, 77).label, 'Béo phì');
assert.equal(bmi(null, 52), undefined);
assert.equal(bmi('', '52'), undefined);
assert.equal(bmi(0, 52), undefined);

// Member permissions form.
const member = { memberRole: 'VIEWER', relationshipType: 'Con gái' };
assert.equal(memberBody({ memberRole: 'VIEWER', relationshipType: ' Con gái ' }, member), undefined);
assert.deepEqual(memberBody({ memberRole: 'EDITOR', relationshipType: 'Con gái' }, member), {
  memberRole: 'EDITOR',
});
assert.deepEqual(memberBody({ memberRole: 'VIEWER', relationshipType: '' }, member), {
  memberRole: 'VIEWER',
  relationshipType: '',
});
assert.equal(memberBody({ memberRole: 'VIEWER', relationshipType: '' }, { ...member, relationshipType: null }), undefined);
assert.deepEqual(validateMember(member), {});
assert.ok(validateMember({ ...member, relationshipType: 'a'.repeat(51) }).relationshipType);

console.log('elder-form: ok');
