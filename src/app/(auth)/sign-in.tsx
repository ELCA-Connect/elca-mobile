import { Link } from 'expo-router';
import { Pressable } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useSession } from '@/hooks/use-session';

export default function SignInScreen() {
  const { signIn } = useSession();

  return (
    <ThemedView style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <ThemedText type="heading">Đăng nhập</ThemedText>
      <Pressable accessibilityRole="button" onPress={signIn}>
        <ThemedText type="linkPrimary">Vào app</ThemedText>
      </Pressable>
      <Link href="/sign-up" replace>
        <ThemedText type="linkPrimary">Đăng ký</ThemedText>
      </Link>
    </ThemedView>
  );
}
