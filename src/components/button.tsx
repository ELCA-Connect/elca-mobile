import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** `danger`: an outline in the error colour, for archiving and revoking. */
  variant?: 'primary' | 'outline' | 'danger';
  /** Locks the button at full strength. Pass the "Đang…" text as `label`; no spinner by design. */
  loading?: boolean;
  /** Locks and dims the button, e.g. while another action is in flight. */
  disabled?: boolean;
  /** What a screen reader says instead of `label`, when the label alone is ambiguous in a list. */
  accessibilityLabel?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  accessibilityLabel,
}: ButtonProps) {
  const theme = useTheme();
  const locked = loading || disabled;
  const outline = variant !== 'primary';
  const tone = variant === 'danger' ? 'error' : 'primary';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: locked, busy: loading }}
      disabled={locked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: outline ? 'transparent' : theme.primary,
          borderColor: theme[tone],
          opacity: disabled && !loading ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}>
      <ThemedText type="button" themeColor={outline ? tone : 'onPrimary'}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingVertical: Spacing.twoHalf,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.button,
    // On both variants, so they are the same height.
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
