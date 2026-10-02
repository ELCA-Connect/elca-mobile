import { Link } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function WelcomeScreen() {
  return (
    <ThemedView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <ThemedText type="heading">Chào mừng</ThemedText>
      <Link href="/sign-in">
        <ThemedText type="linkPrimary">Bắt đầu</ThemedText>
      </Link>
    </ThemedView>
  );
}
