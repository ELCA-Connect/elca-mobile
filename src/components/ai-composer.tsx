import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { AiLayout, Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { validateAiPrompt, type AiImage } from '@/utils/ai-chat';

export function AiComposer({ text, images, busy, bottom, error, onText, onImages, onError, onSend }: {
  text: string; images: AiImage[]; busy: boolean; bottom: number; error?: string;
  onText: (value: string) => void; onImages: (value: AiImage[]) => void; onError: (value: string | undefined) => void; onSend: () => void;
}) {
  const theme = useTheme();
  async function pick() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 3 - images.length });
      if (result.canceled) return;
      const next = [...images, ...result.assets.map((asset) => ({ uri: asset.uri, name: asset.fileName ?? 'image', type: asset.mimeType ?? '', size: asset.fileSize ?? NaN }))];
      const failed = validateAiPrompt(text || ' ', next);
      if (failed) onError(failed);
      else { onImages(next); onError(undefined); }
    } catch { onError('Không mở được ảnh. Vui lòng thử lại.'); }
  }
  return <ThemedView type="surface" style={[styles.wrap, { paddingBottom: bottom + Spacing.two, borderTopColor: theme.border }]}>
    {images.length ? <View style={styles.previews}>{images.map((image, index) => <View key={`${image.uri}:${index}`}>
      <Image source={{ uri: image.uri }} style={styles.preview} contentFit="cover" />
      <Pressable accessibilityRole="button" accessibilityLabel={`Bỏ ảnh ${index + 1}`} disabled={busy} onPress={() => onImages(images.filter((_, i) => i !== index))} style={[styles.remove, { backgroundColor: theme.surface }]}><Icon name="close" color={theme.text} /></Pressable>
    </View>)}<ThemedText type="micro" themeColor="textSecondary">{images.length}/3 ảnh</ThemedText></View> : null}
    {error ? <ThemedText type="caption" themeColor="warningStrong" accessibilityRole="alert">{error}</ThemedText> : null}
    <View style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Thêm ảnh" accessibilityState={{ disabled: busy || images.length >= 3 }} disabled={busy || images.length >= 3} onPress={pick} style={styles.icon}><Icon name="photo-camera" color={busy || images.length >= 3 ? theme.outline : theme.primary} /></Pressable>
      <TextInput accessibilityLabel="Câu hỏi" placeholder={busy ? 'Chờ Elly trả lời xong…' : 'Nhập câu hỏi…'} placeholderTextColor={theme.placeholder} multiline maxLength={4000} editable={!busy} value={text} onChangeText={onText} style={[styles.input, { color: theme.text, borderColor: theme.outline }]} />
      <Pressable accessibilityRole="button" accessibilityLabel="Gửi" accessibilityState={{ disabled: busy || !!validateAiPrompt(text, images) }} disabled={busy || !!validateAiPrompt(text, images)} onPress={onSend} style={[styles.icon, { backgroundColor: busy || validateAiPrompt(text, images) ? theme.neutralSoft : theme.primary }]}><Icon name="arrow-forward" color={busy || validateAiPrompt(text, images) ? theme.textSecondary : theme.onPrimary} /></Pressable>
    </View>
    {text.length >= 3600 ? <ThemedText type="micro" themeColor="textSecondary">{text.length}/4.000 ký tự</ThemedText> : null}
  </ThemedView>;
}
const styles = StyleSheet.create({
  wrap: { paddingHorizontal: Spacing.twoHalf, paddingTop: Spacing.twoHalf, borderTopWidth: 1, gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  icon: { width: AiLayout.touchTarget, height: AiLayout.touchTarget, alignItems: 'center', justifyContent: 'center', borderRadius: AiLayout.composerRadius },
  input: { flex: 1, minHeight: AiLayout.touchTarget, maxHeight: AiLayout.composerMaxHeight, borderWidth: 1, borderRadius: AiLayout.composerRadius, paddingHorizontal: Spacing.three, paddingVertical: Spacing.twoHalf, fontFamily: Fonts.regular, fontSize: Spacing.three },
  previews: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: Spacing.two },
  preview: { width: AiLayout.preview, height: AiLayout.preview, borderRadius: Radius.button },
  remove: { position: 'absolute', right: 0, top: 0, width: AiLayout.touchTarget, height: AiLayout.touchTarget, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
});
