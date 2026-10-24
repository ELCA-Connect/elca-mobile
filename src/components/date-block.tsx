import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { weekdayShort } from '@/utils/format';

type DateBlockProps = {
  date: Date;
  /** `primary` for the next appointment, `secondary` for the ones after it. */
  tone?: 'primary' | 'secondary';
};

/** The 56 px day tile of an appointment card: weekday, day, month. */
export function DateBlock({ date, tone = 'primary' }: DateBlockProps) {
  const theme = useTheme();
  const color = tone === 'primary' ? theme.primary : theme.onSecondarySoft;
  const month = date.getMonth() + 1;

  return (
    <View
      accessible
      accessibilityLabel={`${weekdayShort(date)}, ngày ${date.getDate()} tháng ${month}`}
      style={[
        styles.block,
        { backgroundColor: tone === 'primary' ? theme.backgroundSelected : theme.secondarySoft },
      ]}>
      <ThemedText type="micro" style={{ color }}>
        {weekdayShort(date)}
      </ThemedText>
      <ThemedText style={[styles.day, { color }]}>{date.getDate()}</ThemedText>
      <ThemedText type="micro" style={[styles.month, { color }]}>
        Th {month}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    width: 56,
    flexShrink: 0,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Radius.button,
  },
  day: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    lineHeight: 26,
  },
  month: {
    fontFamily: Fonts.regular,
  },
});
