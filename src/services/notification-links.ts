import { router } from 'expo-router';

import { getIntake, markNotificationRead } from '@/services/api';
import { refreshUnread } from '@/services/unread';
import { notificationTarget, type NotificationTarget } from '@/utils/notifications';

/**
 * Opens the screen a notification points at, or the inbox when it cannot tell. The screen reads
 * its own data again and checks the user's role, so nothing in the push is trusted.
 */
let opening = false;
let emergencyVisit = 0;

export async function openNotification(target: NotificationTarget) {
  if (target.kind === 'emergencyAlert') {
    emergencyVisit++;
    router.navigate({ pathname: '/elder/[id]/device-alerts/[alertId]', params: { id: target.elderId, alertId: target.alertId } });
    return;
  }
  // A double tap must not stack two detail screens while the intake lookup is pending.
  if (opening) return;
  opening = true;
  try {
    await open(target, emergencyVisit);
  } finally {
    opening = false;
  }
}

async function open(target: Exclude<NotificationTarget, { kind: 'emergencyAlert' }>, visit: number) {
  if (target.kind === 'appointment') {
    router.push({
      pathname: '/elder/[id]/appointments/[appointmentId]',
      params: { id: target.elderId, appointmentId: target.appointmentId },
    });
    return;
  }
  if (target.kind === 'intake') {
    try {
      // The app has no screen for one dose; the medication's detail shows its history.
      const intake = await getIntake(target.intakeId);
      if (visit !== emergencyVisit) return;
      router.push({
        pathname: '/elder/[id]/medications/[medicationId]',
        params: { id: intake.elderProfileId, medicationId: intake.medicationId },
      });
      return;
    } catch {
      // Gone or not allowed: the inbox still lists it.
    }
  }
  if (visit !== emergencyVisit) return;
  // navigate, not push: no second inbox on top of an open one.
  router.navigate('/notifications');
}

/** A tapped push or in-app banner: marks it read, then opens its screen. */
export function openFromPush(data: Record<string, unknown> | undefined) {
  const id = data?.notificationId;
  if (typeof id === 'string' && id) markNotificationRead(id).then(refreshUnread, () => {});
  openNotification(notificationTarget(data));
}
