import assert from 'node:assert/strict';
import { alertActions, buildDismissBody, buildResolveBody, validateAlertNote } from '../src/utils/emergency-alerts.ts';

assert.deepEqual(alertActions('ACTIVE', 'OWNER'), ['acknowledge', 'resolve', 'dismiss']);
assert.deepEqual(alertActions('ACKNOWLEDGED', 'EDITOR'), ['resolve', 'dismiss']);
assert.deepEqual(alertActions('ACTIVE', 'VIEWER'), []);
assert.deepEqual(alertActions('RESOLVED', 'OWNER'), []);
assert.deepEqual(alertActions('DISMISSED', 'EDITOR'), []);
assert.deepEqual(buildResolveBody('  '), {});
assert.deepEqual(buildResolveBody(' Đã kiểm tra '), { resolutionNote: 'Đã kiểm tra' });
assert.deepEqual(buildDismissBody(' Vòng tay rơi '), { reason: 'Vòng tay rơi' });
assert.ok(validateAlertNote('dismiss', '  '));
assert.ok(validateAlertNote('resolve', 'a'.repeat(1001)));
assert.equal(validateAlertNote('dismiss', 'a'.repeat(1000)), undefined);
console.log('emergency-alerts: role, transitions and closing bodies passed');
