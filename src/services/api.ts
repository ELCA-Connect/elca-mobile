import { Platform } from 'react-native';

import { backendUrl } from '@/constants/env';
import { getAccessToken, refresh, signOut } from '@/services/session';
import { authorizedFetch, query, unwrap, type ApiInit } from '@/utils/api-request';
import type { AvatarFile } from '@/utils/avatar';
import type { ElderBody, ElderSaved, InviteValues } from '@/utils/elder-form';
import type { Page, PageQuery } from '@/utils/pager';

const session = { getAccessToken, refresh, signOut };

/**
 * Calls the Spring Boot API with the session's bearer token and returns the envelope's `data`.
 * Throws ApiError for an error status, and a plain error when the network fails.
 */
export async function api<T>(path: string, init?: ApiInit) {
  const response = await authorizedFetch(session, fetch, backendUrl + path, init);
  // TEMP debug: remove after diagnosing the appointment PATCH 500.
  if (!response.ok) {
    response
      .clone()
      .text()
      .then((text) =>
        console.warn('[api-debug]', init?.method ?? 'GET', path, response.status, String(init?.body ?? ''), text),
      );
  }
  return unwrap<T>(response);
}

// AppUserResponse in the backend's Swagger (`${backendUrl}/swagger-ui/index.html`). Take request
// bodies and validation rules from the Swagger schemas too.
export type AppUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
  createdAt: string;
  updatedAt: string;
};

const json = (method: 'POST' | 'PUT' | 'PATCH', body: unknown): ApiInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

/**
 * `multipart/form-data` whose `data` part is JSON, for the endpoints that also take a file. Spring
 * reads that part only when it carries its own `application/json` type: React Native sends a
 * `{ string, type }` value as such a part, the web build needs a Blob. A file goes the same way:
 * `{ uri, name, type }` on native, the picker's File on web. No Content-Type header, so fetch adds
 * the boundary.
 */
function multipart(method: 'POST' | 'PATCH', data: unknown, avatar?: AvatarFile): ApiInit {
  const text = JSON.stringify(data);
  const form = new FormData();
  form.append(
    'data',
    Platform.OS === 'web'
      ? new Blob([text], { type: 'application/json' })
      : // Not in React Native's FormData typings, but its native networking reads `string`.
        ({ string: text, type: 'application/json' } as unknown as Blob),
  );
  if (avatar) {
    if (Platform.OS === 'web' && avatar.file) form.append('avatar', avatar.file, avatar.name);
    // Not in React Native's FormData typings either: native networking uploads the file at `uri`.
    else
      form.append('avatar', {
        uri: avatar.uri,
        name: avatar.name,
        type: avatar.type,
      } as unknown as Blob);
  }
  return { method, body: form };
}

export const getMe = () => api<AppUser>('/api/v1/users/me');

/** UpdateProfileRequest: send only the fields that change. Email and password belong to Keycloak. */
export const updateMe = (
  changes: Partial<Record<'firstName' | 'lastName' | 'phoneNumber', string>>,
) =>
  api<AppUser>('/api/v1/users/me', json('PATCH', changes));

export type ElderRole = 'OWNER' | 'EDITOR' | 'VIEWER';

// The fields of ElderProfileResponse the app reads so far.
export type ElderProfile = {
  id: string;
  fullName: string;
  /** YYYY-MM-DD */
  dateOfBirth: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  currentUserRole: ElderRole;
  /** Signed URL, valid for 10 minutes: use the one from the latest response, never store it. */
  avatarUrl: string | null;
};

// ElderProfileMemberResponse.
export type ElderMember = {
  id: string;
  appUserId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  relationshipType: string | null;
  memberRole: ElderRole;
  status: 'ACTIVE' | 'REVOKED';
  version: number;
};

/** Owner or editor: may change the profile and what belongs to it (BR-14, BR-21). */
export const canEdit = (role: ElderRole) => role !== 'VIEWER';

/** Every profile the user can open, as owner, editor or viewer. */
export const getElderProfiles = () => api<ElderProfile[]>('/api/v1/elder-profiles');

