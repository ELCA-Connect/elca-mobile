import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard } from '@/components/list-card';
import { Skeleton } from '@/components/skeleton';
import { StatusPill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { DeviceLayout, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getPushSubscriptions, removePushSubscription, type PushSubscription } from '@/services/api';
import { getOrCreateDeviceId } from '@/services/push';
import { errorMessage } from '@/utils/api-request';

const PLATFORMS = { ANDROID: 'Android', IOS: 'iOS', WEB: 'Web' } as const;

export default function NotificationDevicesScreen() {
  const focused = useIsFocused();
  const { bottom } = useSafeAreaInsets();
  const [data, setData] = useState<{ devices: PushSubscription[]; deviceId: string }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<PushSubscription>();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string>();

  useEffect(() => {
    if (!focused) return;
    let active = true;
    Promise.all([getPushSubscriptions(), getOrCreateDeviceId()]).then(
      ([devices, deviceId]) => {
        if (!active) return;
        setData({ devices, deviceId });
        setError(undefined);
      },
      (caught: unknown) => { if (active) setError(errorMessage(caught)); },
    );
    return () => { active = false; };
  }, [focused, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((value) => value + 1);
  }

  async function revoke() {
    if (!selected || busy || selected.deviceId === data?.deviceId || selected.status !== 'ACTIVE') return;
    setBusy(true);
    setActionError(undefined);
    try {
      await removePushSubscription(selected.deviceId);
      setData((known) => known && ({ ...known, devices: known.devices.map((device) =>
        device.deviceId === selected.deviceId ? { ...device, status: 'INACTIVE' } : device,
      ) }));
      setSelected(undefined);
      retry();
    } catch (caught) {
      setActionError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const current = data?.devices.filter((device) => device.deviceId === data.deviceId) ?? [];
  const others = data?.devices.filter((device) => device.deviceId !== data.deviceId) ?? [];
  const ask = (device: PushSubscription) => { setActionError(undefined); setSelected(device); };

  return (
    <ThemedView style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        <ThemedText type="body" themeColor="textSecondary">
          Nhắc thuốc, nhắc lịch khám và cảnh báo khẩn cấp được gửi tới các thiết bị dưới đây.
        </ThemedText>
        {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
        {!data && !error ? (
          <View accessible accessibilityLabel="Đang tải thiết bị" style={styles.group}>
            <Skeleton width="100%" height={Spacing.six + Spacing.five} radius={Radius.card} />
            <Skeleton width="100%" height={Spacing.six + Spacing.five} radius={Radius.card} />
          </View>
        ) : null}
        {data && !data.devices.length ? (
          <EmptyState icon="smartphone" title="Chưa có thiết bị nhận thông báo"
            message="Thiết bị đã đăng ký nhận thông báo sẽ hiện ở đây."
            action={{ label: 'Thử lại', onPress: retry }} />
        ) : null}
        {current.length ? (
          <View style={styles.group}>
            <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">Thiết bị này</ThemedText>
            <ListCard>{current.map((device, index) => (
              <DeviceRow key={device.subscriptionId} device={device} current divided={index > 0} />
            ))}</ListCard>
          </View>
        ) : null}
        {others.length ? (
          <View style={styles.group}>
            <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">Thiết bị khác</ThemedText>
            <ListCard>{others.map((device, index) => (
              <DeviceRow key={device.subscriptionId} device={device} divided={index > 0} onRevoke={() => ask(device)} />
            ))}</ListCard>
          </View>
        ) : null}
      </ScrollView>
      <ConfirmDialog visible={!!selected} title="Ngừng nhận thông báo?"
        message={`${selected?.deviceName?.trim() || (selected && PLATFORMS[selected.platform]) || ''} sẽ không còn nhận thông báo từ tài khoản này.`}
        confirmLabel="Ngừng nhận" busy={busy} error={actionError}
        onConfirm={revoke} onCancel={() => setSelected(undefined)} />
    </ThemedView>
  );
}

function DeviceRow({ device, current = false, divided = false, onRevoke }: {
  device: PushSubscription; current?: boolean; divided?: boolean; onRevoke?: () => void;
}) {
  const theme = useTheme();
  const active = device.status === 'ACTIVE';
  const name = device.deviceName?.trim() || PLATFORMS[device.platform];
  const detail = [PLATFORMS[device.platform],
    !active ? 'Đã ngừng nhận' : current
      ? device.appVersion && `Phiên bản ${device.appVersion}`
      : device.lastSeenAt && `Dùng lần cuối ${new Date(device.lastSeenAt).toLocaleString('vi-VN')}`,
  ].filter(Boolean).join(' • ');
  return (
    <View style={[styles.row, divided && { borderTopWidth: 1, borderTopColor: theme.border }]}>
      <View style={[styles.tile, { backgroundColor: !active ? theme.neutralSoft : current ? theme.backgroundSelected : theme.secondarySoft }]}>
        <Icon name={device.platform === 'WEB' ? 'desktop' : 'smartphone'} size={DeviceLayout.iconSize}
          color={!active ? theme.textSecondary : current ? theme.primary : theme.secondary} />
      </View>
      <View style={styles.text}>
        <ThemedText type="label" themeColor={active ? 'text' : 'textSecondary'}>{name}</ThemedText>
        <ThemedText type="micro" themeColor="textSecondary">{detail}</ThemedText>
      </View>
      {current && active ? <StatusPill label="Đang nhận" tone="success" /> : null}
      {!current && active ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Ngừng nhận trên ${name}`}
          onPress={onRevoke} style={({ pressed }) => [styles.revoke, { borderColor: theme.outline, opacity: pressed ? 0.7 : 1 }]}>
          <ThemedText type="caption">Ngừng nhận</ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: Spacing.three },
  group: { gap: Spacing.two },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf, padding: Spacing.three },
  tile: { width: DeviceLayout.tileSize, height: DeviceLayout.tileSize, borderRadius: Radius.button, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
  revoke: { minHeight: DeviceLayout.touchTarget, justifyContent: 'center', paddingHorizontal: Spacing.twoHalf, borderWidth: 1, borderRadius: Radius.button },
});
