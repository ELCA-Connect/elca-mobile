import { useLocalSearchParams } from 'expo-router';
import { AiChat } from '@/components/ai-chat';
export default function ConversationScreen() {
  const { conversationId } = useLocalSearchParams<{ conversationId: string }>();
  return <AiChat key={conversationId} conversationId={conversationId} />;
}
