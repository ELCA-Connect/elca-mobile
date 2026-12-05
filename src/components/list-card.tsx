import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityRole } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A card of rows separated by hairlines. Put `ListRow`s in it and mark every row but the first `divided`. */
export function ListCard({ children }: { children: ReactNode }) {
  const theme = useTheme();

  return (
    <ThemedView
      type="surface"
      style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      {children}
    </ThemedView>
  );
}

type ListRowProps = {
  title: string;
  subtitle?: string;
  /** Avatar, icon tile or icon in front of the text. */
  leading?: ReactNode;
  /** Chevron, pill or check after the text. */
  trailing?: ReactNode;
  onPress?: () => void;
  /** Draws the line that separates this row from the one above. */
  divided?: boolean;
  /** Defaults to "button" when the row is pressable. */
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: { checked?: boolean; selected?: boolean; expanded?: boolean };
};

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  divided = false,
  accessibilityRole,
  accessibilityState,
}: ListRowProps) {
  const theme = useTheme();
  const content = (
    <>
      {leading}
      <View style={styles.text}>
        <ThemedText type="label">{title}</ThemedText>
        {subtitle ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {trailing}
    </>
  );
  const rowStyle = [
    styles.row,
    { minHeight: subtitle ? 72 : 56 },
    divided && { borderTopWidth: 1, borderTopColor: theme.border },
  ];

  if (!onPress) return <View style={rowStyle}>{content}</View>;
  return (
    <Pressable
      accessibilityRole={accessibilityRole ?? 'button'}
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
  },
  text: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
