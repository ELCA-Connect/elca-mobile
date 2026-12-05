import type { ApiError } from '@/utils/api-request';

export type WearableValues = { displayName: string; hardwareUid: string; firmwareVersion: string };
export type WearableBody = Omit<WearableValues, 'firmwareVersion'> & { firmwareVersion?: string };
type Fields = Partial<Record<keyof WearableValues, string>>;

export function buildWearableBody(values: WearableValues): WearableBody {
  const firmwareVersion = values.firmwareVersion.trim();
  return {
    displayName: values.displayName.trim(),
    hardwareUid: values.hardwareUid.trim().replace(/[:-]/g, '').toUpperCase(),
    ...(firmwareVersion ? { firmwareVersion } : {}),
  };
}

export function validateWearableForm(values: WearableValues): Fields {
  const body = buildWearableBody(values);
  const fields: Fields = {};
  if (!body.displayName || body.displayName.length > 100) fields.displayName = 'Nhập tên vòng tay từ 1 đến 100 ký tự.';
  if (!/^[\dA-Fa-f:-]{12,64}$/.test(values.hardwareUid.trim()) || !/^[\dA-F]{12,64}$/.test(body.hardwareUid)) {
    fields.hardwareUid = 'Nhập mã phần cứng gồm 12–64 ký tự hex. Có thể dùng dấu : hoặc - để phân tách.';
  }
  if (body.firmwareVersion && body.firmwareVersion.length > 50) fields.firmwareVersion = 'Phiên bản firmware tối đa 50 ký tự.';
  return fields;
}

export function wearableFieldErrors(error: Pick<ApiError, 'code' | 'errors'>): Fields {
  if (error.code === 'WEARABLE_HARDWARE_UID_CONFLICT') return { hardwareUid: 'Mã phần cứng này đã được đăng ký.' };
  const messages = {
    displayName: 'Nhập tên vòng tay từ 1 đến 100 ký tự.',
    hardwareUid: 'Kiểm tra lại mã phần cứng của vòng tay.',
    firmwareVersion: 'Kiểm tra lại phiên bản firmware.',
  };
  const fields: Fields = {};
  for (const key of Object.keys(messages) as (keyof WearableValues)[]) {
    if (error.errors.some(({ field }) => field === key)) fields[key] = messages[key];
  }
  return fields;
}
