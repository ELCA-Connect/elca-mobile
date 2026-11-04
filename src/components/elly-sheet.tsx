import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, ReduceMotion, SlideInDown } from 'react-native-reanimated';

import { AiChat } from '@/components/ai-chat';
import { AiMessage } from '@/components/ai-message';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { ThemedText } from '@/components/themed-text';
import { AiLayout, Elly, Fonts, Spacing } from '@/constants/theme';
import { useElly } from '@/hooks/use-elly';
import { useTheme } from '@/hooks/use-theme';
import { getAiConversations, type AiConversation } from '@/services/api';
import { closeElly, setEllyConversation } from '@/services/elly';

// The artboard's three questions; tapping one sends it (AiChat draws them as chips).
const SUGGESTIONS = ['Quên một liều thuốc thì làm gì?', 'Huyết áp bao nhiêu là cao?', 'Giúp người lớn tuổi ngủ ngon hơn'];
const GREETING = 'Chào bạn, mình là Elly. Bạn muốn hỏi gì về sức khỏe, thuốc hay cách chăm sóc người thân?';

/**
 * Quick-ask Elly over the tabs (artboard AiChatSheet). Mounted once by the tabs layout and opened
 * by the Elly button on the tab bar. The conversation it holds survives closing, until sign-out.
 * An overlay in the app's own window, not a `Modal`: on Android the Modal's window sometimes laid
 * out 195 px short on its first open, leaving the composer under the tab bar.
 */
export function EllySheet() {
  const theme = useTheme();
  const { open, conversationId } = useElly();
  const [latest, setLatest] = useState<AiConversation>();
  const title = useRef<React.ComponentRef<typeof View>>(null);

  useEffect(() => {
    if (!open || conversationId) return;
    let active = true;
    getAiConversations({ page: 0, size: 1 }).then(
      (page) => { if (active) setLatest(page.content[0]); },
      () => { if (active) setLatest(undefined); },
    );
    return () => { active = false; };
  }, [open, conversationId]);

  // Screen readers start at the sheet's title rather than the screen behind it.
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => { if (title.current) AccessibilityInfo.sendAccessibilityEvent(title.current, 'focus'); }, Elly.sheetDuration);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { closeElly(); return true; });
    return () => back.remove();
  }, [open]);

  const go = (href: Href) => { closeElly(); router.push(href); };
  const full = () => go(conversationId ? { pathname: '/ai/[conversationId]', params: { conversationId } } : '/ai/new');

  if (!open) return null;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Animated.View entering={FadeIn.duration(Elly.scrimDuration).reduceMotion(ReduceMotion.System)}
        style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Đóng Elly" onPress={closeElly} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <Animated.View accessibilityViewIsModal
        entering={SlideInDown.duration(Elly.sheetDuration).easing(Easing.bezier(...Elly.sheetEasing)).reduceMotion(ReduceMotion.System)}
        style={[styles.sheet, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
          <View aria-hidden style={[styles.handle, { backgroundColor: theme.outline }]} />
          <View style={styles.headerRow}>
            <Image source={require('@/assets/images/mascot/mascot-avatar.png')} style={[styles.avatar, { backgroundColor: theme.backgroundSelected }]} accessibilityElementsHidden />
            <View ref={title} accessible accessibilityRole="header" style={styles.flex}>
              <ThemedText type="cardTitle">Elly</ThemedText>
              <ThemedText type="micro" themeColor="textSecondary">Trợ lý AI • chỉ để tham khảo</ThemedText>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Mở toàn màn hình" onPress={full} style={styles.icon}>
              <Icon name="open-in-full" color={theme.textSecondary} />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={closeElly} style={styles.icon}>
              <Icon name="close" color={theme.textSecondary} />
            </Pressable>
          </View>
        </View>
        <AiChat key={conversationId ?? 'new'} conversationId={conversationId} embedded={{
          onConversation: setEllyConversation,
          before: <AiMessage message={{ messageId: 'greeting', messageRole: 'ASSISTANT', status: 'COMPLETED', content: GREETING, sequenceNumber: 0, clientMessageId: '', modelName: null, errorCode: null, attachments: [], createdAt: '', updatedAt: '' }} />,
          suggestions: SUGGESTIONS,
          after: (
            <>
              {latest ? (
                <ListCard>
                  <ListRow title={latest.title} subtitle="Tiếp tục cuộc trò chuyện gần nhất"
                    leading={<Icon name="history" color={theme.primary} />}
                    onPress={() => go({ pathname: '/ai/[conversationId]', params: { conversationId: latest.conversationId } })} />
                </ListCard>
              ) : null}
              <Pressable accessibilityRole="link" onPress={() => go('/ai')} style={styles.link}>
                <ThemedText type="caption" themeColor="primary" style={styles.linkText}>Xem tất cả cuộc trò chuyện</ThemedText>
              </Pressable>
              <ThemedText type="micro" themeColor="textSecondary" style={styles.center}>
                Elly không đọc hồ sơ người thân trong app. Khi khẩn cấp, gọi 115.
              </ThemedText>
            </>
          ),
        }} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: Elly.sheetHeight,
    borderTopLeftRadius: Elly.sheetRadius, borderTopRightRadius: Elly.sheetRadius, overflow: 'hidden',
  },
  header: { paddingTop: Spacing.two, paddingLeft: Spacing.three, paddingRight: Spacing.two, paddingBottom: Spacing.two, gap: Spacing.one, borderBottomWidth: 1 },
  handle: { alignSelf: 'center', width: Elly.handleWidth, height: Elly.handleHeight, borderRadius: Elly.handleHeight / 2 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf },
  avatar: { width: Elly.avatar, height: Elly.avatar, borderRadius: Elly.avatar / 2 },
  flex: { flex: 1 },
  icon: { width: AiLayout.touchTarget, height: AiLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: Fonts.medium },
  link: { alignSelf: 'flex-start', minHeight: AiLayout.touchTarget, justifyContent: 'center' },
  center: { textAlign: 'center' },
});
