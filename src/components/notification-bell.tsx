import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Badge, Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useUnreadCount } from '@/hooks/use-unread-count';
import { badgeText } from '@/utils/notifications';

/** One unread store for the elder header and the profile header. */
export function NotificationBell() {
  const theme = useTheme();
  const unread = useUnreadCount();
  const badge = badgeText(unread);
  return (
    <Pressable accessibilityRole="button"
      accessibilityLabel={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}
      onPress={() => router.push('/notifications')}
      style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
      <Icon name="notifications" size={Spacing.four} color={theme.primary} />
      {badge ? (
        <View style={[styles.badge, { backgroundColor: theme.primary, borderColor: theme.surface }]}>
          <ThemedText type="micro" themeColor="onPrimary" style={styles.badgeText}>{badge}</ThemedText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bell: { width: Badge.touchTarget, height: Badge.touchTarget, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute', top: Spacing.two, right: Spacing.one + Spacing.half,
    minWidth: Badge.size, height: Badge.size, borderRadius: Badge.size / 2,
    borderWidth: Badge.border, paddingHorizontal: Spacing.one, alignItems: 'center',
    justifyContent: 'center', flexShrink: 0,
  },
  badgeText: { fontFamily: Fonts.bold },
  pressed: { opacity: 0.7 },
});
