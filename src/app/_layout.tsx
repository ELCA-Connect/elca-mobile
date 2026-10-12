import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_700Bold,
  useFonts,
} from '@expo-google-fonts/lexend';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { useSignedIn } from '@/hooks/use-session';
import { restore } from '@/services/session';

SplashScreen.preventAutoHideAsync();
// Reads the stored refresh token. The splash stays up until this and the fonts are done.
restore();

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [fontsLoaded, fontError] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_700Bold });
  const signedIn = useSignedIn();
  const ready = (fontsLoaded || Boolean(fontError)) && signedIn !== undefined;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // The native splash stays up until the fonts and the stored session are ready (see the effect above).
  if (!ready) return null;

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
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!signedIn}>
          {/* No stack animation between auth screens: AuthHeader slides the wave to its new height. */}
          <Stack.Screen name="(auth)/welcome" options={{ animation: 'none' }} />
          <Stack.Screen name="(auth)/sign-in" options={{ animation: 'none' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn === true}>
          <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
