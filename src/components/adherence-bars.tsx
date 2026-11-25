import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, Keyframe, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Radius, ReportLayout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { dayMonth, weekdayLong } from '@/utils/format';
import { chartIndex, dayLine, type ReportDay } from '@/utils/reports';

const grow = (index: number) => new Keyframe({
  0: { transform: [{ scaleY: 0 }] },
  100: { transform: [{ scaleY: 1 }], easing: Easing.out(Easing.cubic) },
}).duration(ReportLayout.barDuration).delay(index * ReportLayout.barStagger).reduceMotion(ReduceMotion.System);

/**
 * One bar per day, its height the day's rate, orange under 80%. Touch or drag across the chart to
 * pick a day (today at first); "Xem chi tiết" opens it. A day with no counted dose is an empty stub.
 */
export function AdherenceBars({ days, onOpen }: { days: ReportDay[]; onOpen: (day: ReportDay) => void }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState(days.length - 1);
  const [width, setWidth] = useState(0);
  const touch = useRef({ x: 0, y: 0 });
  const day = days[selected];
  const date = new Date(day.start);
  const today = selected === days.length - 1;
  const pick = (x: number) => setSelected(chartIndex(x, width, days.length));
  const targetY = ReportLayout.chartHeight * (1 - ReportLayout.target / 100);

  return (
    <View style={styles.wrap}>
      <Animated.View key={selected} entering={reduced ? undefined : FadeIn.duration(ReportLayout.selectDuration)} style={styles.info}>
        <View style={styles.flex} accessibilityLiveRegion="polite">
          <ThemedText type="label">{weekdayLong(date)}, {dayMonth(date)}{today ? ' • Hôm nay' : ''}</ThemedText>
          <ThemedText type="caption" themeColor={day.warning ? 'warningStrong' : 'textSecondary'}>{dayLine(day)}</ThemedText>
        </View>
        {day.intakes.length ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Xem chi tiết ${weekdayLong(date)} ${dayMonth(date)}`} onPress={() => onOpen(day)}
            style={({ pressed }) => [styles.more, { backgroundColor: theme.backgroundSelected }, pressed && styles.pressed]}>
            <ThemedText type="caption" themeColor="primary" style={styles.moreText}>Xem chi tiết</ThemedText>
          </Pressable>
        ) : null}
      </Animated.View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Tỷ lệ uống thuốc theo ngày"
        accessibilityValue={{ text: `${weekdayLong(date)} ${dayMonth(date)}: ${dayLine(day)}` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => setSelected((index) => Math.min(days.length - 1, Math.max(0, index + (event.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        // The bars ignore touches, so locationX is measured from the chart's left edge. A tap (on
        // release) or a sideways drag picks a day; a vertical drag is handed to the ScrollView, which
        // ends this gesture without a release, so scrolling past the chart leaves the pick alone.
        onStartShouldSetResponder={() => true}
        onResponderGrant={(event) => { touch.current = { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY }; }}
        onResponderMove={(event) => {
          const dx = Math.abs(event.nativeEvent.pageX - touch.current.x);
          if (dx > Math.abs(event.nativeEvent.pageY - touch.current.y)) pick(event.nativeEvent.locationX);
        }}
        onResponderRelease={(event) => pick(event.nativeEvent.locationX)}
        onResponderTerminationRequest={() => true}
        style={styles.chart}>
        <View pointerEvents="none" style={styles.bars}>
          {days.map((item, index) => {
            const empty = item.percentage === undefined;
            const height = empty ? ReportLayout.emptyBar : Math.max(ReportLayout.emptyBar, (item.percentage ?? 0) / 100 * ReportLayout.chartHeight);
            return (
              <Animated.View
                key={item.start}
                entering={reduced ? undefined : grow(index)}
                style={[
                  styles.bar,
                  { height, opacity: index === selected ? 1 : ReportLayout.dimmed },
                  empty
                    ? { borderWidth: 1, borderColor: theme.outline }
                    : { backgroundColor: item.warning ? theme.warning : theme.primary },
                  index === selected && { outlineWidth: ReportLayout.ring, outlineColor: theme.text, outlineOffset: 1 },
                  !reduced && { transitionProperty: 'opacity', transitionDuration: ReportLayout.selectDuration },
                ]}
              />
            );
          })}
        </View>
        <Svg pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Line x1={0} x2="100%" y1={targetY} y2={targetY} stroke={theme.outline} strokeWidth={1} strokeDasharray={[ReportLayout.targetDash, ReportLayout.targetDash]} />
        </Svg>
        <ThemedText type="micro" themeColor="textSecondary" pointerEvents="none" style={[styles.targetLabel, { top: targetY - Spacing.four + Spacing.one, backgroundColor: theme.surface }]}>
          {ReportLayout.target}%
        </ThemedText>
      </View>
      <View style={styles.axis} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(days[0].start))}</ThemedText>
        <ThemedText type="micro" themeColor="textSecondary">{dayMonth(new Date(days[Math.floor(days.length / 2)].start))}</ThemedText>
        <ThemedText type="micro" themeColor="textSecondary">Hôm nay</ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  info: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf, minHeight: ReportLayout.touchTarget + Spacing.two },
  flex: { flex: 1, minWidth: 0 },
  more: { minHeight: ReportLayout.touchTarget, paddingHorizontal: Spacing.twoHalf, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  moreText: { fontFamily: Fonts.medium },
  pressed: { opacity: ReportLayout.pressedOpacity, transform: [{ scale: ReportLayout.pressedScale }] },
  chart: { height: ReportLayout.chartHeight },
  bars: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, flexDirection: 'row', alignItems: 'flex-end', gap: ReportLayout.barGap },
  bar: { flexBasis: 0, flexGrow: 1, borderTopLeftRadius: ReportLayout.barRadius, borderTopRightRadius: ReportLayout.barRadius, transformOrigin: 'bottom' },
  targetLabel: { position: 'absolute', right: 0, paddingLeft: Spacing.one },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
