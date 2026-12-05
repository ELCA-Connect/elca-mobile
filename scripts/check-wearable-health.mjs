import assert from 'node:assert/strict';
import { historyRange, orderMeasurements, isMissingMeasurement } from '../src/utils/wearable-health.ts';

const now = Date.parse('2026-12-05T07:05:00+07:00');
for (const [period, from] of [['24h', '2026-12-04T00:05:00.000Z'], ['7d', '2026-11-28T00:05:00.000Z'], ['30d', '2026-11-05T00:05:00.000Z']]) {
  assert.deepEqual(historyRange(period, now), { from, to: '2026-12-05T00:05:00.000Z' });
}
const sample = (measurementId, measuredAt) => ({ measurementId, measuredAt });
const newer = sample('b', '2026-12-05T00:04:00Z');
const older = sample('a', '2026-12-04T23:59:00Z');
assert.deepEqual(orderMeasurements([newer, older, newer]), [older, newer]);
assert.equal(isMissingMeasurement({ status: 404, code: 'HEALTH_MEASUREMENT_NOT_FOUND' }), true);
assert.equal(isMissingMeasurement({ status: 404, code: 'ELDER_PROFILE_NOT_FOUND' }), false);
assert.equal(isMissingMeasurement({ status: 500, code: 'HEALTH_MEASUREMENT_NOT_FOUND' }), false);
console.log('wearable-health: UTC windows, unique measuredAt order and empty response passed');