export const getElderMembers = (elderProfileId: string) =>
  api<ElderMember[]>(`/api/v1/elder-profiles/${elderProfileId}/members`);

/** ElderProfileResponse in full. `version` goes back with every update (optimistic locking). */
export type ElderProfileDetail = ElderProfile & ElderSaved & { version: number };

export const getElderProfile = (elderProfileId: string) =>
  api<ElderProfileDetail>(`/api/v1/elder-profiles/${elderProfileId}`);

/** The caller becomes the profile's owner. `avatar` is optional (BR-46). */
export const createElderProfile = (body: ElderBody, avatar?: AvatarFile) =>
  api<ElderProfileDetail>('/api/v1/elder-profiles', multipart('POST', body, avatar));

/** Owner or editor only. Fields left out of `body` keep their value, and so does the photo. */
export const updateElderProfile = (
  elderProfileId: string,
  body: ElderBody & { version: number },
  avatar?: AvatarFile,
) =>
  api<ElderProfileDetail>(
    `/api/v1/elder-profiles/${elderProfileId}`,
    multipart('PATCH', body, avatar),
  );

/** Owner only. The invited person must already have an account. */
export const addElderMember = (
  elderProfileId: string,
  body: Pick<InviteValues, 'email' | 'memberRole'> & { relationshipType?: string },
) => api<ElderMember>(`/api/v1/elder-profiles/${elderProfileId}/members`, json('POST', body));

/** Owner only. Soft delete: the profile turns ARCHIVED and leaves everyone's list. */
export const archiveElderProfile = (elderProfileId: string, version: number) =>
  api<void>(`/api/v1/elder-profiles/${elderProfileId}${query({ version })}`, { method: 'DELETE' });

const memberPath = (elderProfileId: string, memberId: string) =>
  `/api/v1/elder-profiles/${elderProfileId}/members/${memberId}`;

/** Owner only. OWNER cannot be granted here. */
export const updateElderMember = (
  elderProfileId: string,
  memberId: string,
  body: { memberRole: 'EDITOR' | 'VIEWER'; relationshipType?: string; version: number },
) => api<ElderMember>(memberPath(elderProfileId, memberId), json('PATCH', body));

/** Owner only, never the owner. The member turns REVOKED and can be invited again. */
export const revokeElderMember = (elderProfileId: string, memberId: string, version: number) =>
  api<void>(memberPath(elderProfileId, memberId) + query({ version }), { method: 'DELETE' });

// Medications, schedules, intakes, appointments, notifications and push subscriptions, from
// docs/design/api/openapi-2026-10-23.json. Fields the backend may leave empty are `| null`.
// Request bodies follow the creation schemas; check the schema limits in a form util first.

/** YYYY-MM-DD */
type LocalDate = string;
/** ISO 8601 date-time with offset. */
type DateTime = string;

const V1 = '/api/v1';
const DELETE: ApiInit = { method: 'DELETE' };

export type MedicationStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

// MedicationResponse.
export type Medication = {
  medicationId: string;
  elderProfileId: string;
  createdByUserId: string;
  name: string;
  strengthValue: number | null;
  strengthUnit: string | null;
  form: string | null;
  purpose: string | null;
  instructions: string | null;
  prescribedBy: string | null;
  notes: string | null;
  status: MedicationStatus;
  createdAt: DateTime;
  updatedAt: DateTime;
  archivedAt: DateTime | null;
};

// MedicationCreationRequest. Only `name` is required.
export type MedicationBody = {
  name: string;
  strengthValue?: number;
  strengthUnit?: string;
  form?: string;
  purpose?: string;
  instructions?: string;
  prescribedBy?: string;
  notes?: string;
};

const medicationsPath = (elderProfileId: string) =>
  `${V1}/elder-profiles/${elderProfileId}/medications`;

export const getMedications = (
  elderProfileId: string,
  params: PageQuery & { status?: MedicationStatus } = {},
) => api<Page<Medication>>(medicationsPath(elderProfileId) + query(params));

