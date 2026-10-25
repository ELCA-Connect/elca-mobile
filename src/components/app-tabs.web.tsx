import { Tabs, TabList, TabTrigger, TabSlot, TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

// Keep the list in step with app-tabs.tsx.
export default function AppTabs() {
  const theme = useTheme();

  return (
    <Tabs>
      <TabSlot style={styles.slot} />
      <TabList
        style={[
          styles.bar,
          { backgroundColor: theme.backgroundElement, borderTopColor: theme.border },
        ]}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton icon="home">Trang chủ</TabButton>
        </TabTrigger>
        <TabTrigger name="schedule" href="/schedule" asChild>
          <TabButton icon="calendar-month">Lịch trình</TabButton>
        </TabTrigger>
        <TabTrigger name="care" href="/care" asChild>
          <TabButton icon="health-and-safety">Chăm sóc</TabButton>
        </TabTrigger>
        <TabTrigger name="reports" href="/reports" asChild>
          <TabButton icon="assessment">Báo cáo</TabButton>
        </TabTrigger>
        <TabTrigger name="profile" href="/profile" asChild>
          <TabButton icon="person">Hồ sơ</TabButton>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function TabButton({
  icon,
  children,
  isFocused,
  ...props
}: Omit<TabTriggerSlotProps, 'ref'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & { icon: IconName }) {
  const theme = useTheme();
  const color = isFocused ? theme.primary : theme.textSecondary;

  return (
    <Pressable {...props} style={({ pressed }) => [styles.tab, pressed && styles.pressed]}>
      {/* The pill marks the current tab without relying on colour alone. */}
      <View style={[styles.pill, isFocused && { backgroundColor: theme.backgroundSelected }]}>
        <Icon name={icon} size={24} color={color} />
      </View>
      <ThemedText type="micro" style={{ color }}>
        {children}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  slot: {
    flex: 1,
  },
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: Spacing.two,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 48,
  },
  pressed: {
    opacity: 0.7,
  },
  pill: {
    width: 56,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
