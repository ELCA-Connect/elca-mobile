import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PushMessage } from '@/services/push';

export type BannerMessage = { id: number; title: string; body?: string; data?: PushMessage['data'] };

const SHOWN_MS = 5000;

/** A push that arrived while the app was open, at the top of the screen for five seconds. */
export function NotificationBanner({
  message,
  onOpen,
  onClose,
}: {
  message: BannerMessage;
  onOpen: () => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    const timer = setTimeout(onClose, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [message.id, onClose]);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: top + Spacing.two }]}>
      <ThemedView
        type="surface"
        accessibilityRole="alert"
        style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[message.title, message.body].filter(Boolean).join('. ')}
          onPress={onOpen}
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
          <Icon name="notifications" color={theme.primary} />
          <View style={styles.text}>
            <ThemedText type="label" numberOfLines={2}>
              {message.title}
            </ThemedText>
            {message.body ? (
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
                {message.body}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng thông báo"
          onPress={onClose}
          style={styles.close}>
          <Icon name="close" color={theme.textSecondary} />
        </Pressable>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: Spacing.three, right: Spacing.three },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.card,
    paddingLeft: Spacing.three,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 64,
    paddingVertical: Spacing.two,
  },
  pressed: { opacity: 0.7 },
  text: { flex: 1, minWidth: 0, gap: Spacing.half },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
