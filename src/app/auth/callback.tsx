import * as WebBrowser from 'expo-web-browser';

// Web only: Keycloak redirects the sign-in popup to /auth/callback. This hands the result to the
// window that opened the popup and closes it. Native never shows this route: the redirect is
// consumed by the auth session (see +native-intent.tsx).
WebBrowser.maybeCompleteAuthSession();

export default function AuthCallback() {
  return null;
}
