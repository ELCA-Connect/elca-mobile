import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  onRegistered,
  register,
  unregister,
} from '@react-native-firebase/messaging';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

import { registerPushSubscription, removePushSubscription } from '@/services/api';
import { signOut } from '@/services/session';

// Firebase Cloud Messaging on Android, following the notification guide, sections 4, 5 and 12:
// the device registers its Firebase Installation ID (FID) with the backend, which sends the pushes.
// iOS has no Firebase app yet (no GoogleService-Info.plist), so every call below is Android only.

export const pushSupported = Platform.OS === 'android';

/** 'blocked': the user chose not to be asked again, so only Settings can change it. */
export type PushPermission = 'granted' | 'denied' | 'blocked';

/** The parts of a RemoteMessage the app reads. */
export type PushMessage = {
  notification?: { title?: string; body?: string };
  data?: Record<string, string | object>;
};

type PushHandlers = {
  onForeground: (message: PushMessage) => void;
  onOpen: (data: PushMessage['data']) => void;
};

const DEVICE_ID_KEY = 'elca_device_id';

/** A UUID made once per install and kept in SecureStore. Never a hardware id. */
export async function getOrCreateDeviceId(): Promise<string> {
  const stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (stored) return stored;
  const created = Crypto.randomUUID();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
  return created;
}

// Android 13 (API 33) added the runtime permission; older versions always allow notifications.
const asks = () => Number(Platform.Version) >= 33;
const POST = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;

export async function getPermission(): Promise<PushPermission> {
  if (!asks()) return 'granted';
  return (await PermissionsAndroid.check(POST)) ? 'granted' : 'denied';
}

/** Opens the system dialog. */
export async function requestPermission(): Promise<PushPermission> {
  if (!asks()) return 'granted';
  const result = await PermissionsAndroid.request(POST);
  if (result === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
  return result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'denied';
}

export const openSettings = () => Linking.openSettings();

async function sendFid(fid: string) {
  await registerPushSubscription({
    firebaseInstallationId: fid.trim(),
    deviceId: await getOrCreateDeviceId(),
    deviceName: Device.modelName ?? undefined,
    platform: 'ANDROID',
    appVersion: Constants.expoConfig?.version,
  });
}

/** Registers this device with FCM when the permission allows; onRegistered then sends the FID. */
export async function enablePush() {
  if (!pushSupported) return;
  if ((await getPermission()) !== 'granted') return;
  await register(getMessaging());
}

// A push that launched the app is opened once per run, even if the user signs out and in again.
let launchChecked = false;

/** A push that launched the app while signed out is ignored: call this once the session is known to be signed out. */
export function skipLaunchNotification() {
  launchChecked = true;
}

/**
 * Keeps this device registered and listens for pushes. Call once signed in; the returned
 * function stops listening. A failed registration stays silent: the next launch tries again.
 */
export function startPush({ onForeground, onOpen }: PushHandlers) {
  if (!pushSupported) return () => {};
  const messaging = getMessaging();
  const stops = [
    onRegistered(messaging, (fid) => {
      console.log('[FCM] Registered FID:', fid);

      sendFid(fid)
        .then(() => {
          console.log('[FCM] FID sent to backend successfully');
        })
        .catch((error) => {
          console.error('[FCM] Failed to send FID:', error);
        });
    }),

    onMessage(messaging, (message) => {
      console.log(
        '🔥 [FCM RECEIVED - FOREGROUND]',
        JSON.stringify(message, null, 2)
      );

      onForeground(message);
    }),

    onNotificationOpenedApp(messaging, (message) => {
      console.log(
        '[FCM OPENED - BACKGROUND]',
        JSON.stringify(message.data, null, 2)
      );

      onOpen(message.data);
    }),
  ];
  if (!launchChecked) {
    launchChecked = true;
    getInitialNotification(messaging).then((message) => {
      if (message) onOpen(message.data);
    }, () => {});
  }
  enablePush()
    .then(() => {
      console.log('[FCM] enablePush completed');
    })
    .catch((error) => {
      console.error('[FCM] enablePush failed:', error);
    });
  return () => stops.forEach((stop) => stop());
}

const STEP_MS = 5000;

/** Resolves when `promise` settles or after `ms`, whichever comes first; never rejects. */
function capped(promise: Promise<unknown>, ms: number) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))]).catch(() => {});
}

/**
 * Sign-out from a button: stops this device's pushes while the access token still works, then
 * signs out (guide, section 12.3). Each step is best effort and capped, so sign-out never hangs.
 * ponytail: a session that expires on its own signs out without this, so the device may still get
 * the old account's pushes until the next sign-in moves the FID; call unregister() there if needed.
 */
export async function signOutWithPush() {
  if (pushSupported) {
    await capped(getOrCreateDeviceId().then(removePushSubscription), STEP_MS);
    await capped(Promise.resolve().then(() => unregister(getMessaging())), STEP_MS);
  }
  await signOut();
}
