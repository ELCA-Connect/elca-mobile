import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type EmptyStateProps = {
  icon: IconName;
  title: string;
  message: string;
  /** The one thing to do about it, e.g. "Thêm người thân". */
  action?: { label: string; onPress: () => void };
};

/** Fills the space below the header of a tab that has nothing to show yet. */
export function EmptyState({ icon, title, message, action }: EmptyStateProps) {
  const theme = useTheme();

  return (
    <ThemedView style={[styles.screen, { paddingBottom: BottomTabInset }]}>
      <View style={[styles.badge, { backgroundColor: theme.backgroundSelected }]}>
        <Icon name={icon} size={40} color={theme.primary} />
      </View>
      <ThemedText type="subheading" accessibilityRole="header" style={styles.title}>
        {title}
      </ThemedText>
      <ThemedText type="body" themeColor="textSecondary" style={styles.message}>
        {message}
      </ThemedText>
      {action ? (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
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
    textAlign: 'center',
    marginBottom: Spacing.two,
  },
  message: {
    textAlign: 'center',
    maxWidth: 320,
  },
  action: {
    alignSelf: 'stretch',
    marginTop: Spacing.four,
  },
});
