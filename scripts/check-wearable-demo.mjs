import assert from 'node:assert/strict';

import { applyDemoAction, createDemoData, validateWearable } from '../src/utils/wearable-demo.ts';

const now = Date.parse('2026-12-05T10:00:00+07:00');
const initial = createDemoData(now);
const draft = { name: '  Vòng của bà  ', code: '  elca-101  ' };
const add = { type: 'register', draft, at: now };
assert.deepEqual(Object.keys(validateWearable({ name: ' ', code: 'ELCA/101' }, initial.devices)), ['name', 'code']);

const registered = applyDemoAction(initial, add);
const device = registered.devices.find(({ code }) => code === 'ELCA-101');
assert.equal(device.name, 'Vòng của bà');
assert.equal(device.status, 'ACTIVE');
assert.ok(device.token.startsWith('DEMO-'));
assert.ok(validateWearable(draft, registered.devices).code);
assert.equal(applyDemoAction(registered, add), registered);
assert.equal(createDemoData(now).devices.some(({ code }) => code === device.code), false);

const rotate = { type: 'device', code: device.code, action: 'rotate' };
const rotated = applyDemoAction(registered, rotate);
assert.notEqual(rotated.devices[0].token, device.token);
const paused = applyDemoAction(rotated, { ...rotate, action: 'pause' });
assert.equal(paused.devices[0].status, 'PAUSED');
assert.equal(applyDemoAction(paused, { ...rotate, action: 'pause' }), paused);
const revoked = applyDemoAction(paused, { ...rotate, action: 'revoke' });
assert.equal(revoked.devices[0].status, 'REVOKED');
assert.equal(revoked.devices[0].token, null);
assert.equal(applyDemoAction(revoked, rotate), revoked);
assert.equal(applyDemoAction(revoked, add), revoked);

const sos = initial.alerts.find(({ kind }) => kind === 'SOS');
const fall = initial.alerts.find(({ kind }) => kind === 'FALL');
const resolve = { type: 'alert', id: sos.id, status: 'RESOLVED', at: now + 1000 };
assert.equal(applyDemoAction(initial, resolve), initial);
const received = applyDemoAction(initial, { ...resolve, status: 'ACKNOWLEDGED', at: now });
assert.equal(received.alerts.find(({ id }) => id === sos.id).status, 'ACKNOWLEDGED');
const resolved = applyDemoAction(received, resolve);
assert.equal(resolved.alerts.find(({ id }) => id === sos.id).updatedAt, now + 1000);
assert.equal(applyDemoAction(resolved, { ...resolve, status: 'FALSE_ALARM' }), resolved);
const dismissed = applyDemoAction(resolved, { ...resolve, id: fall.id, status: 'FALSE_ALARM' });
assert.equal(dismissed.alerts.find(({ id }) => id === fall.id).status, 'FALSE_ALARM');
assert.equal(applyDemoAction(dismissed, { ...resolve, id: fall.id, status: 'ACKNOWLEDGED' }), dismissed);

console.log('wearable-demo: registration, token, revocation and alert transitions passed');
