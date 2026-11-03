import { router, useIsFocused } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotificationBell } from '@/components/notification-bell';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ElderCard } from '@/components/elder-card';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { accountUrl } from '@/constants/keycloak';
import { Header, Radius, Spacing } from '@/constants/theme';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';
import { useTheme } from '@/hooks/use-theme';
import { getElderProfiles, getMe, getPushSubscriptions, type AppUser, type ElderProfile } from '@/services/api';
import { signOutWithPush } from '@/services/push';
import { errorMessage } from '@/utils/api-request';
import { displayName } from '@/utils/format';

// Built from the Stitch screen "Hồ sơ - ELCA Connect (Family - Subscription)". The parts of that
// design with no endpoint behind them yet (photos, online status, settings rows, subscription,
// inviting a member) are left out instead of being shown as controls that do nothing.
export default function ProfileScreen() {
  const theme = useTheme();
  const bottom = useTabContentInset();
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const [data, setData] = useState<{ user: AppUser; elders: ElderProfile[] }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [deviceCount, setDeviceCount] = useState<number>();
  // undefined: nothing chosen yet, so the first profile is open. null: all closed.
  const [openId, setOpenId] = useState<string | null>();

  // Read again every time the screen comes back into view, so an edit made on another screen
  // shows up. What is already on screen stays there while the new answer is on its way.
  useEffect(() => {
    if (!focused) return;
    Promise.all([getMe(), getElderProfiles()]).then(
      ([user, elders]) => {
        setData({ user, elders: elders.filter((elder) => elder.status === 'ACTIVE') });
        setError(undefined);
      },
      (caught: unknown) => setError(errorMessage(caught)),
    );
  }, [focused, attempt]);

  useEffect(() => {
    if (!focused) return;
    let active = true;
    getPushSubscriptions('ACTIVE').then(
      (devices) => { if (active) setDeviceCount(devices.length); },
      () => { if (active) setDeviceCount(undefined); },
    );
    return () => { active = false; };
  }, [focused, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  return (
    <ThemedView style={styles.screen}>
      <ThemedView type="surface" style={[styles.header, { paddingTop: top, borderBottomColor: theme.border }]}>
        <View style={styles.headerBar}>
          <ThemedText type="subheading" accessibilityRole="header" style={styles.rowText}>Hồ sơ cá nhân</ThemedText>
          <NotificationBell />
        </View>
      </ThemedView>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Spacing.four, paddingBottom: bottom },
        ]}>


        {/* A failed refresh keeps showing what was loaded before. */}
        {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
        {!data && !error ? <Loading /> : null}
        {data ? (
          <>
            <Identity user={data.user} />

            <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">
              Tài khoản
            </ThemedText>
            <ListCard>
              <ListRow
                title="Thông tin cá nhân"
                leading={<Icon name="person" size={24} color={theme.primary} />}
                trailing={<Icon name="chevron-right" size={24} color={theme.textSecondary} />}
                onPress={() => router.push('/edit-profile')}
              />
              {/* Passwords live in Keycloak, never in the app (BR-10). */}
              <ListRow
                divided
                title="Đổi mật khẩu"
                subtitle="Mở trang tài khoản ELCA trong trình duyệt"
                leading={<Icon name="lock" size={24} color={theme.primary} />}
                trailing={<Icon name="chevron-right" size={24} color={theme.textSecondary} />}
                onPress={() => openBrowserAsync(accountUrl)}
              />
              <ListRow
                divided
                title="Thông báo & thiết bị"
                subtitle={deviceCount === undefined ? undefined : `${deviceCount} thiết bị đang nhận`}
                leading={<Icon name="notifications" size={24} color={theme.primary} />}
                trailing={<Icon name="chevron-right" size={24} color={theme.textSecondary} />}
                onPress={() => router.push('/notification-devices')}
              />
            </ListCard>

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
            {/* The screen's main action while the list is empty, a quieter one after that. */}
            <Button
              variant={data.elders.length === 0 ? 'primary' : 'outline'}
              label="Thêm người thân"
              onPress={() => router.push('/elder/new')}
            />
          </>
        ) : null}

        <Button variant="outline" label="Đăng xuất" onPress={signOutWithPush} />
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
  header: { paddingLeft: Spacing.three, paddingRight: Spacing.two, borderBottomWidth: 1 },
  headerBar: { minHeight: Header.height, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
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
