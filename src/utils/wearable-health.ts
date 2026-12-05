import type { HealthMeasurement } from '@/services/api';
import type { ApiError } from '@/utils/api-request';

const DAY_MS = 86_400_000;
const RANGE_MS = { '24h': DAY_MS, '7d': 7 * DAY_MS, '30d': 30 * DAY_MS };
export type WearablePeriod = keyof typeof RANGE_MS;
export type WearableMetric = 'heart' | 'oxygen';

export function historyRange(period: WearablePeriod, now: number) {
  return { from: new Date(now - RANGE_MS[period]).toISOString(), to: new Date(now).toISOString() };
}

export function orderMeasurements<T extends Pick<HealthMeasurement, 'measurementId' | 'measuredAt'>>(rows: readonly T[]) {
  return [...new Map(rows.map((row) => [row.measurementId, row])).values()]
    .sort((a, b) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt) || a.measurementId.localeCompare(b.measurementId));
}

export const isMissingMeasurement = ({ status, code }: Pick<ApiError, 'status' | 'code'>) =>
  status === 404 && code === 'HEALTH_MEASUREMENT_NOT_FOUND';

export function wearableReading(measurement: HealthMeasurement, metric: WearableMetric) {
  return { at: Date.parse(measurement.measuredAt), values: [metric === 'heart' ? measurement.heartRateBpm : measurement.spo2Percent] };
}
