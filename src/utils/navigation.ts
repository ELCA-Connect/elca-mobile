import { router, type Href } from 'expo-router';

/** Back to the previous screen. A screen opened from a notification can have nothing behind it. */
export function leave(fallback: Href = '/profile') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
