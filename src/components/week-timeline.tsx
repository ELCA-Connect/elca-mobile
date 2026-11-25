import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { Icon, type IconName } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ReportLayout, Spacing, Radius, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dayMonth, weekdayLong, weekdayShort } from '@/utils/format';
import { daySummary, type DaySummary, type ReportDay } from '@/utils/reports';

const MARKS: Record<DaySummary, { icon?: IconName; label: string; legend?: string; fill: ThemeColor | 'transparent'; ink: ThemeColor; ring?: ThemeColor; dashed?: boolean }> = {
  all: { icon: 'check', label: 'uống đủ', legend: 'Uống đủ', fill: 'primary', ink: 'onPrimary' },
  missed: { icon: 'priority-high', label: 'có liều bị lỡ', legend: 'Có liều lỡ', fill: 'warningSoft', ink: 'warningStrong', ring: 'warning' },
  skipped: { icon: 'remove', label: 'có liều bỏ qua', legend: 'Có bỏ qua', fill: 'neutralSoft', ink: 'textSecondary', ring: 'outline' },
  pending: { icon: 'schedule', label: 'còn liều đang chờ', legend: 'Còn chờ', fill: 'pendingSoft', ink: 'pending', ring: 'pending', dashed: true },
  none: { label: 'không có liều', fill: 'transparent', ink: 'outline', ring: 'border' },
};

// Seven columns on a 360 dp screen with large system text: shrink a date rather than break "18/11" in two.
const ONE_LINE = { numberOfLines: 1, adjustsFontSizeToFit: true } as const;

/** Seven day columns: weekday, date, one mark for the day and doses taken / scheduled. Tapping a day opens it. */
export function WeekTimeline({ days, selected, onOpen }: { days: ReportDay[]; selected?: number; onOpen: (day: ReportDay) => void }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  return (
    <View style={styles.wrap}>
      <View style={styles.week}>
        {days.map((day, index) => {
          const date = new Date(day.start);
          const summary = daySummary(day);
          const today = index === days.length - 1;
          return (
            <Pressable
              key={day.start}
              accessibilityRole="button"
              accessibilityState={{ selected: selected === day.start }}
              accessibilityLabel={`${weekdayLong(date)} ${dayMonth(date)}${today ? ', hôm nay' : ''}: ${MARKS[summary].label}, ${day.taken} trên ${day.intakes.length} liều đã uống`}
              accessibilityHint="Mở chi tiết ngày"
              onPress={() => onOpen(day)}
              style={styles.press}>
              {({ pressed }) => (
                <Animated.View
                  entering={reduced ? undefined : FadeInDown.duration(ReportLayout.dayDuration)
                    .delay(index * ReportLayout.dayStagger)
                    .withInitialValues({ opacity: 0, transform: [{ translateY: ReportLayout.dayRise }] })
                    .reduceMotion(ReduceMotion.System)}
                  style={[
                    styles.day,
                    selected === day.start && { backgroundColor: theme.backgroundSelected },
                    pressed && styles.pressed,
                    !reduced && { transitionProperty: ['backgroundColor', 'opacity', 'transform'], transitionDuration: ReportLayout.pressDuration },
                  ]}>
                  <ThemedText type="micro" themeColor="textSecondary" {...ONE_LINE}>{weekdayShort(date)}</ThemedText>
                  <ThemedText type="micro" {...ONE_LINE}>{dayMonth(date)}</ThemedText>
                  <DayMark summary={summary} size={ReportLayout.dayMark} icon={ReportLayout.dayMarkIcon} />
                  <ThemedText type="micro" themeColor="textSecondary" {...ONE_LINE}>{day.intakes.length ? `${day.taken}/${day.intakes.length}` : '—'}</ThemedText>
                  <View style={[styles.dot, { backgroundColor: today ? theme.primary : 'transparent' }]} />
                </Animated.View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.legend} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {(['all', 'missed', 'skipped', 'pending'] as const).map((summary) => (
          <View key={summary} style={styles.legendItem}>
            <DayMark summary={summary} size={ReportLayout.legendMark} icon={ReportLayout.legendIcon} />
            <ThemedText type="micro" themeColor="textSecondary">{MARKS[summary].legend}</ThemedText>
          </View>
        ))}
      </View>
    </View>
  );
}

function DayMark({ summary, size, icon }: { summary: DaySummary; size: number; icon: number }) {
  const theme = useTheme();
  const mark = MARKS[summary];
  return (
    <View style={[
      { width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' },
      { backgroundColor: mark.fill === 'transparent' ? 'transparent' : theme[mark.fill] },
      mark.ring && { borderWidth: 2, borderColor: theme[mark.ring], borderStyle: mark.dashed ? 'dashed' : 'solid' },
    ]}>
      {mark.icon ? <Icon name={mark.icon} size={icon} color={theme[mark.ink]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.twoHalf },
  week: { flexDirection: 'row', gap: Spacing.half },
  press: { flexBasis: 0, flexGrow: 1, minWidth: 0 },
  day: { minHeight: ReportLayout.touchTarget, alignItems: 'center', gap: Spacing.one, paddingVertical: Spacing.two, borderRadius: Radius.button },
  pressed: { opacity: ReportLayout.pressedOpacity, transform: [{ scale: ReportLayout.pressedScale }] },
  dot: { width: ReportLayout.todayDot, height: ReportLayout.todayDot, borderRadius: ReportLayout.todayDot / 2 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.three, rowGap: Spacing.one },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.one },
});