export const getMedication = (elderProfileId: string, medicationId: string) =>
  api<Medication>(`${medicationsPath(elderProfileId)}/${medicationId}`);

/** Owner or editor. */
export const createMedication = (elderProfileId: string, body: MedicationBody) =>
  api<Medication>(medicationsPath(elderProfileId), json('POST', body));

/** Send only what changes. `status` toggles ACTIVE and INACTIVE; archiving is the DELETE below. */
export const updateMedication = (
  elderProfileId: string,
  medicationId: string,
  body: Partial<MedicationBody> & { status?: 'ACTIVE' | 'INACTIVE' },
) => api<Medication>(`${medicationsPath(elderProfileId)}/${medicationId}`, json('PATCH', body));

/** Soft delete: the medication becomes ARCHIVED and can be restored. */
export const archiveMedication = (elderProfileId: string, medicationId: string) =>
  api<void>(`${medicationsPath(elderProfileId)}/${medicationId}`, DELETE);

/** Comes back INACTIVE, so its old schedules do not start again by themselves. */
export const restoreMedication = (elderProfileId: string, medicationId: string) =>
  api<Medication>(`${medicationsPath(elderProfileId)}/${medicationId}/restore`, {
    method: 'POST',
  });

export type Weekday =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

// MedicationScheduleResponse.
export type MedicationSchedule = {
  scheduleId: string;
  medicationId: string;
  medicationName: string;
  createdByUserId: string;
  doseAmount: number;
  doseUnit: string;
  /** Sent and returned as HH:mm (measured); the handoff document says HH:mm:ss, the Swagger says neither. */
  scheduledTime: string;
  recurrenceType: 'DAILY' | 'WEEKLY';
  daysOfWeek: Weekday[] | null;
  startDate: LocalDate;
  endDate: LocalDate | null;
  zoneId: string;
  status: MedicationStatus;
  createdAt: DateTime;
  updatedAt: DateTime;
  archivedAt: DateTime | null;
};

// MedicationScheduleCreationRequest. `daysOfWeek` needs at least one day when WEEKLY.
export type ScheduleBody = {
  doseAmount: number;
  doseUnit: string;
  scheduledTime: string;
  recurrenceType: 'DAILY' | 'WEEKLY';
  daysOfWeek?: Weekday[];
  startDate: LocalDate;
  endDate?: LocalDate;
  zoneId?: string;
};

const schedulesPath = (medicationId: string) => `${V1}/medications/${medicationId}/schedules`;

export const getSchedules = (medicationId: string, status?: MedicationStatus) =>
  api<MedicationSchedule[]>(schedulesPath(medicationId) + query({ status }));

export const getSchedule = (medicationId: string, scheduleId: string) =>
  api<MedicationSchedule>(`${schedulesPath(medicationId)}/${scheduleId}`);

export const createSchedule = (medicationId: string, body: ScheduleBody) =>
  api<MedicationSchedule>(schedulesPath(medicationId), json('POST', body));

/** `clearEndDate: true` removes the end date; leaving `endDate` out keeps it. */
export const updateSchedule = (
  medicationId: string,
  scheduleId: string,
  body: Partial<ScheduleBody> & { clearEndDate?: boolean; status?: 'ACTIVE' | 'INACTIVE' },
) => api<MedicationSchedule>(`${schedulesPath(medicationId)}/${scheduleId}`, json('PATCH', body));

export const archiveSchedule = (medicationId: string, scheduleId: string) =>
  api<void>(`${schedulesPath(medicationId)}/${scheduleId}`, DELETE);

export type IntakeStatus = 'PENDING' | 'TAKEN' | 'MISSED' | 'SKIPPED' | 'CANCELLED';

// MedicationIntakeResponse: one planned dose.
export type MedicationIntake = {
  intakeId: string;
  scheduleId: string;
  medicationId: string;
  medicationName: string;
  elderProfileId: string;
  scheduledAt: DateTime;
  zoneId: string;
  doseAmount: number;
  doseUnit: string;
  status: IntakeStatus;
  takenAt: DateTime | null;
  resolvedAt: DateTime | null;
  resolvedByUserId: string | null;
  resolutionSource: 'FAMILY_MEMBER' | 'DEVICE' | 'SYSTEM' | null;
  notes: string | null;
  createdAt: DateTime;
  updatedAt: DateTime;
};

