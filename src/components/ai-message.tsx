import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { AiLayout, Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { AiMessage as Message } from '@/services/api';

export function AiMessage({ message, onImageError }: { message: Message; onImageError?: (attachmentId: string) => void }) {
  const theme = useTheme();
  const user = message.messageRole === 'USER';
  const waiting = message.status === 'PROCESSING' && !user;
  return <View style={[styles.row, user && styles.userRow]}>
    {!user ? <Image source={require('@/assets/images/mascot/mascot-avatar.png')} style={styles.avatar} accessibilityElementsHidden /> : null}
    <View style={[styles.bubble, { backgroundColor: user ? theme.primary : theme.surface, borderColor: user ? theme.primary : theme.border }, user ? styles.user : styles.assistant]}>
      {!user ? <ThemedText type="micro" themeColor="textSecondary">{waiting ? 'Elly • Đang trả lời…' : 'Elly'}</ThemedText> : null}
      {waiting ? <View accessible accessibilityRole="progressbar" accessibilityLabel="Elly đang trả lời" style={styles.lines}><Skeleton width="100%" height={Spacing.three} /><Skeleton width="90%" height={Spacing.three} /><Skeleton width="70%" height={Spacing.three} /></View> : null}
      {message.content ? <ThemedText type="body" themeColor={user ? 'onPrimary' : 'text'}>{message.content.split(/(\*\*[^*]+\*\*)/g).map((part, index) => part.startsWith('**') && part.endsWith('**') ? <ThemedText key={index} type="body" themeColor={user ? 'onPrimary' : 'text'} style={styles.bold}>{part.slice(2, -2)}</ThemedText> : part)}</ThemedText> : null}
      {message.attachments.map((attachment) => <Image key={attachment.attachmentId} source={{ uri: attachment.readUrl }} contentFit="cover" style={styles.attachment} accessibilityLabel={attachment.originalFileName} onError={() => onImageError?.(attachment.attachmentId)} />)}
      {user ? <ThemedText type="micro" themeColor="onPrimary">{message.status === 'PROCESSING' ? 'Đang gửi…' : message.status === 'FAILED' ? 'Chưa gửi được' : 'Đã gửi'}</ThemedText> : null}
    </View>
  </View>;
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.two, maxWidth: AiLayout.bubbleWidth, alignSelf: 'flex-start' },
  userRow: { alignSelf: 'flex-end' },
  avatar: { width: AiLayout.avatar, height: AiLayout.avatar },
  bubble: { flexShrink: 1, padding: Spacing.twoHalf, borderRadius: AiLayout.bubbleRadius, borderWidth: 1, gap: Spacing.two },
  user: { borderBottomRightRadius: Spacing.one }, assistant: { borderTopLeftRadius: Spacing.one },
  lines: { gap: Spacing.two, minWidth: AiLayout.attachmentWidth },
  attachment: { width: AiLayout.attachmentWidth, height: AiLayout.attachmentHeight, maxWidth: '100%', borderRadius: AiLayout.bubbleRadius },
  bold: { fontFamily: Fonts.bold },
});
