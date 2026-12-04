export const HEALTH_METRICS = {
  heart: { intervalMs: 3000, unit: 'bpm', baseline: [76], swing: 2.4 },
  oxygen: { intervalMs: 5000, unit: '%', baseline: [98], swing: 0.75 },
  pressure: { intervalMs: 15000, unit: 'mmHg', baseline: [120, 80], swing: 2.6 },
  glucose: { intervalMs: 30000, unit: 'mg/dL', baseline: [104], swing: 2.6 },
} as const;

export type MetricId = keyof typeof HEALTH_METRICS;
export type MetricReading = { at: number; values: readonly number[] };

function sampleSlot(nowMs: number, intervalMs: number) {
  return Math.floor(nowMs / intervalMs);
}

export function nextReadingAt(nowMs: number) {
  return Math.min(...Object.values(HEALTH_METRICS).map(({ intervalMs }) =>
    (sampleSlot(nowMs, intervalMs) + 1) * intervalMs));
}

export function readingAt(elderId: string, metricId: MetricId, nowMs: number): MetricReading {
  const { intervalMs, baseline, swing } = HEALTH_METRICS[metricId];
  const slot = sampleSlot(nowMs, intervalMs);
  let seed = 0;
  for (const letter of elderId + ':' + metricId) {
    seed = (Math.imul(31, seed) + (letter.codePointAt(0) ?? 0)) | 0;
  }
  const phase = (seed * 0.61803398875 % 1) * 2 * Math.PI;
  const wave = Math.sin((slot % 9) * 2 * Math.PI / 9 + phase);
  const drift = Math.sin((slot % 39) * 2 * Math.PI / 39 + phase);
  return {
    at: slot * intervalMs,
    values: baseline.map((center, line) =>
      Math.round(center + swing * (line === 0 ? wave : wave * 0.75) + swing * 0.22 * drift)),
  };
}
