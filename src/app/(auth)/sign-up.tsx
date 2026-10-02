import { Link } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';

export default function SignUpScreen() {
  return (
    <ThemedView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <ThemedText type="heading">Đăng ký</ThemedText>
      <Link href="/sign-in" replace>
        <ThemedText type="linkPrimary">Đăng nhập</ThemedText>
      </Link>
    </ThemedView>
  );
}
