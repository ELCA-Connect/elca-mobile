import { Pressable, StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SegmentedControlProps<T extends string> = {
  /** What the screen reader calls the group, e.g. "Loại lịch". */
  label: string;
  options: { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
};

/** Switches between views of one screen: Thuốc / Lịch khám, 7 ngày / 30 ngày. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.segment,
              selected && { backgroundColor: theme.surface, boxShadow: cardShadow(theme.shadow) },
              pressed && styles.pressed,
            ]}>
            {option.icon ? <Icon name={option.icon} color={selected ? theme.primary : theme.textSecondary} /> : null}
            <ThemedText
              type="caption"
              themeColor={selected ? 'primary' : 'textSecondary'}
              style={styles.label}>
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    gap: Spacing.one,
    padding: Spacing.one,
    borderRadius: Radius.button,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    gap: Spacing.one,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.two,
    borderRadius: Radius.input,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontFamily: Fonts.medium,
    textAlign: 'center',
  },
});
