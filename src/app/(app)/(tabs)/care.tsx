import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { NotificationBell } from '@/components/notification-bell';
import { StatusPill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AiLayout, Header, HomeLayout, Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';
import { useTheme } from '@/hooks/use-theme';
import { getAiConversations } from '@/services/api';
export default function CareScreen() {
  const theme = useTheme();
  const bottom = useTabContentInset();
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const [count, setCount] = useState<number>();
  useEffect(() => {
    if (!focused) return;
    let active = true;
    getAiConversations({ page: 0, size: 1 }).then((page) => { if (active) setCount(page.totalElements); }, () => { if (active) setCount(undefined); });
    return () => { active = false; };
  }, [focused]);
  // Same header as Profile, so the tab has the bell and content no longer scrolls under the status bar.
  return <ThemedView style={styles.screen}>
    <ThemedView type="surface" style={[styles.header, { paddingTop: top, borderBottomColor: theme.border }]}>
      <View style={styles.headerBar}><ThemedText type="subheading" accessibilityRole="header" style={styles.flex}>Chăm sóc</ThemedText><NotificationBell /></View>
    </ThemedView>
    <ScrollView contentContainerStyle={[styles.content, { paddingTop: Spacing.four, paddingBottom: bottom }]}>
    <ThemedView type="surface" style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      <View style={styles.row}><Image source={require('@/assets/images/mascot/mascot-heart.png')} style={styles.heart} accessibilityElementsHidden /><View style={styles.flex}><ThemedText type="cardTitle" accessibilityRole="header">Trợ lý AI (Elly)</ThemedText><ThemedText type="caption" themeColor="textSecondary">Hỏi về sức khỏe, thuốc và cách chăm sóc người lớn tuổi. Có thể gửi kèm tối đa 3 ảnh.</ThemedText></View></View>
      <Button label="Hỏi Elly" onPress={() => router.push('/ai/new')} />
      <Pressable accessibilityRole="button" accessibilityLabel="Cuộc trò chuyện đã lưu" onPress={() => router.push('/ai')} style={[styles.saved, { borderTopColor: theme.border }]}><ThemedText type="label" style={styles.flex}>Cuộc trò chuyện đã lưu</ThemedText>{count ? <ThemedText type="caption" themeColor="textSecondary">{count}</ThemedText> : null}<Icon name="chevron-right" color={theme.textSecondary} /></Pressable>
    </ThemedView>
    <View style={styles.intro}><Image source={require('@/assets/images/mascot/mascot-care.png')} style={styles.care} accessibilityElementsHidden /><StatusPill label="Sắp ra mắt" tone="secondary" /><ThemedText type="subheading" style={styles.center}>Đặt người chăm sóc & y tá tại nhà</ThemedText><ThemedText type="body" themeColor="textSecondary" style={styles.center}>Dịch vụ đặt người chăm sóc và y tá tại nhà sẽ sớm có mặt.</ThemedText></View>
    <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">Bạn sẽ có thể</ThemedText>
    <ListCard><ListRow title="Chọn người đã được xác minh" subtitle="Y tá, điều dưỡng có chứng chỉ hành nghề." leading={<Icon name="health-and-safety" color={theme.primary} />} /><ListRow divided title="Đặt lịch theo giờ hoặc theo ca" subtitle="Từ một buổi đến đồng hành dài hạn." leading={<Icon name="calendar-month" color={theme.secondary} />} /><ListRow divided title="Xem nhật ký mỗi ca" subtitle="Người chăm sóc ghi lại việc đã làm trong ngày." leading={<Icon name="notes" color={theme.primary} />} /></ListCard>
  </ScrollView></ThemedView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingLeft: Spacing.three, paddingRight: Spacing.two, borderBottomWidth: 1 },
  headerBar: { minHeight: Header.height, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  content: { flexGrow: 1, paddingHorizontal: Spacing.three, gap: Spacing.four },
  card: { paddingHorizontal: Spacing.three, paddingTop: HomeLayout.cardPadding, paddingBottom: Spacing.twoHalf, gap: Spacing.three, borderRadius: Radius.card, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.twoHalf }, flex: { flex: 1, gap: Spacing.one },
  heart: { width: AiLayout.heart, height: AiLayout.heart }, saved: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: AiLayout.touchTarget, borderTopWidth: 1 },
  intro: { alignItems: 'center', paddingHorizontal: Spacing.three, gap: Spacing.twoHalf },
  care: { width: AiLayout.care, height: AiLayout.care }, center: { textAlign: 'center' },
});
