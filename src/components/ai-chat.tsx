import { Stack, router, useIsFocused } from 'expo-router';
import { Image } from 'expo-image';
import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AiComposer } from '@/components/ai-composer';
import { AiConversationActions } from '@/components/ai-conversation-actions';
import { AiMessage } from '@/components/ai-message';
import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AiLayout, Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getAiConversation, sendAiChat, type AiConversationDetail, type AiMessage as Message } from '@/services/api';
import { ApiError } from '@/utils/api-request';
import { clearAiDraft, readAiDraft, saveAiDraft } from '@/services/ai-draft';
import { aiErrorText, isAiDraft, makeAiHandoff, makeAiPrompt, mergeAiMessages, validateAiPrompt, type AiImage, type AiPrompt } from '@/utils/ai-chat';

type Failed = { prompt: AiPrompt; error: string };
const SUGGESTIONS = ['Nhịp tim bình thường của người lớn tuổi là bao nhiêu?', 'Làm sao giúp người lớn tuổi ngủ ngon hơn?', 'Quên một liều thuốc huyết áp thì nên làm gì?'];

/** Set when the chat sits inside the quick-ask popup instead of its own screen. */
export type AiChatEmbed = {
  /** The first answer gave an id, or the conversation is gone (undefined): the popup re-keys the chat. */
  onConversation: (conversationId?: string) => void;
  /** Before the first question: `before`, then `suggestions` as chips that send themselves, then `after`. */
  before: ReactNode;
  suggestions: string[];
  after: ReactNode;
};

