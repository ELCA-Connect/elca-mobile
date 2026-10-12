import { backendUrl } from '@/constants/env';
import { getAccessToken, refresh, signOut } from '@/services/session';
import { authorizedFetch, unwrap, type ApiInit } from '@/utils/api-request';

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

export const getMe = () => api<AppUser>('/api/v1/users/me');
