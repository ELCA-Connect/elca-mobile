import { File } from 'expo-file-system';
import { backendUrl } from '@/constants/env';
import { getAccessToken, refresh, signOut } from '@/services/session';
import { authorizedFetch, multipartForm, query, unwrap, type ApiInit } from '@/utils/api-request';
import type { AvatarFile } from '@/utils/avatar';
import type { ElderBody, ElderSaved, InviteValues } from '@/utils/elder-form';
import type { Page, PageQuery } from '@/utils/pager';
import type { WearableBody } from '@/utils/wearable-form';

const session = { getAccessToken, refresh, signOut };

/**
 * Calls the Spring Boot API with the session's bearer token and returns the envelope's `data`.
 * Throws ApiError for an error status, and a plain error when the network fails.
 */
export async function api<T>(path: string, init?: ApiInit) {
  return unwrap<T>(await authorizedFetch(session, fetch, backendUrl + path, init));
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

/** Reads picked files as standard Blobs for SDK58 fetch. Signed attachment URLs are used only for retry. */
async function uploadBlob(file: AvatarFile): Promise<Blob> {
  if (/^https?:/.test(file.uri)) {
    const response = await fetch(file.uri);
    if (!response.ok) throw new Error('Attachment could not be read');
    return response.blob();
  }
  // File implements Blob and exposes bytes() to Expo fetch without a JS ArrayBuffer copy.
  return new File(file.uri);
}

async function multipart(method: 'POST' | 'PATCH', data: unknown, avatar?: AvatarFile): Promise<ApiInit> {
  const files = avatar ? [{ field: 'avatar', blob: await uploadBlob(avatar), name: avatar.name }] : [];
  return { method, body: multipartForm(data, files) };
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
export const createElderProfile = async (body: ElderBody, avatar?: AvatarFile) =>
  api<ElderProfileDetail>('/api/v1/elder-profiles', await multipart('POST', body, avatar));

/** Owner or editor only. Fields left out of `body` keep their value, and so does the photo. */
export const updateElderProfile = async (
  elderProfileId: string,
  body: ElderBody & { version: number },
  avatar?: AvatarFile,
) =>
  api<ElderProfileDetail>(
    `/api/v1/elder-profiles/${elderProfileId}`,
    await multipart('PATCH', body, avatar),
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

/** One medication's doses. */
export const getIntakes = (
  medicationId: string,
  params: PageQuery & { status?: IntakeStatus } = {},
) => api<Page<MedicationIntake>>(`${V1}/medication-intakes${query({ medicationId, ...params })}`);

/**
 * Every dose of one elder planned in [from, to), whatever its medication's status. The range is
 * at most 31 days (400 MEDICATION_INTAKE_RANGE_TOO_LARGE). Measured 2026-11-16: always earliest
 * first, `sort` is ignored.
 */
export const getElderIntakes = (
  elderProfileId: string,
  params: { from: DateTime; to: DateTime; status?: IntakeStatus; page?: number; size?: number },
) =>
  api<Page<MedicationIntake>>(
    `${V1}/elder-profiles/${elderProfileId}/medication-intakes${query(params)}`,
  );

export const getIntake = (intakeId: string) =>
  api<MedicationIntake>(`${V1}/medication-intakes/${intakeId}`);

/**
 * PENDING, or MISSED when taken late. Notes are up to 1000 characters. A dose already TAKEN or
 * SKIPPED answers 409 MEDICATION_INTAKE_NOT_RESOLVABLE, here and on skip.
 */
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

export type WearableDeviceStatus = 'PENDING_ACTIVATION' | 'ACTIVE' | 'INACTIVE' | 'REVOKED';

export type WearableDevice = {
  deviceId: string;
  elderProfileId: string;
  hardwareUid: string;
  displayName: string;
  status: WearableDeviceStatus;
  firmwareVersion: string | null;
  lastSeenAt: DateTime | null;
  activatedAt: DateTime | null;
  revokedAt: DateTime | null;
  createdAt: DateTime;
  updatedAt: DateTime;
};

export type WearableRegistration = Omit<WearableDevice, 'lastSeenAt' | 'activatedAt' | 'revokedAt' | 'updatedAt'> & {
  deviceToken: string;
};

const wearablesPath = (elderId: string) => `${V1}/elder-profiles/${elderId}/devices`;
const wearablePath = (elderId: string, deviceId: string) => `${wearablesPath(elderId)}/${deviceId}`;

export const listWearableDevices = (elderId: string, status?: WearableDeviceStatus) =>
  api<WearableDevice[]>(`${wearablesPath(elderId)}${query({ status })}`);
export const getWearableDevice = (elderId: string, deviceId: string) =>
  api<WearableDevice>(wearablePath(elderId, deviceId));
export const registerWearableDevice = (elderId: string, body: WearableBody) =>
  api<WearableRegistration>(wearablesPath(elderId), json('POST', body));
export const deactivateWearableDevice = (elderId: string, deviceId: string) =>
  api<WearableDevice>(`${wearablePath(elderId, deviceId)}/deactivate`, { method: 'PATCH' });
export const rotateWearableCredential = (elderId: string, deviceId: string) =>
  api<WearableRegistration>(`${wearablePath(elderId, deviceId)}/credentials/rotate`, { method: 'POST' });
export const revokeWearableDevice = (elderId: string, deviceId: string) =>
  api<WearableDevice>(wearablePath(elderId, deviceId), DELETE);

export type EmergencyAlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RESOLVED' | 'DISMISSED';
export type EmergencyEventType = 'FALL_DETECTED' | 'MANUAL_SOS';
export type EmergencyAlert = {
  alertId: string;
  eventId: string;
  deviceId: string;
  elderProfileId: string;
  eventType: EmergencyEventType;
  reason: string;
  status: EmergencyAlertStatus;
  deviceWorn: boolean;
  lastHeartRate: number | null;
  lastSpO2: number | null;
  healthDataAgeMs: number | null;
  peakAccelerationG: number | null;
  orientationChangeDegrees: number | null;
  postImpactStillnessMs: number | null;
  deviceUptimeMs: number | null;
  receivedAt: DateTime;
  acknowledgedByUserId: string | null;
  acknowledgedAt: DateTime | null;
  closedByUserId: string | null;
  closedAt: DateTime | null;
  resolutionNote: string | null;
  createdAt: DateTime;
};

const emergencyAlertsPath = (elderId: string) => `${V1}/elder-profiles/${elderId}/emergency-alerts`;
const emergencyAlertPath = (elderId: string, alertId: string) => `${emergencyAlertsPath(elderId)}/${alertId}`;

export const listEmergencyAlerts = (elderId: string, params: PageQuery & { status?: EmergencyAlertStatus; eventType?: EmergencyEventType }) =>
  api<Page<EmergencyAlert>>(`${emergencyAlertsPath(elderId)}${query(params)}`);
export const getEmergencyAlert = (elderId: string, alertId: string) =>
  api<EmergencyAlert>(emergencyAlertPath(elderId, alertId));
export const acknowledgeEmergencyAlert = (elderId: string, alertId: string) =>
  api<EmergencyAlert>(`${emergencyAlertPath(elderId, alertId)}/acknowledge`, { method: 'PATCH' });
export const resolveEmergencyAlert = (elderId: string, alertId: string, body: { resolutionNote?: string }) =>
  api<EmergencyAlert>(`${emergencyAlertPath(elderId, alertId)}/resolve`, json('PATCH', body));
export const dismissEmergencyAlert = (elderId: string, alertId: string, body: { reason: string }) =>
  api<EmergencyAlert>(`${emergencyAlertPath(elderId, alertId)}/dismiss`, json('PATCH', body));

export type HealthMeasurement = {
  measurementId: string;
  sampleId: string;
  deviceId: string;
  elderProfileId: string;
  heartRateBpm: number;
  spo2Percent: number;
  measuredAt: DateTime;
  receivedAt: DateTime;
  deviceUptimeMs: number;
  createdAt: DateTime;
};

const healthMeasurementsPath = (elderId: string) => `${V1}/elder-profiles/${elderId}/health-measurements`;
export const listHealthMeasurements = (elderId: string, params: PageQuery & { from?: DateTime; to?: DateTime }) =>
  api<Page<HealthMeasurement>>(`${healthMeasurementsPath(elderId)}${query(params)}`);
export const getLatestHealthMeasurement = (elderId: string) =>
  api<HealthMeasurement>(`${healthMeasurementsPath(elderId)}/latest`);

export type NotificationType =
  | 'APPOINTMENT_REMINDER'
  | 'MEDICATION_REMINDER'
  | 'FALL_ALERT'
  | 'SOS_ALERT'
  | 'DEVICE_STATUS'
  | 'EMERGENCY_ALERT'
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
    | 'EMERGENCY_ALERT'
    | 'SYSTEM';
  sourceId: string | null;
  title: string;
  body: string | null;
  /** A type-specific object, also carried by push notifications. */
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

// Elly contracts verified against the production query + multipart endpoint.
export type AiConversation = {
  conversationId: string; title: string; status: 'ACTIVE' | 'ARCHIVED';
  lastMessageAt: string | null; version: number; createdAt: string; updatedAt: string;
};
export type AiAttachment = {
  attachmentId: string; mediaFileId: string; originalFileName: string; mimeType: string;
  fileExtension: string; fileSize: number; fileType: 'IMAGE' | 'VIDEO' | 'DOCUMENT' | 'AUDIO';
  displayOrder: number; readUrl: string;
};
export type AiMessage = {
  messageId: string; messageRole: 'USER' | 'ASSISTANT'; content: string;
  status: 'PROCESSING' | 'COMPLETED' | 'FAILED'; sequenceNumber: number; clientMessageId: string;
  modelName: string | null; errorCode: string | null; attachments: AiAttachment[];
  createdAt: string; updatedAt: string;
};
export type AiConversationDetail = { conversation: AiConversation; messages: AiMessage[] };
export type AiChatResponse = { conversationId: string; answer: string; mediaFiles: AiAttachment[]; duplicate: boolean };
export const getAiConversations = (params: { page?: number; size?: number } = {}) =>
  api<Page<AiConversation>>(`${V1}/ai/conversations${query(params)}`);
export const getAiConversation = (id: string) => api<AiConversationDetail>(`${V1}/ai/conversations/${id}`);
export const renameAiConversation = (id: string, body: { title: string; version: number }) =>
  api<AiConversation>(`${V1}/ai/conversations/${id}`, json('PATCH', body));
export const archiveAiConversation = (id: string, version: number) =>
  api<void>(`${V1}/ai/conversations/${id}${query({ version })}`, DELETE);
export async function sendAiChat(prompt: import('@/utils/ai-chat').AiPrompt) {
  const files = await Promise.all(prompt.images.map(async (image) => ({ field: 'images', blob: await uploadBlob(image), name: image.name })));
  const form = multipartForm(undefined, files);
  return api<AiChatResponse>(`${V1}/ai/chat${query({ conversationId: prompt.conversationId, clientMessageId: prompt.clientMessageId, message: prompt.message || undefined })}`, { method: 'POST', body: form });
}
