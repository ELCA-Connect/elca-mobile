import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ElderCard } from '@/components/elder-card';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getElderProfiles, getMe, type AppUser, type ElderProfile } from '@/services/api';
import { signOut } from '@/services/session';
import { errorMessage } from '@/utils/api-request';
import { displayName } from '@/utils/format';

// Built from the Stitch screen "Hồ sơ - ELCA Connect (Family - Subscription)". The parts of that
// design with no endpoint behind them yet (photos, online status, settings rows, subscription,
// inviting a member) are left out instead of being shown as controls that do nothing.
export default function ProfileScreen() {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();
  const [data, setData] = useState<{ user: AppUser; elders: ElderProfile[] }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  // undefined: nothing chosen yet, so the first profile is open. null: all closed.
  const [openId, setOpenId] = useState<string | null>();

  useEffect(() => {
    Promise.all([getMe(), getElderProfiles()]).then(
      ([user, elders]) =>
        setData({ user, elders: elders.filter((elder) => elder.status === 'ACTIVE') }),
      (caught: unknown) => setError(errorMessage(caught)),
    );
  }, [attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: top + Spacing.three, paddingBottom: BottomTabInset + Spacing.four },
        ]}>
        <ThemedText type="subheading" accessibilityRole="header">
          Hồ sơ cá nhân
        </ThemedText>

        {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
        {!error && !data ? <Loading /> : null}
        {!error && data ? (
          <>
            <Identity user={data.user} />

            <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">
              Người thân được chăm sóc
            </ThemedText>
            {data.elders.map((elder) => {
              const expanded = (openId === undefined ? data.elders[0].id : openId) === elder.id;
              return (
                <ElderCard
                  key={elder.id}
                  elder={elder}
                  userId={data.user.id}
                  expanded={expanded}
                  onToggle={
                    data.elders.length > 1
                      ? () => setOpenId(expanded ? null : elder.id)
                      : undefined
                  }
                />
              );
            })}
            {data.elders.length === 0 ? (
              <ThemedView type="surface" style={[styles.card, { borderColor: theme.border }]}>
                <Icon name="group" size={40} color={theme.primary} />
                <ThemedText type="label" style={styles.centered}>
                  Chưa có hồ sơ người thân
                </ThemedText>
                <ThemedText type="caption" themeColor="textSecondary" style={styles.centered}>
                  Hồ sơ bạn tạo hoặc được chia sẻ sẽ hiện ở đây.
                </ThemedText>
              </ThemedView>
            ) : null}
          </>
        ) : null}

        <Button variant="outline" label="Đăng xuất" onPress={signOut} />
      </ScrollView>
    </ThemedView>
  );
}

function Identity({ user }: { user: AppUser }) {
  const name = displayName(user);

  return (
    <View style={styles.identity}>
      <Avatar name={name} size={88} />
      <ThemedText type="heading" style={styles.centered}>
        {name}
      </ThemedText>
      {/* Without a name the email is already the heading. */}
      {name === user.email ? null : (
        <ThemedText type="body" themeColor="textSecondary" style={styles.centered}>
          {user.email}
        </ThemedText>
      )}
    </View>
  );
}

function Loading() {
  const theme = useTheme();

  return (
    <View accessible accessibilityLabel="Đang tải hồ sơ" style={styles.loading}>
      <View style={styles.identity}>
        <Skeleton width={88} height={88} radius={44} />
        <Skeleton width={200} height={28} />
        <Skeleton width={160} height={18} />
      </View>
      <ThemedView type="surface" style={[styles.card, styles.row, { borderColor: theme.border }]}>
        <Skeleton width={48} height={48} radius={24} />
        <View style={styles.rowText}>
          <Skeleton width="55%" height={18} />
          <Skeleton width="35%" height={14} />
        </View>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  loading: {
    gap: Spacing.three,
  },
  identity: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.two,
  },
  centered: {
    textAlign: 'center',
  },
  card: {
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.four,
    borderRadius: Radius.card,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.twoHalf,
    padding: Spacing.three,
  },
  rowText: {
    flex: 1,
    gap: Spacing.two,
  },
});
