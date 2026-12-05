import assert from 'node:assert/strict';
import { buildWearableBody, validateWearableForm, wearableFieldErrors } from '../src/utils/wearable-form.ts';

const draft = { displayName: ' Vòng của bà ', hardwareUid: ' a1:b2:c3:d4:e5:f6 ', firmwareVersion: ' ' };
assert.deepEqual(validateWearableForm(draft), {});
assert.deepEqual(buildWearableBody(draft), { displayName: 'Vòng của bà', hardwareUid: 'A1B2C3D4E5F6' });
assert.equal(buildWearableBody({ ...draft, firmwareVersion: ' 1.0 ' }).firmwareVersion, '1.0');
for (const hardwareUid of ['-', '::::::::::::', '12345678901', 'A'.repeat(65), 'A1B2C3D4E5GG']) {
  assert.ok(validateWearableForm({ ...draft, hardwareUid }).hardwareUid);
}
assert.deepEqual(validateWearableForm({ ...draft, hardwareUid: 'a'.repeat(64), displayName: 'a'.repeat(100), firmwareVersion: 'a'.repeat(50) }), {});
assert.ok(validateWearableForm({ ...draft, displayName: ' ' }).displayName);
assert.ok(validateWearableForm({ ...draft, displayName: 'a'.repeat(101) }).displayName);
assert.ok(validateWearableForm({ ...draft, firmwareVersion: 'a'.repeat(51) }).firmwareVersion);
assert.ok(wearableFieldErrors({ code: 'WEARABLE_HARDWARE_UID_CONFLICT', errors: [] }).hardwareUid);
console.log('wearable-form: normalized UID, field limits and conflicts passed');
