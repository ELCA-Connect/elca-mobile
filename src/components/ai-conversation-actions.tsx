import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AiLayout, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { archiveAiConversation, renameAiConversation, type AiConversation } from '@/services/api';
import { ApiError } from '@/utils/api-request';
import { aiErrorText, validateAiTitle } from '@/utils/ai-chat';

export function AiConversationActions({ conversation, onClose, onReload, onArchived }: {
  conversation: AiConversation; onClose: () => void; onReload: () => Promise<void>; onArchived: () => void;
}) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const [title, setTitle] = useState(conversation.title);
  const [error, setError] = useState<string>();
  const [fieldError, setFieldError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const input = useRef<TextInputInstance>(null);
  const [archiving, setArchiving] = useState(false);
  async function act(archive: boolean) {
    if (pending.current) return;
    const invalid = archive ? undefined : validateAiTitle(title);
    if (invalid) { setFieldError(invalid); input.current?.focus(); return; }
    pending.current = true; setBusy(true); setError(undefined); setFieldError(undefined);
    try {
      if (archive) {
        await archiveAiConversation(conversation.conversationId, conversation.version);
        onArchived();
      } else {
        await renameAiConversation(conversation.conversationId, { title: title.trim(), version: conversation.version });
        await onReload(); onClose();
      }
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : undefined;
      if (code === 'AI_CONVERSATION_NOT_FOUND') { onArchived(); return; }
      if (code === 'AI_CONVERSATION_VERSION_CONFLICT') {
        try { await onReload(); }
        catch { setError('Cuộc trò chuyện đã thay đổi nhưng chưa tải lại được. Vui lòng đóng và mở lại.'); return; }
      }
      if (!archive && caught instanceof ApiError && caught.errors.some((item) => item.field === 'title')) {
        setFieldError('Tên cuộc trò chuyện phải có từ 1 đến 200 ký tự.'); input.current?.focus();
      } else setError(code?.startsWith('AI_') ? aiErrorText(code) : caught instanceof ApiError ? caught.message : 'Không lưu được thay đổi. Vui lòng thử lại.');
    } finally { pending.current = false; setBusy(false); }
  }
  const close = () => { if (!busy) onClose(); };
  return <>
    <Modal visible transparent animationType={reduced ? 'none' : 'fade'} onRequestClose={close}>
      <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable accessibilityLabel="Đóng" onPress={close} style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }]} />
        <ThemedView type="surface" style={[styles.sheet, { paddingBottom: bottom + Spacing.three }]} accessibilityViewIsModal>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <ThemedText type="subheading" accessibilityRole="header">Cuộc trò chuyện</ThemedText>
            <TextField ref={input} label="Tên cuộc trò chuyện" value={title} onChangeText={setTitle} maxLength={200} error={fieldError} editable={!busy} helper={`${title.length}/200 • Mặc định là câu hỏi đầu tiên.`} />
            {error ? <ThemedText type="caption" themeColor="error" accessibilityRole="alert">{error}</ThemedText> : null}
            <Button label={busy ? 'Đang lưu…' : 'Lưu tên'} loading={busy} onPress={() => act(false)} />
            <Button variant="danger" label="Lưu trữ cuộc trò chuyện" disabled={busy} onPress={() => { setError(undefined); setArchiving(true); }} />
            <ThemedText type="micro" themeColor="textSecondary">Sẽ không còn trong danh sách và không gửi thêm câu hỏi được.</ThemedText>
            <Button variant="outline" label="Đóng" disabled={busy} onPress={close} />
          </ScrollView>
        </ThemedView>
      </KeyboardAvoidingView>
    </Modal>
    <ConfirmDialog visible={archiving} title="Lưu trữ cuộc trò chuyện?" message="Cuộc trò chuyện sẽ không còn trong danh sách và không gửi thêm câu hỏi được." confirmLabel="Lưu trữ" busy={busy} error={error} onCancel={() => setArchiving(false)} onConfirm={() => act(true)} />
  </>;
}
const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: AiLayout.sheetMaxHeight, borderTopLeftRadius: Radius.card, borderTopRightRadius: Radius.card },
  content: { padding: Spacing.three, gap: Spacing.three },
});
