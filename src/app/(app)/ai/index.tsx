import { router, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AiLayout, Radius, Spacing } from '@/constants/theme';
import { usePagedList } from '@/hooks/use-paged-list';
import { useTheme } from '@/hooks/use-theme';
import { getAiConversations } from '@/services/api';
import { timeOf } from '@/utils/format';
import { dayGroup, groupByDay } from '@/utils/notifications';
export default function ConversationsScreen() {
  const focused = useIsFocused();
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [seen, setSeen] = useState({ focused, visit: 0 });
  if (seen.focused !== focused) setSeen({ focused, visit: seen.visit + (focused ? 1 : 0) });
  const list = usePagedList(`ai:${seen.visit}`, (page) => getAiConversations({ page, size: 20 }));
  const groups = groupByDay(list.items.map((item) => ({ ...item, occurredAt: item.lastMessageAt ?? item.createdAt })));
  const waiting = list.loading || (!list.done && !list.items.length && !list.error);
  const create = () => router.push('/ai/new');
  return <ThemedView style={styles.screen}><ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
    <Button label="Cuộc trò chuyện mới" onPress={create} />
    {groups.map((group) => <View key={group.title} style={styles.group}><ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">{group.title}</ThemedText>
      <ListCard>{group.items.map((item, index) => <ListRow key={item.conversationId} divided={index > 0} title={item.title} subtitle={dayGroup(item.occurredAt) === 'Trước đó' ? new Date(item.occurredAt).toLocaleDateString('vi-VN') : `${dayGroup(item.occurredAt) === 'Hôm qua' ? 'Hôm qua, ' : ''}${timeOf(item.occurredAt)}`} leading={<View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}><Icon name="chat" color={theme.primary} /></View>} trailing={<Icon name="chevron-right" color={theme.textSecondary} />} onPress={() => router.push({ pathname: '/ai/[conversationId]', params: { conversationId: item.conversationId } })} />)}</ListCard>
    </View>)}
    {waiting ? <View style={styles.group} accessible accessibilityLabel="Đang tải cuộc trò chuyện">{[0, 1, 2].map((index) => <Skeleton key={index} width="100%" height={AiLayout.preview} radius={Radius.card} />)}</View> : null}
    {list.error ? <ErrorNotice message={list.error} onRetry={list.more} /> : null}
    {list.done && !list.items.length && !list.error ? <EmptyState icon="chat" title="Chưa có cuộc trò chuyện nào" message="Hỏi Elly về sức khỏe và cách chăm sóc người lớn tuổi." action={{ label: 'Hỏi Elly', onPress: create }} /> : null}
    {!list.done && list.items.length > 0 && !list.loading && !list.error ? <Button variant="outline" label="Xem cuộc trò chuyện cũ hơn" onPress={list.more} /> : null}
    <ThemedText type="micro" themeColor="textSecondary" style={styles.privacy}>Cuộc trò chuyện chỉ bạn xem được. Người cùng theo dõi không thấy.</ThemedText>
  </ScrollView></ThemedView>;
}
const styles = StyleSheet.create({ screen: { flex: 1 }, content: { flexGrow: 1, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: Spacing.three }, group: { gap: Spacing.two }, tile: { width: AiLayout.avatar, height: AiLayout.avatar, borderRadius: AiLayout.avatar / 2, alignItems: 'center', justifyContent: 'center' }, privacy: { textAlign: 'center', marginTop: 'auto', paddingTop: Spacing.four } });
