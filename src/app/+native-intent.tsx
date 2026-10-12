// Keycloak redirects to elca://auth/callback after sign-in. expo-web-browser picks that URL up
// and hands it to expo-auth-session; it is not a screen, so the router must not navigate to it.
// Android delivers the redirect as a deep link. iOS keeps it inside the auth session.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return path.includes('auth/callback') ? null : path;
}
