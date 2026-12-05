import type { ElderRole, EmergencyAlertStatus } from '@/services/api';

export type EmergencyAction = 'acknowledge' | 'resolve' | 'dismiss';

export function alertActions(status: EmergencyAlertStatus, role: ElderRole): EmergencyAction[] {
  if (role === 'VIEWER') return [];
  if (status === 'ACTIVE') return ['acknowledge', 'resolve', 'dismiss'];
  if (status === 'ACKNOWLEDGED') return ['resolve', 'dismiss'];
  return [];
}

export function validateAlertNote(action: EmergencyAction, input: string) {
  const note = input.trim();
  if (action === 'dismiss' && !note) return 'Nhập lý do báo nhầm.';
  if (note.length > 1000) return 'Nội dung tối đa 1.000 ký tự.';
}

export function buildResolveBody(input: string): { resolutionNote?: string } {
  const resolutionNote = input.trim();
  return resolutionNote ? { resolutionNote } : {};
}

export const buildDismissBody = (input: string) => ({ reason: input.trim() });
