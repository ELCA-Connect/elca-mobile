import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthHeader } from '@/components/auth-header';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

export default function WelcomeScreen() {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const { top, bottom } = useSafeAreaInsets();

  return (
    <ThemedView style={styles.screen}>
      <StatusBar style="light" />
      {/* Keeps the status bar area teal when the header scrolls away. */}
      <View style={{ height: top, backgroundColor: theme.authHeader }} />
      <ScrollView bounces={false} contentContainerStyle={styles.scroll}>
        <AuthHeader />

        <View style={[styles.content, { paddingBottom: bottom + Spacing.three }]}>
          <View accessible accessibilityLabel="ELCA Connect" style={styles.logo}>
            {/* The navy part of the colour mark disappears on the dark background, so tint it there. */}
            <Image
              source={require('@/assets/images/splash-icon.png')}
              tintColor={dark ? theme.primary : null}
              contentFit="contain"
              style={styles.mark}
            />
            <ThemedText style={styles.wordmark}>
              ELCA <ThemedText style={[styles.wordmark, { color: theme.primary }]}>Connect</ThemedText>
            </ThemedText>
          </View>

          <ThemedText type="heading" accessibilityRole="header">
            Kết nối chăm sóc, gắn kết yêu thương
          </ThemedText>
          <ThemedText type="body" themeColor="textSecondary">
            Theo dõi sức khỏe, thuốc và cảnh báo của người thân ở một nơi.
          </ThemedText>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bắt đầu"
            onPress={() => router.push('/sign-in')}
            style={({ pressed }) => [styles.start, pressed && styles.pressed]}>
            <ThemedText type="label">Bắt đầu</ThemedText>
            <View style={[styles.circle, { backgroundColor: theme.primary }]}>
              <Icon name="arrow-forward" size={24} color={theme.onPrimary} />
            </View>
          </Pressable>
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
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 12,
    // 20 + the 12 gap above = the 32 the spec asks for.
    marginTop: 20,
    minHeight: 56,
  },
  circle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.9,
  },
});
