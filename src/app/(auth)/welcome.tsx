import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthHeader } from '@/components/auth-header';
import { Button } from '@/components/button';
import { Enter } from '@/components/enter';
import { GoogleButton } from '@/components/google-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';
import { signIn, type SignInMode } from '@/services/session';
import { ApiError } from '@/utils/api-request';

// The only signed-out screen. No fields here on purpose: passwords are typed on Keycloak's page
// in the system browser, never in the app
// (docs/ELCA_Connect_Frontend_API_Integration_Guide.docx, section 2.1).
export default function WelcomeScreen() {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const { top, bottom } = useSafeAreaInsets();
  // The action in flight, so its own button can say what is happening.
  const [pending, setPending] = useState<SignInMode>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    // Android and web announce through the live region below; iOS needs an explicit announcement.
    if (error && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(error);
  }, [error]);

  async function start(mode: SignInMode) {
    setPending(mode);
    setError(undefined);
    try {
      const result = await signIn(mode);
      // The gate unmounts this screen on success, so there is no state left to reset.
      if (result.ok) return;
      setError(result.message);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Không kết nối được. Vui lòng thử lại.',
      );
    }
    setPending(undefined);
  }

  const busy = pending !== undefined;

  return (
    <ThemedView style={styles.screen}>
      <StatusBar style="light" />
      {/* Keeps the status bar area teal when the header scrolls away. */}
      <View style={{ height: top, backgroundColor: theme.authHeader }} />
      <ScrollView bounces={false} contentContainerStyle={styles.scroll}>
        <AuthHeader />

        <View style={[styles.content, { paddingBottom: bottom + Spacing.three }]}>
          <Enter index={0}>
            <View accessible accessibilityLabel="ELCA Connect" style={styles.logo}>
              {/* The navy part of the colour mark disappears on the dark background, so tint it there. */}
              <Image
                source={require('@/assets/images/splash-icon.png')}
                tintColor={dark ? theme.primary : null}
                contentFit="contain"
                style={styles.mark}
              />
              <ThemedText style={styles.wordmark}>
                ELCA{' '}
                <ThemedText style={[styles.wordmark, { color: theme.primary }]}>Connect</ThemedText>
              </ThemedText>
            </View>
          </Enter>

          <Enter index={1}>
            <ThemedText type="heading" accessibilityRole="header">
              Kết nối chăm sóc, gắn kết yêu thương
            </ThemedText>
          </Enter>
          <Enter index={2}>
            <ThemedText type="body" themeColor="textSecondary">
              Theo dõi sức khỏe, thuốc và cảnh báo của người thân ở một nơi.
            </ThemedText>
          </Enter>

          <Enter index={3} style={styles.actions}>
            {error ? (
              <Animated.View entering={FadeIn.duration(150).reduceMotion(ReduceMotion.System)}>
                <ThemedText
                  type="caption"
                  themeColor="error"
                  role="alert"
                  accessibilityLiveRegion="polite"
                  style={styles.centered}>
                  {error}
                </ThemedText>
              </Animated.View>
            ) : null}
            <Button
              label={pending === 'login' ? 'Đang đăng nhập…' : 'Đăng nhập'}
              loading={pending === 'login'}
              disabled={busy}
              onPress={() => start('login')}
            />
            <Button
              variant="outline"
              label={pending === 'register' ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
              loading={pending === 'register'}
              disabled={busy}
              onPress={() => start('register')}
            />
            <View style={styles.divider}>
              <View style={[styles.line, { backgroundColor: theme.border }]} />
              <ThemedText type="caption" themeColor="textSecondary">
                hoặc
              </ThemedText>
              <View style={[styles.line, { backgroundColor: theme.border }]} />
            </View>
            <GoogleButton
              loading={pending === 'google'}
              disabled={busy}
              onPress={() => start('google')}
            />
            <ThemedText type="caption" themeColor="textSecondary" style={styles.centered}>
              Bạn sẽ đăng nhập trên trang bảo mật của ELCA. Ứng dụng không lưu mật khẩu.
            </ThemedText>
          </Enter>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    gap: 12,
  },
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    marginBottom: Spacing.one,
  },
  mark: {
    width: 40,
    height: 40,
  },
  wordmark: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 26,
  },
  actions: {
    // 12 + the 12 gap above = the 24 between the copy and the buttons.
    marginTop: 12,
    gap: 12,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  line: {
    flex: 1,
    height: 1,
  },
  centered: {
    textAlign: 'center',
  },
});
