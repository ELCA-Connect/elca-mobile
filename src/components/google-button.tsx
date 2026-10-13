import { Image } from 'expo-image';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

// Colours are fixed by Google's sign-in branding guidelines, not by the ELCA theme.
// The "G" images are cropped from Google's official asset pack and must not be tinted or resized.
const palette = {
  light: {
    fill: '#FFFFFF',
    stroke: '#747775',
    text: '#1F1F1F',
    logo: require('@/assets/images/google-g-light.png'),
  },
  dark: {
    fill: '#131314',
    stroke: '#8E918F',
    text: '#E3E3E3',
    logo: require('@/assets/images/google-g-dark.png'),
  },
};

type GoogleButtonProps = {
  onPress: () => void;
  /** Locks the button at full strength and swaps the label. */
  loading?: boolean;
  /** Locks and dims the button, e.g. while another action is in flight. */
  disabled?: boolean;
};

export function GoogleButton({ onPress, loading = false, disabled = false }: GoogleButtonProps) {
  const colors = palette[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const locked = loading || disabled;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: locked, busy: loading }}
      disabled={locked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: colors.fill,
          borderColor: colors.stroke,
          opacity: disabled && !loading ? 0.45 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}>
      <Image source={colors.logo} style={styles.logo} />
      <ThemedText style={[styles.label, { color: colors.text }]}>
        {loading ? 'Đang đăng nhập…' : 'Tiếp tục với Google'}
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
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logo: {
    width: 20,
    height: 20,
  },
  label: {
    flexShrink: 1,
    fontFamily: Fonts.medium,
    fontSize: 17,
    lineHeight: 22,
    textAlign: 'center',
  },
});
