import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getMe, type AppUser } from '@/services/api';
import { signOut } from '@/services/session';
import { ApiError } from '@/utils/api-request';

// ponytail: placeholder account card, so sign-in, /users/me and sign-out can be checked end to
// end. Replace it when the profile screen is built from the Stitch design.
export default function ProfileScreen() {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();
  const [user, setUser] = useState<AppUser>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    getMe().then(setUser, (caught: unknown) =>
      setError(
        caught instanceof ApiError ? caught.message : 'Không kết nối được. Vui lòng thử lại.',
      ),
    );
  }, []);

  // Vietnamese order: family name first.
  const name = user && [user.lastName, user.firstName].filter(Boolean).join(' ');

  return (
    <ThemedView style={[styles.screen, { paddingTop: top + Spacing.four }]}>
      <ThemedText type="heading" accessibilityRole="header">
        Hồ sơ
      </ThemedText>
      <ThemedView type="surface" style={[styles.card, { borderColor: theme.border }]}>
        {error ? (
          <ThemedText type="label" themeColor="error">
            {error}
          </ThemedText>
        ) : (
          <>
            <ThemedText type="label">{user ? name || user.email : 'Đang tải…'}</ThemedText>
            {name ? (
              <ThemedText type="caption" themeColor="textSecondary">
                {user?.email}
              </ThemedText>
            ) : null}
          </>
        )}
      </ThemedView>
      <Button variant="outline" label="Đăng xuất" onPress={signOut} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Radius.card,
    borderWidth: 1,
    gap: Spacing.one,
  },
});
