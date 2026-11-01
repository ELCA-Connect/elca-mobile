// The web build has no Firebase messaging: no permission, no registration, no pushes.
// The inbox and the bell still work. Same exports as push.ts; the types are repeated because on
// web `@/services/push` resolves to this very file.

export type PushPermission = 'granted' | 'denied' | 'blocked';
export type PushMessage = {
  notification?: { title?: string; body?: string };
  data?: Record<string, string | object>;
};

export const pushSupported = false;
export const getPermission = async (): Promise<PushPermission> => 'denied';
export const requestPermission = getPermission;
export const openSettings = async () => {};
export const enablePush = async () => {};
export const startPush = () => () => {};
export const skipLaunchNotification = () => {};
export { signOut as signOutWithPush } from '@/services/session';