/** One medication's doses. There is no per-elder or per-day query yet (BE-01). */
export const getIntakes = (
  medicationId: string,
  params: PageQuery & { status?: IntakeStatus } = {},
) => api<Page<MedicationIntake>>(`${V1}/medication-intakes${query({ medicationId, ...params })}`);

export const getIntake = (intakeId: string) =>
  api<MedicationIntake>(`${V1}/medication-intakes/${intakeId}`);

/** PENDING, or MISSED when taken late. Notes are up to 1000 characters. */
export const markIntakeTaken = (
  intakeId: string,
  body: { takenAt?: DateTime; notes?: string } = {},
) => api<MedicationIntake>(`${V1}/medication-intakes/${intakeId}/taken`, json('POST', body));

export const skipIntake = (intakeId: string, body: { notes?: string } = {}) =>
  api<MedicationIntake>(`${V1}/medication-intakes/${intakeId}/skip`, json('POST', body));

export type AppointmentStatus = 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';

// MedicalAppointmentResponse.
export type Appointment = {
  appointmentId: string;
  elderProfileId: string;
  createdByUserId: string;
  title: string;
  appointmentType: string | null;
  reason: string | null;
  doctorName: string | null;
  specialty: string | null;
  facilityName: string | null;
  facilityAddress: string | null;
  facilityPhone: string | null;
  appointmentAt: DateTime;
  zoneId: string;
  estimatedDurationMinutes: number | null;
  notes: string | null;
  status: AppointmentStatus;
  completedAt: DateTime | null;
  cancelledAt: DateTime | null;
  cancellationReason: string | null;
  createdAt: DateTime;
  updatedAt: DateTime;
};

// MedicalAppointmentCreationRequest. Required: title, appointmentAt, zoneId.
export type AppointmentBody = {
  title: string;
  appointmentAt: DateTime;
  zoneId: string;
  appointmentType?: string;
  reason?: string;
  doctorName?: string;
  specialty?: string;
  facilityName?: string;
  facilityAddress?: string;
  facilityPhone?: string;
  /** 5 to 1440. */
  estimatedDurationMinutes?: number;
  notes?: string;
};

const appointmentPath = (appointmentId: string) => `${V1}/appointments/${appointmentId}`;

export const getAppointments = (
  elderProfileId: string,
  params: PageQuery & { status?: AppointmentStatus; from?: DateTime; to?: DateTime } = {},
) => api<Page<Appointment>>(`${V1}/appointments${query({ elderProfileId, ...params })}`);

export const getAppointment = (appointmentId: string) =>
  api<Appointment>(appointmentPath(appointmentId));

export const createAppointment = (elderProfileId: string, body: AppointmentBody) =>
  api<Appointment>(`${V1}/appointments${query({ elderProfileId })}`, json('POST', body));

/** `clearEstimatedDuration: true` removes the duration; leaving it out keeps it. */
export const updateAppointment = (
  appointmentId: string,
  body: Partial<AppointmentBody> & { clearEstimatedDuration?: boolean },
) => api<Appointment>(appointmentPath(appointmentId), json('PATCH', body));

/** SCHEDULED only. Sends `{}` like `/taken`, which rejects a missing body with 400 MALFORMED_JSON. */
export const completeAppointment = (appointmentId: string) =>
  api<Appointment>(`${appointmentPath(appointmentId)}/complete`, json('PATCH', {}));

/** SCHEDULED only. The reason is up to 500 characters. */
export const cancelAppointment = (appointmentId: string, cancellationReason?: string) =>
  api<Appointment>(`${appointmentPath(appointmentId)}/cancel`, json('PATCH', { cancellationReason }));

export type ReminderStatus = 'PENDING' | 'TRIGGERED' | 'CANCELLED';

