import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  /** Locks the button at full strength. Pass the "Đang…" text as `label`; no spinner by design. */
  loading?: boolean;
  /** Locks and dims the button, e.g. while another action is in flight. */
  disabled?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: ButtonProps) {
  const theme = useTheme();
  const locked = loading || disabled;
  const outline = variant === 'outline';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: locked, busy: loading }}
      disabled={locked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: outline ? 'transparent' : theme.primary,
          borderColor: theme.primary,
          opacity: disabled && !loading ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}>
      <ThemedText style={[styles.label, { color: outline ? theme.primary : theme.onPrimary }]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: Radius.button,
    // On both variants, so they are the same height.
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: Fonts.medium,
    fontSize: 17,
    lineHeight: 22,
    textAlign: 'center',
  },
});
