import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Option } from '@/utils/elder-form';

type ChoiceChipsProps = {
  label: string;
  options: Option[];
  /** '' when nothing is chosen. */
  value: string;
  onChange: (value: string) => void;
  /** Lets a second tap on the chosen option remove the choice. */
  allowClear?: boolean;
  disabled?: boolean;
};

/**
 * Pick one of a few options. Short options sit side by side as chips; options that carry a
 * description are stacked as rows.
 */
export function ChoiceChips({
  label,
  options,
  value,
  onChange,
  allowClear = false,
  disabled = false,
}: ChoiceChipsProps) {
  const theme = useTheme();
  const stacked = options.some((option) => option.description);

  return (
    <View style={styles.field}>
      <ThemedText type="label">{label}</ThemedText>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={stacked ? styles.rows : styles.chips}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              aria-checked={selected}
              disabled={disabled}
              onPress={() => onChange(selected && allowClear ? '' : option.value)}
              style={({ pressed }) => [
                stacked ? styles.row : styles.chip,
                {
                  backgroundColor: selected ? theme.backgroundSelected : theme.surface,
                  borderColor: selected ? theme.primary : theme.outline,
                  opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
                },
              ]}>
              {/* The check marks the choice without relying on colour alone. */}
              {selected ? <Icon name="check" size={18} color={theme.primary} /> : null}
              <View style={stacked && styles.rowText}>
                <ThemedText type="label" themeColor={selected ? 'primary' : 'text'}>
                  {option.label}
                </ThemedText>
                {option.description ? (
                  <ThemedText type="caption" themeColor="textSecondary">
                    {option.description}
                  </ThemedText>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: Spacing.two,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  rows: {
    gap: Spacing.two,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: 22,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 56,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
    borderRadius: Radius.button,
    borderWidth: 1,
  },
  rowText: {
    flex: 1,
  },
});
