import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message: string;
};

/** Full-screen placeholder for a tab that has nothing to show yet. */
export function EmptyState({ icon, title, message }: EmptyStateProps) {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();

  return (
    <ThemedView style={[styles.screen, { paddingTop: top, paddingBottom: BottomTabInset }]}>
      <View style={[styles.badge, { backgroundColor: theme.backgroundSelected }]}>
        <Icon name={icon} size={40} color={theme.primary} />
      </View>
      <ThemedText accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText type="body" themeColor="textSecondary" style={styles.message}>
        {message}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.five,
  },
  badge: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.four,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 20,
    lineHeight: 26,
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  message: {
    textAlign: 'center',
    maxWidth: 320,
  },
});
