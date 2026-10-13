import { router, type Href } from 'expo-router';

/** Back to the previous screen. On web a screen can be opened directly, with nothing behind it. */
export function leave(fallback: Href = '/profile') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
