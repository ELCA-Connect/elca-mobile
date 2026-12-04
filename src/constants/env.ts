// Values come from .env (keys are listed in .env.example). Expo inlines `process.env.EXPO_PUBLIC_*`
// into the bundle at build time, and only for this exact dot notation, so each one is spelled out.
// They are configuration, not secrets: anything in the bundle can be read from the shipped app.
function required(name: string, value: string | undefined) {
  if (!value) throw new Error(`Missing ${name}. Copy .env.example to .env and fill it in.`);
  return value;
}

export const backendUrl = required(
  'EXPO_PUBLIC_BACKEND_URL',
  process.env.EXPO_PUBLIC_BACKEND_URL,
);
export const keycloakUrl = required(
  'EXPO_PUBLIC_KEYCLOAK_URL',
  process.env.EXPO_PUBLIC_KEYCLOAK_URL,
);
export const keycloakRealm = required(
  'EXPO_PUBLIC_KEYCLOAK_REALM',
  process.env.EXPO_PUBLIC_KEYCLOAK_REALM,
);
export const keycloakClientId = required(
  'EXPO_PUBLIC_KEYCLOAK_CLIENT_ID',
  process.env.EXPO_PUBLIC_KEYCLOAK_CLIENT_ID,
);

export const healthDemoEnabled = process.env.EXPO_PUBLIC_HEALTH_DEMO === 'true';