export function AiChat({ conversationId, embedded }: { conversationId?: string; embedded?: AiChatEmbed }) {
  const [initial] = useState(() => readAiDraft(conversationId));
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const focused = useIsFocused();
  const [data, setData] = useState<AiConversationDetail>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState(initial?.text ?? '');
  const [images, setImages] = useState<AiImage[]>(initial?.images ?? []);
  const [formError, setFormError] = useState<string>();
  const [local, setLocal] = useState<Message[]>(initial?.local ?? []);
  const [failures, setFailures] = useState<Failed[]>(initial?.failures ?? []);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const mounted = useRef(false);
  const refreshedImages = useRef(new Set<string>());
  const [firstRetry, setFirstRetry] = useState<AiPrompt>();
  const [actions, setActions] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const nearBottom = useRef(true);
  useEffect(() => { mounted.current = true; clearAiDraft(conversationId); return () => { mounted.current = false; }; }, [conversationId]);
  // The popup's setter is a stable module function; the full-screen chat navigates instead.
  const leave = embedded?.onConversation;
  const apply = (found: AiConversationDetail) => setData((previous) => !previous || found.conversation.version >= previous.conversation.version ? found : previous);
  useEffect(() => {
    if (!conversationId || !focused) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const found = await getAiConversation(conversationId!);
        if (!active) return;
        apply(found); setError(undefined);
        if (found.messages.some((item) => item.status === 'PROCESSING')) timer = setTimeout(read, AiLayout.pollInterval);
      } catch (caught) {
        if (!active) return;
        if (caught instanceof ApiError && caught.code === 'AI_CONVERSATION_NOT_FOUND') { if (leave) leave(undefined); else router.replace('/ai'); return; }
        // GET answers 409 for an archived conversation: the popup starts a new one, the full screen says why.
        if (caught instanceof ApiError && caught.code === 'AI_CONVERSATION_ARCHIVED') { if (leave) leave(undefined); else setError(aiErrorText(caught.code)); return; }
        setError(caught instanceof ApiError ? caught.message : 'Không tải được cuộc trò chuyện.');
      }
    }
    read();
    return () => { active = false; clearTimeout(timer); };
  }, [conversationId, focused, attempt, leave]);
  async function reload() {
    if (!conversationId) return;
    const found = await getAiConversation(conversationId);
    if (mounted.current) apply(found);
  }
  async function send(prompt: AiPrompt) {
    if (sending.current || data?.conversation.status === 'ARCHIVED') return;
    const invalid = validateAiPrompt(prompt.message, prompt.images);
    if (invalid) { setFormError(invalid); return; }
    sending.current = true; setBusy(true); setFormError(undefined); nearBottom.current = true;
    setFailures((previous) => previous.filter((item) => item.prompt.clientMessageId !== prompt.clientMessageId));
    const stamp = new Date().toISOString();
    setLocal((previous) => [...previous.filter((item) => item.clientMessageId !== prompt.clientMessageId), {
      messageId: prompt.clientMessageId, clientMessageId: prompt.clientMessageId, content: prompt.message,
      messageRole: 'USER', status: 'PROCESSING', sequenceNumber: Number.MAX_SAFE_INTEGER,
      modelName: null, errorCode: null, attachments: prompt.images.map((image, index) => ({
        attachmentId: `${prompt.clientMessageId}:${index}`, mediaFileId: '', originalFileName: image.name,
        mimeType: image.type, fileExtension: '', fileSize: image.size, fileType: 'IMAGE', displayOrder: index, readUrl: image.uri,
      })), createdAt: stamp, updatedAt: stamp,
    }]);
    try {
      const result = await sendAiChat(prompt);
      if (!mounted.current) return;
      if (isAiDraft(text, images, prompt)) { setText(''); setImages([]); }
      if (!conversationId) {
        saveAiDraft(result.conversationId, makeAiHandoff(result.conversationId, text, images, failures, local, prompt));
        if (embedded) embedded.onConversation(result.conversationId);
        else router.replace({ pathname: '/ai/[conversationId]', params: { conversationId: result.conversationId } });
      } else {
        // A duplicate response is reconciled with GET; never append an answer from both paths.
        try {
          await reload();
          setLocal((previous) => previous.filter((item) => item.clientMessageId !== prompt.clientMessageId));
        } catch {
          setError('Câu hỏi đã gửi. Không tải được câu trả lời; hãy thử tải lại.');
        }
        setAttempt((value) => value + 1);
      }
    } catch (caught) {
      if (!mounted.current) return;
      const code = caught instanceof ApiError ? caught.code : undefined;
      if (code === 'AI_CONVERSATION_NOT_FOUND') { if (embedded) embedded.onConversation(undefined); else router.replace('/ai'); return; }
      if (code === 'AI_CONVERSATION_ARCHIVED') { setAttempt((value) => value + 1); setError(aiErrorText(code)); }
      if (code === 'AI_MESSAGE_PROCESSING_CONFLICT' && conversationId) setAttempt((value) => value + 1);
      const message = caught instanceof ApiError && caught.status >= 500 && !code?.startsWith('AI_') ? 'Elly tạm thời không hoạt động.' : aiErrorText(code);
      setLocal((previous) => previous.map((item) => item.clientMessageId === prompt.clientMessageId ? { ...item, status: 'FAILED' } : item));
      setFailures((previous) => [...previous.filter((item) => item.prompt.clientMessageId !== prompt.clientMessageId), { prompt, error: message }]);
    } finally { sending.current = false; if (mounted.current) setBusy(false); }
  }
  const messages = mergeAiMessages(data?.messages ?? [], local);
  const waiting = busy || !!data?.messages.some((item) => item.status === 'PROCESSING');
  const retry = (prompt: AiPrompt) => { if (!prompt.conversationId) setFirstRetry(prompt); else send(prompt); };
  const refreshImage = (attachmentId: string) => {
    if (!conversationId || refreshedImages.current.has(attachmentId)) return;
    refreshedImages.current.add(attachmentId); setAttempt((value) => value + 1);
  };
  return <ThemedView style={styles.screen}>
    {embedded ? null : <Stack.Screen options={{ title: data?.conversation.title || (conversationId ? 'Elly' : 'Cuộc trò chuyện mới'), headerRight: data?.conversation.status === 'ACTIVE' ? () => <Pressable accessibilityRole="button" accessibilityLabel="Tùy chọn cuộc trò chuyện" disabled={waiting} onPress={() => setActions(true)} style={styles.icon}><Icon name="more" color={theme.text} /></Pressable> : undefined }} />}
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView ref={scroll} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}
        onScroll={({ nativeEvent: event }) => { nearBottom.current = event.contentSize.height - event.layoutMeasurement.height - event.contentOffset.y < AiLayout.preview; }} scrollEventThrottle={16}
        onContentSizeChange={() => { if (nearBottom.current) scroll.current?.scrollToEnd({ animated: false }); }}>
        {error ? <ErrorNotice message={error} onRetry={() => { setError(undefined); setAttempt((value) => value + 1); }} /> : null}
        {conversationId && !data && !error ? <View accessibilityLabel="Đang tải cuộc trò chuyện" accessible><Skeleton width="100%" height={AiLayout.preview} radius={Radius.card} /></View> : null}
        {!conversationId && !messages.length && embedded ? <>
          {embedded.before}
          <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">Gợi ý</ThemedText>
          <View style={styles.chips}>{embedded.suggestions.map((question) => <Pressable key={question} accessibilityRole="button" onPress={() => send(makeAiPrompt(Crypto.randomUUID(), question, []))} style={({ pressed }) => [styles.chip, { backgroundColor: theme.surface, borderColor: theme.primary, opacity: pressed ? 0.7 : 1 }]}><ThemedText type="caption" themeColor="primary" style={styles.chipText}>{question}</ThemedText></Pressable>)}</View>
          {embedded.after}
        </> : null}
        {!conversationId && !messages.length && !embedded ? <>
          <Image source={require('@/assets/images/mascot/mascot-wave.png')} style={styles.wave} accessibilityElementsHidden />
          <ThemedText type="subheading" style={styles.center}>Bạn muốn hỏi Elly điều gì?</ThemedText>
          <ThemedText type="body" themeColor="textSecondary" style={styles.center}>Đặt câu hỏi về sức khỏe, thuốc hay cách chăm sóc. Có thể gửi kèm ảnh.</ThemedText>
          <ThemedText type="overline" themeColor="textSecondary">Gợi ý câu hỏi</ThemedText>
          <ListCard>{SUGGESTIONS.map((question, index) => <ListRow key={question} divided={index > 0} title={question} onPress={() => send(makeAiPrompt(Crypto.randomUUID(), question, []))} />)}</ListCard>
          <ThemedView style={[styles.notice, { backgroundColor: theme.secondarySoft }]}><ThemedText type="caption" themeColor="onSecondarySoft">Câu trả lời chỉ để tham khảo, không thay lời khuyên của bác sĩ. Khi khẩn cấp, gọi 115.</ThemedText><ThemedText type="caption" themeColor="onSecondarySoft">Elly không đọc hồ sơ người thân trong app. Hãy kể tuổi, bệnh nền và thuốc đang dùng nếu cần.</ThemedText></ThemedView>
        </> : null}
        {messages.map((message) => {
          const completed = data?.messages.some((item) => item.messageRole === 'ASSISTANT' && item.clientMessageId === message.clientMessageId && item.status === 'COMPLETED');
          const failed = completed ? undefined : failures.find((item) => item.prompt.clientMessageId === message.clientMessageId);
          const serverFailure = message.messageRole === 'USER' && (message.status === 'FAILED' || data?.messages.some((item) => item.messageRole === 'ASSISTANT' && item.clientMessageId === message.clientMessageId && item.status === 'FAILED'));
          const payload = failed?.prompt ?? (serverFailure && conversationId ? makeAiPrompt(message.clientMessageId, message.content, message.attachments.map((image) => ({ uri: image.readUrl, name: image.originalFileName, type: image.mimeType, size: image.fileSize })), conversationId) : undefined);
          return <View key={message.messageId} style={styles.message}>
            <AiMessage message={message} onImageError={refreshImage} />
            {message.messageRole === 'USER' && payload && data?.conversation.status !== 'ARCHIVED' ? <View style={styles.failure}><ThemedText type="caption" themeColor="warningStrong" accessibilityRole="alert">{failed?.error ?? aiErrorText(data?.messages.find((item) => item.clientMessageId === message.clientMessageId && item.messageRole === 'ASSISTANT')?.errorCode ?? undefined)}</ThemedText><Button variant="outline" label="Thử lại" disabled={waiting} onPress={() => retry(payload)} /></View> : null}
          </View>;
        })}
        {busy ? <AiMessage message={{ messageId: 'waiting', messageRole: 'ASSISTANT', status: 'PROCESSING', content: '', sequenceNumber: 0, clientMessageId: '', modelName: null, errorCode: null, attachments: [], createdAt: '', updatedAt: '' }} /> : null}
        {data?.conversation.status === 'ARCHIVED' ? <ThemedText type="body" themeColor="textSecondary">{aiErrorText('AI_CONVERSATION_ARCHIVED')}</ThemedText> : null}
      </ScrollView>
      {(!conversationId || data?.conversation.status === 'ACTIVE') ? <AiComposer text={text} images={images} busy={waiting} bottom={bottom} error={formError} onText={setText} onImages={setImages} onError={setFormError} onSend={() => send(makeAiPrompt(Crypto.randomUUID(), text, images, conversationId))} /> : null}
    </KeyboardAvoidingView>
    {actions && data ? <AiConversationActions conversation={data.conversation} onClose={() => setActions(false)} onReload={reload} onArchived={() => router.replace('/ai')} /> : null}
    <ConfirmDialog visible={!!firstRetry} title="Gửi lại câu hỏi đầu tiên?" message="App chưa nhận được mã hội thoại. Gửi lại có thể tạo cuộc trò chuyện mới và câu trả lời trùng." confirmLabel="Gửi lại" confirmVariant="primary" busy={busy} onCancel={() => setFirstRetry(undefined)} onConfirm={() => { const prompt = firstRetry; setFirstRetry(undefined); if (prompt) send(prompt); }} />
  </ThemedView>;
}
const styles = StyleSheet.create({
  screen: { flex: 1 }, content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.three },
  icon: { width: AiLayout.touchTarget, height: AiLayout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  wave: { width: AiLayout.wave, height: AiLayout.wave, alignSelf: 'center' }, center: { textAlign: 'center' },
  notice: { padding: Spacing.three, borderRadius: Radius.card, gap: Spacing.two },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: { minHeight: AiLayout.touchTarget, justifyContent: 'center', paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: AiLayout.composerRadius, borderWidth: 1 },
  chipText: { fontFamily: Fonts.medium },
  message: { gap: Spacing.two }, failure: { alignSelf: 'flex-end', maxWidth: AiLayout.bubbleWidth, gap: Spacing.two },
});
