import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_700Bold,
  useFonts,
} from '@expo-google-fonts/lexend';
import { Image } from 'expo-image';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import { useLaunchError, useSignedIn } from '@/hooks/use-session';
import { useTheme } from '@/hooks/use-theme';
import { signOutWithPush, skipLaunchNotification } from '@/services/push';
import { restore } from '@/services/session';

SplashScreen.preventAutoHideAsync();
// Refreshes the stored session and bootstraps it. The splash stays up until this and the fonts
// are done, so no signed-in screen shows before the backend has synced the user (BR-04).
restore();

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [fontsLoaded, fontError] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_700Bold });
  const signedIn = useSignedIn();
  const launchError = useLaunchError();
  const ready = (fontsLoaded || Boolean(fontError)) && (signedIn !== undefined || !!launchError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // A push that launched the app while signed out is ignored, even after a later sign-in.
  useEffect(() => {
    if (signedIn === false) skipLaunchNotification();
  }, [signedIn]);

  // The native splash stays up until the fonts and the stored session are ready (see the effect above).
  if (!ready) return null;
  if (launchError) return <LaunchError message={launchError} />;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = Colors[scheme];
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      primary: colors.primary,
      border: colors.border,
    },
  };

  return (
    <ThemeProvider value={theme}>
      {/* Dark icons on the light screens, light icons in dark mode. Welcome overrides it while it is shown. */}
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)/welcome" />
        </Stack.Protected>
        {/* The whole (app) folder, tabs and the screens pushed over them (see its _layout). */}
        <Stack.Protected guard={signedIn === true}>
          <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

/** The stored session could not be restored. It is kept, so the user can retry or sign out. */
function LaunchError({ message }: { message: string }) {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const { top, bottom } = useSafeAreaInsets();
  const [retrying, setRetrying] = useState(false);

  async function retry() {
    setRetrying(true);
    // On success this screen unmounts; on failure a new message comes in.
    await restore();
    setRetrying(false);
  }

  return (
    <ThemedView
      style={[styles.screen, { paddingTop: top + Spacing.four, paddingBottom: bottom + Spacing.four }]}>
      <StatusBar style="auto" />
      <View style={styles.message}>
        {/* The navy part of the colour mark disappears on the dark background, so tint it there. */}
        <Image
          source={require('@/assets/images/splash-icon.png')}
          tintColor={dark ? theme.primary : null}
          contentFit="contain"
          style={styles.mark}
          accessibilityLabel="ELCA Connect"
        />
        <ThemedText type="subheading" accessibilityRole="header" style={styles.centered}>
          Chưa vào được tài khoản
        </ThemedText>
        <ThemedText
          type="body"
          themeColor="textSecondary"
          role="alert"
          accessibilityLiveRegion="polite"
          style={styles.centered}>
          {message}
        </ThemedText>
      </View>
      <Button label={retrying ? 'Đang đăng nhập…' : 'Thử lại'} loading={retrying} onPress={retry} />
      <Button variant="outline" label="Đăng xuất" disabled={retrying} onPress={signOutWithPush} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.twoHalf,
  },
  message: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  mark: {
    width: 96,
    height: 96,
  },
  centered: {
    textAlign: 'center',
  },
});
