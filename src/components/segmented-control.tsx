import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon';
import { textStyles } from '@/components/themed-text';
import { Fonts, Radius, Segmented, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SegmentedControlProps<T extends string> = {
  /** What the screen reader calls the group, e.g. "Loại lịch". */
  label: string;
  options: { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
};

/** Switches between views of one screen: Thuốc / Lịch khám, 7 ngày / 30 ngày. A white thumb slides to the pick. */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((option) => option.value === value));
  const slot = width ? (width - Spacing.one * (options.length + 1)) / options.length : 0;
  const x = useSharedValue(0);
  const placed = useRef(false);

  useEffect(() => {
    if (!slot) return;
    const to = index * (slot + Spacing.one);
    // The first placement after layout is not a change the user made: no slide.
    if (!placed.current) {
      placed.current = true;
      x.set(to);
      return;
    }
    x.set(withTiming(to, { duration: Segmented.duration, easing: Easing.inOut(Easing.quad), reduceMotion: ReduceMotion.System }));
  }, [index, slot, x]);

  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
      {slot ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.thumb, { width: slot, backgroundColor: theme.surface, boxShadow: cardShadow(theme.shadow) }, thumb]}
        />
      ) : null}
      {options.map((option) => {
        const selected = option.value === value;
        const color = selected ? theme.primary : theme.textSecondary;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [styles.segment, pressed && styles.pressed]}>
            {option.icon ? <Icon name={option.icon} color={color} /> : null}
            <Animated.Text
              style={[
                textStyles.caption,
                styles.label,
                { color },
                !reduced && { transitionProperty: 'color', transitionDuration: Segmented.labelDuration },
              ]}>
              {option.label}
            </Animated.Text>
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
  thumb: {
    position: 'absolute',
    top: Spacing.one,
    bottom: Spacing.one,
    left: Spacing.one,
    borderRadius: Radius.input,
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
