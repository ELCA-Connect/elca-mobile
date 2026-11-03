import { Stack, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { PushPrompt } from '@/components/push-prompt';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, Spacing, cardShadow } from '@/constants/theme';
import { usePagedList } from '@/hooks/use-paged-list';
import { useTheme } from '@/hooks/use-theme';
import { useUnreadCount } from '@/hooks/use-unread-count';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from '@/services/api';
import { openNotification } from '@/services/notification-links';
import { clearUnread, decrementUnread, refreshUnread } from '@/services/unread';
import { errorMessage } from '@/utils/api-request';
import {
  FILTERS,
  filterQuery,
  groupByDay,
  inboxSource,
  notificationLabel,
  notificationTarget,
  severityTone,
  subline,
  typeIcon,
  type Filter,
} from '@/utils/notifications';

// The icon tile of a row: background and icon colour per severity tone.
const TILE = {
  primary: { background: 'backgroundSelected', icon: 'primary' },
  warning: { background: 'warningSoft', icon: 'warningStrong' },
  emergency: { background: 'emergencySoft', icon: 'emergency' },
} as const;

export default function NotificationsScreen() {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const focused = useIsFocused();
  const unread = useUnreadCount();
  const [filter, setFilter] = useState<Filter>('ALL');
  // Counts each return to the screen (and each "Đọc tất cả"), so the list reads again.
  const [seen, setSeen] = useState({ focused, visit: 0 });
  if (seen.focused !== focused) setSeen({ focused, visit: seen.visit + (focused ? 1 : 0) });
  // ponytail: a new key starts the list over with its skeleton, as in AppointmentPane.
  const list = usePagedList(`${filter}:${seen.visit}`, (page) =>
    getNotifications({ ...filterQuery(filter), page, size: 20 }),
  );
  // Opened here before the list reads again.
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState<string>();

  useEffect(() => {
    if (focused) refreshUnread();
  }, [focused]);

  function open(item: AppNotification) {
    if (!item.read && !readIds.has(item.notificationId)) {
      setReadIds(new Set(readIds).add(item.notificationId));
      decrementUnread();
      // Marking read again is harmless, and the next read of the list corrects the dot.
      markNotificationRead(item.notificationId).catch(() => {});
    }
    const target = notificationTarget(inboxSource(item));
    if (target.kind !== 'inbox') openNotification(target);
  }

  async function readAll() {
    if (markingAll) return;
    setMarkingAll(true);
    setActionError(undefined);
    try {
      await markAllNotificationsRead();
      clearUnread();
      setSeen((current) => ({ ...current, visit: current.visit + 1 }));
    } catch (caught) {
      setActionError(errorMessage(caught));
    } finally {
      setMarkingAll(false);
    }
  }

  const now = new Date();
  const groups = groupByDay(list.items, now);
  const options = FILTERS.map((option) =>
    option.value === 'UNREAD' && unread ? { ...option, label: `Chưa đọc (${unread})` } : option,
  );
  // Before the first page arrives the pager is neither loading nor done.
  const waiting = list.loading || (!list.done && !list.items.length && !list.error);
  const empty = list.done && !list.items.length && !list.error;

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight:
            unread > 0
              ? () => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: markingAll }}
                    disabled={markingAll}
                    hitSlop={8}
                    style={styles.headerButton}
                    onPress={readAll}>
                    <ThemedText type="label" themeColor="primary">
                      Đọc tất cả
                    </ThemedText>
                  </Pressable>
                )
              : undefined,
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        <PushPrompt />
        <ChoiceChips
          label="Lọc thông báo"
          labelHidden
          options={options}
          value={filter}
          onChange={(value) => setFilter(value as Filter)}
        />
        {actionError ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            {actionError}
          </ThemedText>
        ) : null}
        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">
              {group.title}
            </ThemedText>
            <ThemedView
              type="surface"
              style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
              {group.items.map((item, index) => {
                const read = item.read || readIds.has(item.notificationId);
                const tile = TILE[severityTone(item.severity)];
                return (
                  <Pressable
                    key={item.notificationId}
                    accessibilityRole="button"
                    accessibilityLabel={notificationLabel(item, read, now)}
                    onPress={() => open(item)}
                    style={({ pressed }) => [
                      styles.row,
                      index > 0 && styles.divided,
                      { borderTopColor: theme.border },
                      pressed && styles.pressed,
                    ]}>
                    <View style={[styles.tile, { backgroundColor: theme[tile.background] }]}>
                      <Icon name={typeIcon(item.type)} color={theme[tile.icon]} />
                    </View>
                    <View style={styles.text}>
                      <ThemedText type="label" style={!read && styles.unread}>
                        {item.title}
                      </ThemedText>
                      {item.body ? (
                        <ThemedText type="caption" themeColor="textSecondary">
                          {item.body}
                        </ThemedText>
                      ) : null}
                      <ThemedText type="micro" themeColor="textSecondary">
                        {subline(item, now)}
                      </ThemedText>
                    </View>
                    {read ? null : <View style={[styles.dot, { backgroundColor: theme.primary }]} />}
                  </Pressable>
                );
              })}
            </ThemedView>
          </View>
        ))}
        {waiting ? (
          <View accessible accessibilityLabel="Đang tải thông báo" style={styles.group}>
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} width="100%" height={72} radius={Radius.card} />
            ))}
          </View>
        ) : null}
        {list.error ? <ErrorNotice message={list.error} onRetry={list.more} /> : null}
        {empty ? (
          filter === 'UNREAD' ? (
            <EmptyState
              icon="notifications"
              title="Bạn đã đọc hết thông báo"
              message="Thông báo mới sẽ hiện ở đây."
            />
          ) : (
            <EmptyState
              icon="notifications"
              title="Chưa có thông báo nào"
              message="Nhắc uống thuốc và nhắc lịch khám sẽ hiện ở đây."
            />
          )
        ) : null}
        {!list.done && list.items.length > 0 && !list.loading && !list.error ? (
          <Button variant="outline" label="Xem thông báo cũ hơn" onPress={list.more} />
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  group: { gap: Spacing.two },
  card: { borderWidth: 1, borderRadius: Radius.card, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.twoHalf,
    minHeight: 72,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
  },
  divided: { borderTopWidth: 1 },
  pressed: { opacity: 0.7 },
  tile: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: Spacing.half },
  unread: { fontFamily: Fonts.bold },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    flexShrink: 0,
    marginTop: Spacing.one + Spacing.half,
  },
  headerButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
