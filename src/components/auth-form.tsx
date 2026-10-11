import { StatusBar } from 'expo-status-bar';
import { Children, useEffect, type PropsWithChildren, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthHeader } from '@/components/auth-header';
import { Enter } from '@/components/enter';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type AuthFormProps = PropsWithChildren<{
  headerHeight: number;
  title: string;
  /** Character shown in the header, e.g. <AuthCharacter />. */
  character?: ReactNode;
  /** Form-level error, e.g. wrong credentials. Shown just above the buttons. */
  error?: string;
  /** Buttons pinned to the bottom of the screen. */
  actions: ReactNode;
}>;

export function AuthForm({
  headerHeight,
  title,
  character,
  error,
  actions,
  children,
}: AuthFormProps) {
  const theme = useTheme();
  const { top, bottom } = useSafeAreaInsets();

  useEffect(() => {
    // Android and web announce through the live region below; iOS needs an explicit announcement.
    if (error && Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(error);
  }, [error]);

  return (
    <ThemedView style={styles.screen}>
      <StatusBar style="light" />
      {/* Keeps the status bar area teal when the header scrolls away. */}
      <View style={{ height: top, backgroundColor: theme.authHeader }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.screen}>
        <ScrollView
          bounces={false}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <AuthHeader height={headerHeight} showBrand>
            {character}
          </AuthHeader>

          <View style={[styles.body, { paddingBottom: bottom + Spacing.three }]}>
            <Enter index={0} style={styles.title}>
              {/* Capped so a scaled-up title stays inside the trough on the left of the wave. */}
              <ThemedText type="heading" accessibilityRole="header" maxFontSizeMultiplier={1.3}>
                {title}
              </ThemedText>
              <View style={[styles.bar, { backgroundColor: theme.primary }]} />
            </Enter>

            <View style={styles.fields}>
              {Children.map(children, (child, i) => (
                <Enter index={i + 1}>{child}</Enter>
              ))}
            </View>
            <View style={styles.spacer} />
            {error ? (
              <Animated.View entering={FadeIn.duration(150).reduceMotion(ReduceMotion.System)}>
                <ThemedText
                  type="caption"
                  themeColor="error"
                  role="alert"
                  accessibilityLiveRegion="polite"
                  style={styles.error}>
                  {error}
                </ThemedText>
              </Animated.View>
            ) : null}
            <Enter index={Children.count(children) + 1} style={styles.actions}>
              {actions}
            </Enter>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ThemedView>
  );
}

type AuthFooterLinkProps = {
  prompt: string;
  label: string;
  onPress: () => void;
  /** Locks the link while a request is pending. */
  disabled?: boolean;
};

export function AuthFooterLink({ prompt, label, onPress, disabled = false }: AuthFooterLinkProps) {
  const theme = useTheme();

  return (
    <View style={styles.footer}>
      <ThemedText themeColor="textSecondary" style={styles.footerText}>
        {prompt}
      </ThemedText>
      <Pressable
        accessibilityRole="link"
        accessibilityState={{ disabled }}
        disabled={disabled}
        hitSlop={12}
        onPress={onPress}
        style={styles.footerPress}>
        <ThemedText style={[styles.footerText, styles.footerLink, { color: theme.primary }]}>
          {label}
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: Spacing.four,
  },
  title: {
    // Pulls the title up into the trough on the left of the wave.
    marginTop: -32,
  },
  bar: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginTop: 6,
    marginBottom: 20,
  },
  fields: {
    gap: Spacing.three,
  },
  spacer: {
    flexGrow: 1,
    minHeight: Spacing.four,
  },
  error: {
    textAlign: 'center',
    marginBottom: 12,
  },
  actions: {
    gap: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    // With wrapping on, the lines hug the top of the 44 row unless they are centred here too.
    alignContent: 'center',
    gap: Spacing.one,
    minHeight: 44,
    // 4 + the 12 gap above = the 16 the spec asks for.
    marginTop: Spacing.one,
  },
  footerText: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    lineHeight: 22,
  },
  footerPress: {
    // react-native-web ignores hitSlop, so the 44 target has to be real there.
    minHeight: 44,
    justifyContent: 'center',
  },
  footerLink: {
    fontFamily: Fonts.medium,
  },
});
