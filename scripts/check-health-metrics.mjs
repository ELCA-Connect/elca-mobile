import assert from 'node:assert/strict';

import { HEALTH_METRICS, historyAt, nextReadingAt, readingAt } from '../src/utils/health-metrics.ts';

const day = 86_400_000;
const now = Date.parse('2026-12-04T00:00:00+07:00');
const durations = { '24h': day, '7d': 7 * day, '30d': 30 * day, '90d': 90 * day };
const fixtures = [
  ['heart', 3000, 'bpm', ['24h', '7d', '30d'], 3],
  ['oxygen', 5000, '%', ['24h', '7d', '30d'], 1],
  ['pressure', 15000, 'mmHg', ['7d', '30d', '90d'], 3],
  ['glucose', 30000, 'mg/dL', ['7d', '30d', '90d'], 3],
];

for (const [id, interval, unit, periods, maxStep] of fixtures) {
  assert.equal(HEALTH_METRICS[id].unit, unit);
  assert.deepEqual(HEALTH_METRICS[id].periods, periods);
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
  for (const period of periods) {
    for (const time of [now + 1, now + 90 * day + 1234]) {
      const points = historyAt('elder-a', id, period, time);
      assert.ok(points.length > 1 && points.length <= 120);
      assert.ok(points[0].at >= time - durations[period] && points[0].at < time - durations[period] + interval);
      assert.ok(points.every((point, index) => point.at % interval === 0 && point.at <= time &&
        (index === 0 || point.at > points[index - 1].at)));
      assert.deepEqual(points.at(-1), readingAt('elder-a', id, time));
    }
  }
}

console.log('health-metrics: four sample streams and 12 history combinations passed');
