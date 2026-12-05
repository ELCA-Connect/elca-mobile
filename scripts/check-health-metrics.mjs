import assert from 'node:assert/strict';

import { HEALTH_METRICS, historyAt, nextReadingAt, readingAt } from '../src/utils/health-metrics.ts';

const now = Date.parse('2026-12-04T00:00:00+07:00');
const fixtures = [
  ['heart', 3000, 'bpm', 3],
  ['oxygen', 5000, '%', 1],
  ['pressure', 15000, 'mmHg', 3],
  ['glucose', 30000, 'mg/dL', 3],
];

for (const [id, interval, unit, maxStep] of fixtures) {
  assert.equal(HEALTH_METRICS[id].unit, unit);
  assert.equal(HEALTH_METRICS[id].intervalMs, interval);
  assert.equal(readingAt('elder-a', id, now - 1).at, now - interval);
  assert.equal(readingAt('elder-a', id, now).at, now);
  assert.equal(nextReadingAt(now - 1), now);
  assert.equal(nextReadingAt(now), now + 3000);
  const trace = (elder) => Array.from({ length: 1 + 120000 / interval }, (_, index) =>
    readingAt(elder, id, now + index * interval).values);
  const values = trace('elder-a');
  assert.deepEqual(values, trace('elder-a'));
  assert.notDeepEqual(values, trace('elder-b'), id);
  assert.ok(new Set(values.map((point) => point.join('/'))).size > 1, id);
  for (const [index, point] of values.entries()) {
    if (id === 'pressure') assert.ok(point.length === 2 && point[0] > point[1]);
    else assert.equal(point.length, 1);
    if (index) point.forEach((value, line) => assert.ok(Math.abs(value - values[index - 1][line]) <= maxStep, id));
  }
}

console.log('health-metrics: four live sample streams passed');

for (const [id, periods] of [
  ['heart', ['24h', '7d', '30d']], ['oxygen', ['24h', '7d', '30d']],
  ['pressure', ['7d', '30d', '90d']], ['glucose', ['7d', '30d', '90d']],
]) {
  assert.deepEqual(HEALTH_METRICS[id].periods, periods);
  for (const period of periods) {
    const points = historyAt('elder-a', id, period, now + 1000);
    assert.ok(points.length > 1 && points.length <= 120);
    assert.ok(points.every(({ at }, index) => index === 0 || at > points[index - 1].at));
    assert.deepEqual(points.at(-1), readingAt('elder-a', id, now + 1000));
    assert.notDeepEqual(points, historyAt('elder-b', id, period, now + 1000));
  }
}

console.log('health-metrics: all 12 history views match the latest readings');