// AppointmentReminderResponse.
export type AppointmentReminder = {
  reminderId: string;
  appointmentId: string;
  /** Minutes before the appointment. */
  offsetMinutes: number;
  remindAt: DateTime;
  status: ReminderStatus;
  triggeredAt: DateTime | null;
  cancelledAt: DateTime | null;
  createdAt: DateTime;
  updatedAt: DateTime;
};

export const getReminders = (appointmentId: string, status?: ReminderStatus) =>
  api<AppointmentReminder[]>(`${appointmentPath(appointmentId)}/reminders${query({ status })}`);

/** Replaces the whole set: up to 20 offsets, in minutes before the appointment. */
export const replaceReminders = (appointmentId: string, offsetMinutes: number[]) =>
  api<AppointmentReminder[]>(
    `${appointmentPath(appointmentId)}/reminders`,
    json('PUT', { offsetMinutes }),
  );

/** Cancels the reminders that have not been sent yet. */
export const cancelReminders = (appointmentId: string) =>
  api<void>(`${appointmentPath(appointmentId)}/reminders`, DELETE);

export type NotificationType =
  | 'APPOINTMENT_REMINDER'
  | 'MEDICATION_REMINDER'
  | 'FALL_ALERT'
  | 'SOS_ALERT'
  | 'DEVICE_STATUS'
  | 'SYSTEM';

// NotificationResponse.
export type AppNotification = {
  notificationId: string;
  elderProfileId: string | null;
  elderProfileName: string | null;
  type: NotificationType;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  sourceType:
    | 'APPOINTMENT_REMINDER'
    | 'MEDICATION_INTAKE'
    | 'FALL_EVENT'
    | 'SOS_EVENT'
    | 'DEVICE_EVENT'
    | 'SYSTEM';
  sourceId: string | null;
  title: string;
  body: string | null;
  /** No schema in the Swagger yet (BE-07). */
  data: Record<string, unknown> | null;
  occurredAt: DateTime;
  createdAt: DateTime;
  readAt: DateTime | null;
  read: boolean;
};

/** The signed-in user's inbox. `size` is at most 100. */
export const getNotifications = (
  params: { type?: NotificationType; read?: boolean; page?: number; size?: number } = {},
) => api<Page<AppNotification>>(`${V1}/notifications${query(params)}`);

export const getNotification = (notificationId: string) =>
  api<AppNotification>(`${V1}/notifications/${notificationId}`);

export const getUnreadCount = () =>
  api<{ unreadCount: number }>(`${V1}/notifications/unread-count`);

export const markNotificationRead = (notificationId: string) =>
  api<AppNotification>(`${V1}/notifications/${notificationId}/read`, { method: 'PATCH' });

export const markAllNotificationsRead = () =>
  api<{ updatedCount: number }>(`${V1}/notifications/read-all`, { method: 'PATCH' });

export type DevicePlatform = 'ANDROID' | 'IOS' | 'WEB';

// PushSubscriptionResponse: one device of the signed-in user.
export type PushSubscription = {
  subscriptionId: string;
  appUserId: string;
  deviceId: string;
  deviceName: string | null;
  platform: DevicePlatform;
  appVersion: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  lastSeenAt: DateTime | null;
  createdAt: DateTime;
  updatedAt: DateTime;
};

export const getPushSubscriptions = (status?: PushSubscription['status']) =>
  api<PushSubscription[]>(`${V1}/push-subscriptions${query({ status })}`);

/** Registers or updates this device. Calling it again for the same `deviceId` adds no row. */
export const registerPushSubscription = (body: {
  deviceId: string;
  firebaseInstallationId: string;
  platform: DevicePlatform;
  deviceName?: string;
  appVersion?: string;
}) => api<PushSubscription>(`${V1}/push-subscriptions`, json('POST', body));

/** Stops push on that device. */
export const removePushSubscription = (deviceId: string) =>
  api<void>(`${V1}/push-subscriptions/${encodeURIComponent(deviceId)}`, DELETE);
