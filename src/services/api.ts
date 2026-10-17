import { backendUrl } from '@/constants/env';
import { getAccessToken, refresh, signOut } from '@/services/session';
import { authorizedFetch, unwrap, type ApiInit } from '@/utils/api-request';
import type { ElderBody, ElderSaved, InviteValues } from '@/utils/elder-form';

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

const json = (method: 'POST' | 'PATCH', body: unknown): ApiInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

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
};

/** Every profile the user can open, as owner, editor or viewer. */
export const getElderProfiles = () => api<ElderProfile[]>('/api/v1/elder-profiles');

export const getElderMembers = (elderProfileId: string) =>
  api<ElderMember[]>(`/api/v1/elder-profiles/${elderProfileId}/members`);

/** ElderProfileResponse in full. `version` goes back with every update (optimistic locking). */
export type ElderProfileDetail = ElderProfile & ElderSaved & { version: number };

export const getElderProfile = (elderProfileId: string) =>
  api<ElderProfileDetail>(`/api/v1/elder-profiles/${elderProfileId}`);

/** The caller becomes the profile's owner. */
export const createElderProfile = (body: ElderBody) =>
  api<ElderProfileDetail>('/api/v1/elder-profiles', json('POST', body));

/** Owner or editor only. Fields left out of `body` keep their value. */
export const updateElderProfile = (elderProfileId: string, body: ElderBody & { version: number }) =>
  api<ElderProfileDetail>(`/api/v1/elder-profiles/${elderProfileId}`, json('PATCH', body));

/** Owner only. The invited person must already have an account. */
export const addElderMember = (
  elderProfileId: string,
  body: Pick<InviteValues, 'email' | 'memberRole'> & { relationshipType?: string },
) => api<ElderMember>(`/api/v1/elder-profiles/${elderProfileId}/members`, json('POST', body));
