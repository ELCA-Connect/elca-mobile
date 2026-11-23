import { useEffect, useRef } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, interpolate, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '@/components/icon';
import { StatusPill, type PillTone } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { Elly, Fonts, Radius, ReportLayout, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { IntakeStatus } from '@/services/api';
import { dayMonth, decimal, timeOf, weekdayLong } from '@/utils/format';
import { doseDetail, INTAKE_STATUS_LABEL, type ReportDay } from '@/utils/reports';

const PILL: Record<IntakeStatus, PillTone> = { TAKEN: 'primary', MISSED: 'warning', SKIPPED: 'neutral', PENDING: 'pending', CANCELLED: 'neutral' };
const STATUSES = ['TAKEN', 'MISSED', 'SKIPPED', 'PENDING'] as const;
const reduceMotion = ReduceMotion.System;

/**
 * One day's doses from the report, read only. A transparent Modal whose sheet slides up; drag the
 * header down, tap the dim area, press Đóng or Back to close. The list scrolls on its own, and only
 * the header drags, so scrolling and dismissing never fight.
 */
export function DaySheet({ day, onClose }: { day?: ReportDay; onClose: () => void }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const offset = useSharedValue(height);
  const startY = useRef(0);
  const startAt = useRef(0);

  useEffect(() => {
    if (!day) return;
    offset.set(height);
    offset.set(withTiming(0, { duration: ReportLayout.sheetOpen, easing: Easing.bezier(...Elly.sheetEasing), reduceMotion }));
  }, [day, height, offset]);

  const close = () => offset.set(withTiming(height, { duration: ReportLayout.sheetClose, easing: Easing.in(Easing.cubic), reduceMotion }, (finished) => {
    if (finished) scheduleOnRN(onClose);
  }));
  const settle = () => offset.set(withTiming(0, { duration: ReportLayout.sheetClose, reduceMotion }));

  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: interpolate(offset.get(), [0, height], [1, 0], 'clamp') }));

  return (
    <Modal visible={day !== undefined} transparent animationType="none" onRequestClose={close}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }, scrim]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={close} style={StyleSheet.absoluteFill} />
      </Animated.View>
      {day ? (
        <Animated.View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: theme.background }, sheet]}>
          <View
            onStartShouldSetResponder={() => true}
            onResponderGrant={(event) => { startY.current = event.nativeEvent.pageY; startAt.current = event.nativeEvent.timestamp; }}
            onResponderMove={(event) => offset.set(Math.max(0, event.nativeEvent.pageY - startY.current))}
            onResponderRelease={(event) => {
              const distance = event.nativeEvent.pageY - startY.current;
              const speed = distance / Math.max(1, event.nativeEvent.timestamp - startAt.current);
              if (distance > ReportLayout.dismissDistance || speed > ReportLayout.dismissVelocity) close(); else settle();
            }}
            onResponderTerminate={settle}
            style={[styles.head, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
            <View aria-hidden style={[styles.handle, { backgroundColor: theme.outline }]} />
            <View style={styles.headRow}>
              <View style={styles.flex}>
                <ThemedText type="cardTitle" accessibilityRole="header">
                  {weekdayLong(new Date(day.start))}, {dayMonth(new Date(day.start))}/{new Date(day.start).getFullYear()}
                </ThemedText>
                <View style={styles.chips}>
                  <StatusPill label={`${day.intakes.length} liều theo lịch`} tone="neutral" />
                  {STATUSES.map((status) => {
                    const count = day.intakes.filter((item) => item.status === status).length;
                    return count ? <StatusPill key={status} label={`${count} ${INTAKE_STATUS_LABEL[status].toLowerCase()}`} tone={PILL[status]} /> : null;
                  })}
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={close} style={styles.icon}>
                <Icon name="close" color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>
          <ScrollView contentContainerStyle={[styles.body, { paddingBottom: bottom + Spacing.three }]}>
            {day.intakes.length ? day.intakes.map((item) => (
              <View key={item.intakeId} accessible style={[styles.dose, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <ThemedText type="label" themeColor={item.status === 'MISSED' ? 'warningStrong' : item.status === 'PENDING' ? 'pending' : item.status === 'TAKEN' ? 'primary' : 'textSecondary'} style={styles.time}>
                  {timeOf(item.scheduledAt)}
                </ThemedText>
                <View style={[styles.rule, { backgroundColor: theme.border }]} />
                <View style={styles.flex}>
                  <ThemedText type="label">{item.medicationName}</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">{`${decimal(item.doseAmount)} ${item.doseUnit} • ${doseDetail(item)}`}</ThemedText>
                </View>
                <StatusPill label={INTAKE_STATUS_LABEL[item.status]} tone={PILL[item.status]} />
              </View>
            )) : <ThemedText type="body" themeColor="textSecondary" style={styles.empty}>Không có liều theo lịch trong ngày này.</ThemedText>}
          </ScrollView>
        </Animated.View>
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: ReportLayout.sheetMaxHeight,
    borderTopLeftRadius: Elly.sheetRadius, borderTopRightRadius: Elly.sheetRadius, overflow: 'hidden',
  },
  head: { paddingTop: Spacing.two, paddingLeft: Spacing.three, paddingRight: Spacing.two, paddingBottom: Spacing.twoHalf, gap: Spacing.two, borderBottomWidth: 1 },
  handle: { alignSelf: 'center', width: Elly.handleWidth, height: Elly.handleHeight, borderRadius: Elly.handleHeight / 2 },
  headRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one, marginTop: Spacing.two },
  icon: { width: ReportLayout.touchTarget, height: ReportLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  body: { padding: Spacing.three, gap: Spacing.two },
  dose: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf, padding: Spacing.twoHalf, borderWidth: 1, borderRadius: Radius.card },
  time: { fontFamily: Fonts.bold, minWidth: Spacing.six - Spacing.three },
  rule: { width: 1, alignSelf: 'stretch' },
  flex: { flex: 1, minWidth: 0 },
  empty: { textAlign: 'center', paddingVertical: Spacing.four },
});
