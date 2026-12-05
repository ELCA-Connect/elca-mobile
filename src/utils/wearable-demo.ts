export type DeviceStatus = 'ACTIVE' | 'PAUSED' | 'REVOKED';
export type DeviceAction = 'rotate' | 'pause' | 'revoke';
export type DeviceDraft = { name: string; code: string };
export type DemoDevice = DeviceDraft & {
  status: DeviceStatus;
  registeredAt: number;
  token: string | null;
  tokenVersion: number;
};

export type AlertStatus = 'NEW' | 'ACKNOWLEDGED' | 'RESOLVED' | 'FALSE_ALARM';
export type DemoAlert = {
  id: string;
  kind: 'SOS' | 'FALL';
  deviceCode: string;
  occurredAt: number;
  updatedAt?: number;
  status: AlertStatus;
};

export type DemoData = { devices: DemoDevice[]; alerts: DemoAlert[] };
export type DemoAction =
  | { type: 'register'; draft: DeviceDraft; at: number }
  | { type: 'device'; code: string; action: DeviceAction }
  | { type: 'alert'; id: string; status: AlertStatus; at: number };

export const ALERT_TRANSITIONS: Record<AlertStatus, readonly AlertStatus[]> = {
  NEW: ['ACKNOWLEDGED', 'FALSE_ALARM'],
  ACKNOWLEDGED: ['RESOLVED', 'FALSE_ALARM'],
  RESOLVED: [],
  FALSE_ALARM: [],
};

export const DEVICE_ACTIONS: Record<DeviceStatus, readonly DeviceAction[]> = {
  ACTIVE: ['rotate', 'pause', 'revoke'],
  PAUSED: ['rotate', 'revoke'],
  REVOKED: [],
};

function demoToken(code: string, version: number) {
  return `DEMO-${code}-${version}`;
}

function createDevice({ code, name }: DeviceDraft, at: number): DemoDevice {
  return { code, name, registeredAt: at, status: 'ACTIVE', token: demoToken(code, 1), tokenVersion: 1 };
}

export function createDemoData(now: number): DemoData {
  const deviceCode = 'ELCA-001';
  return {
    devices: [createDevice({ code: deviceCode, name: 'Vòng tay mẫu' }, now - 86_400_000)],
    alerts: [
      { id: 'sos', kind: 'SOS', deviceCode, status: 'NEW', occurredAt: now - 5 * 60_000 },
      { id: 'fall', kind: 'FALL', deviceCode, status: 'NEW', occurredAt: now - 25 * 60_000 },
    ],
  };
}

export function normalizeDeviceCode(code: string) {
  return code.trim().toUpperCase();
}

export function validateWearable(draft: DeviceDraft, devices: readonly DemoDevice[]) {
  const errors: Partial<Record<keyof DeviceDraft, string>> = {};
  const name = draft.name.trim();
  const code = normalizeDeviceCode(draft.code);
  if (!name) errors.name = 'Nhập tên vòng tay.';
  else if (name.length > 80) errors.name = 'Tên vòng tay tối đa 80 ký tự.';
  if (!code) errors.code = 'Nhập mã thiết bị.';
  else if (!/^[A-Z0-9][A-Z0-9-]{0,31}$/.test(code)) errors.code = 'Dùng tối đa 32 chữ cái, chữ số hoặc dấu gạch ngang.';
  else if (devices.some((device) => device.code === code)) errors.code = 'Mã thiết bị đã có trong hồ sơ này.';
  return errors;
}

export function applyDemoAction(data: DemoData, action: DemoAction): DemoData {
  switch (action.type) {
    case 'register': {
      const { draft, at } = action;
      const errors = validateWearable(draft, data.devices);
      if (errors.name || errors.code) return data;
      const device = createDevice({ name: draft.name.trim(), code: normalizeDeviceCode(draft.code) }, at);
      return { ...data, devices: [device, ...data.devices] };
    }
    case 'device': {
      const device = data.devices.find(({ code }) => code === action.code);
      if (!device || !DEVICE_ACTIONS[device.status].includes(action.action)) return data;
      const updated = updateDevice(device, action.action);
      return { ...data, devices: data.devices.map((item) => item === device ? updated : item) };
    }
    case 'alert': {
      const alert = data.alerts.find(({ id }) => id === action.id);
      if (!alert || !ALERT_TRANSITIONS[alert.status].includes(action.status)) return data;
      const updated = { ...alert, status: action.status, updatedAt: action.at };
      return { ...data, alerts: data.alerts.map((item) => item === alert ? updated : item) };
    }
  }
}

function updateDevice(device: DemoDevice, action: DeviceAction): DemoDevice {
  switch (action) {
    case 'rotate': {
      const tokenVersion = device.tokenVersion + 1;
      return { ...device, tokenVersion, token: demoToken(device.code, tokenVersion) };
    }
    case 'pause':
      return { ...device, status: 'PAUSED' };
    case 'revoke':
      return { ...device, status: 'REVOKED', token: null };
  }
}
