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

import { Colors, Fonts } from '@/constants/theme';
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

  const formHeader = {
    headerShown: true,
    // Not shown next to the arrow, but it is what a screen reader calls the back button.
    headerBackTitle: 'Hồ sơ',
    headerBackButtonDisplayMode: 'minimal',
    headerTintColor: colors.text,
    headerTitleStyle: { fontFamily: Fonts.bold },
  } as const;

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)/welcome" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn === true}>
          <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
          {/* Pushed over the tabs, with the stack's own header for the title and the way back. */}
          <Stack.Screen name="edit-profile" options={{ ...formHeader, title: 'Thông tin cá nhân' }} />
          <Stack.Screen name="elder/new" options={{ ...formHeader, title: 'Thêm người thân' }} />
          <Stack.Screen name="elder/[id]/edit" options={{ ...formHeader, title: 'Sửa hồ sơ' }} />
          <Stack.Screen
            name="elder/[id]/invite"
            options={{ ...formHeader, title: 'Mời người cùng theo dõi' }}
          />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
