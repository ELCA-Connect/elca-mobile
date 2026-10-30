import { createURL } from 'expo-linking';

import { keycloakClientId, keycloakRealm, keycloakUrl } from '@/constants/env';

// Flow: docs/ELCA_Connect_Frontend_API_Integration_Guide.docx, section 2.1.
const realmUrl = `${keycloakUrl}/realms/${keycloakRealm}`;

// A public client: there is no client secret, and none may ever be added to the app.
export const clientId = keycloakClientId;
export const scopes = ['openid', 'profile', 'email'];

// Keycloak's endpoint paths are fixed per realm, so they are written out here instead of being
// fetched from `${realmUrl}/.well-known/openid-configuration` before every sign-in.
export const discovery = {
  authorizationEndpoint: `${realmUrl}/protocol/openid-connect/auth`,
  tokenEndpoint: `${realmUrl}/protocol/openid-connect/token`,
  endSessionEndpoint: `${realmUrl}/protocol/openid-connect/logout`,
};

// Keycloak's own account page: password change, linked Google account, active sessions.
export const accountUrl = `${realmUrl}/account`;

// Must match "Valid redirect URIs" on the Keycloak client exactly. It is built from the `scheme`
// in app.json, so it reads `elca://auth/callback` in a development or production build. Expo Go
// returns an exp:// URL with a changing IP, which cannot be registered: test in a development build.
export const redirectUri = createURL('auth/callback');
