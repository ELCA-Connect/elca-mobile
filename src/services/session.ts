import * as AuthSession from 'expo-auth-session';

import { backendUrl } from '@/constants/env';
import { clientId, discovery, redirectUri, scopes } from '@/constants/keycloak';
import * as tokenStore from '@/services/token-store';
import { unwrap } from '@/utils/api-request';

// The Keycloak session. Flow: docs/ELCA_Connect_Frontend_API_Integration_Guide.docx, section 2.1.
// Tokens leave this module only through getAccessToken(), for the Authorization header.
// Never log them and never put them in a URL.

export type SignInMode = 'login' | 'register' | 'google';

/** `ok: false` without a message means the user closed the browser: there is nothing to show. */
export type SignInResult = { ok: true } | { ok: false; message?: string };

// Keycloak query parameters. `prompt=create` opens the registration form. `kc_idp_hint` skips
// Keycloak's own page and goes straight to the identity provider with that alias.
const EXTRA_PARAMS: Record<SignInMode, Record<string, string> | undefined> = {
  login: undefined,
  register: { prompt: 'create' },
  google: { kc_idp_hint: 'google' },
};

const FAILED = 'Đăng nhập chưa thành công. Vui lòng thử lại.';

// undefined until restore() has read the stored refresh token at launch.
let signedIn: boolean | undefined;
let accessToken: string | undefined;
let refreshing: Promise<string> | undefined;
const listeners = new Set<() => void>();

function setSignedIn(value: boolean) {
  signedIn = value;
  listeners.forEach((listener) => listener());
}

export const isSignedIn = () => signedIn;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Call once at launch. A stored refresh token counts as signed in; it is checked on first use. */
export async function restore() {
  setSignedIn(Boolean(await tokenStore.read().catch(() => null)));
}

async function clear() {
  accessToken = undefined;
  await tokenStore.clear().catch(() => {});
  setSignedIn(false);
}

/**
 * Opens Keycloak in the system browser (Authorization Code + PKCE), then registers the user with
 * the backend. Rejects on a network failure, and with ApiError when the backend refuses.
 */
export async function signIn(mode: SignInMode): Promise<SignInResult> {
  const request = await AuthSession.loadAsync(
    {
      clientId,
      redirectUri,
      scopes,
      codeChallengeMethod: AuthSession.CodeChallengeMethod.S256,
      extraParams: EXTRA_PARAMS[mode],
    },
    discovery,
  );

  const result = await request.promptAsync(discovery);
  if (result.type === 'error') return { ok: false, message: FAILED };
  if (result.type !== 'success') return { ok: false };

  const tokens = await AuthSession.exchangeCodeAsync(
    {
      clientId,
      redirectUri,
      code: result.params.code,
      extraParams: { code_verifier: request.codeVerifier ?? '' },
    },
    discovery,
  );
  if (!tokens.refreshToken) return { ok: false, message: FAILED };

  // The backend creates or syncs its app_user row from the JWT. The call is idempotent and has
  // to succeed before any other endpoint is used, so the gate stays closed until it does.
  await unwrap(
    await fetch(`${backendUrl}/api/v1/users/me/bootstrap`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    }),
  );

  await tokenStore.write(tokens.refreshToken);
  accessToken = tokens.accessToken;
  setSignedIn(true);
  return { ok: true };
}

/**
 * The access token for the Authorization header. After a restart there is none in memory.
 * ponytail: an expired token is only noticed through a 401 (src/utils/api-request.ts). Track
 * `expiresIn` and refresh ahead of time if that extra round trip ever matters.
 */
export async function getAccessToken() {
  return accessToken ?? refresh();
}

/**
 * Trades the refresh token for new tokens. Concurrent callers share one request, because
 * Keycloak may rotate the refresh token and reject a second use of the old one.
 */
export function refresh(): Promise<string> {
  refreshing ??= renew().finally(() => {
    refreshing = undefined;
  });
  return refreshing;
}

async function renew() {
  const refreshToken = await tokenStore.read();
  if (!refreshToken) {
    await clear();
    throw new Error('No session to refresh');
  }

  try {
    const tokens = await AuthSession.refreshAsync({ clientId, refreshToken }, discovery);
    // Keycloak sends a new refresh token when rotation is on. Otherwise the old one stays valid.
    if (tokens.refreshToken) await tokenStore.write(tokens.refreshToken);
    accessToken = tokens.accessToken;
    return tokens.accessToken;
  } catch (error) {
    // TokenError is Keycloak's own answer (invalid_grant: expired or revoked), so the session is
    // over. Anything else is a network failure: keep the session and let the caller try again.
    if (error instanceof AuthSession.TokenError) await clear();
    throw error;
  }
}

export async function signOut() {
  const refreshToken = await tokenStore.read().catch(() => null);
  // Local state first: the user is signed out even when the request below never arrives.
  await clear();
  if (!refreshToken) return;

  // Ends the Keycloak SSO session, so the browser asks for credentials at the next sign-in.
  // ponytail: Keycloak-only shortcut (logout endpoint + refresh token, no browser). Switch to
  // RP-initiated logout (id_token_hint + post_logout_redirect_uri) if the provider changes.
  await fetch(discovery.endSessionEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `client_id=${encodeURIComponent(clientId)}&refresh_token=${encodeURIComponent(refreshToken)}`,
  }).catch(() => {});
}
