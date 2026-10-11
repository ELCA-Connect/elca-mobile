import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthCharacter } from '@/components/auth-character';
import { AuthHeader } from '@/components/auth-header';
import { Enter } from '@/components/enter';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Spacing } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTheme } from '@/hooks/use-theme';

const MIN_HEADER = 240;
const MAX_MASCOT = 400;

export default function WelcomeScreen() {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const { top, bottom } = useSafeAreaInsets();

  // The header fills whatever the content leaves free. It needs that as a number, not as flex,
  // so it can animate to and from the fixed header heights of the other auth screens.
  const [viewport, setViewport] = useState<number>();
  const [content, setContent] = useState<number>();
  const headerHeight =
    viewport === undefined || content === undefined
      ? undefined
      : Math.max(MIN_HEADER, viewport - content);

  return (
    <ThemedView style={styles.screen}>
      <StatusBar style="light" />
      {/* Keeps the status bar area teal when the header scrolls away. */}
      <View style={{ height: top, backgroundColor: theme.authHeader }} />
      <ScrollView
        bounces={false}
        contentContainerStyle={styles.scroll}
        onLayout={(event) => setViewport(event.nativeEvent.layout.height)}>
        <AuthHeader height={headerHeight}>
          {headerHeight === undefined ? null : (
            <AuthCharacter
              who="mascot"
              height={Math.min(MAX_MASCOT, headerHeight - 96)}
              align="center"
              sink={56}
            />
          )}
        </AuthHeader>

        <View
          onLayout={(event) => setContent(event.nativeEvent.layout.height)}
          style={[styles.content, { paddingBottom: bottom + Spacing.three }]}>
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

          <Enter index={3} style={styles.startWrap}>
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
  startWrap: {
    alignSelf: 'flex-end',
    // 20 + the 12 gap above = the 32 the spec asks for.
    marginTop: 20,
  },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    transform: [{ scale: 0.98 }],
  },
});
