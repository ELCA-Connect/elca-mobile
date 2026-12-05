import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { ListCard, ListRow } from '@/components/list-card';
import { StatusPill, type PillTone } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { demoDate, DEVICE_STATUS, useWearableCredential, WearableCredential, WearableDemoScreen, WearableProfileScreen, WearableSkeleton } from '@/components/wearable-demo';
import { healthDemoEnabled } from '@/constants/env';
import { Spacing } from '@/constants/theme';
import { useFocusedRead } from '@/hooks/use-focused-read';
import { deactivateWearableDevice, getWearableDevice, revokeWearableDevice, rotateWearableCredential, type ElderProfile } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { DEVICE_ACTIONS, type DeviceAction } from '@/utils/wearable-demo';

const ACTIONS = {
  rotate: { label: 'Cấp token mới', message: 'Token hiện tại sẽ hết hiệu lực. Nạp token mới vào vòng tay để kích hoạt lại.', variant: 'primary' },
  pause: { label: 'Tạm ngừng vòng tay', message: 'Vòng tay sẽ chuyển sang trạng thái tạm ngừng.', variant: 'primary' },
  revoke: { label: 'Thu hồi vĩnh viễn', message: 'Token sẽ bị hủy. Lịch sử của vòng tay vẫn được giữ lại.', variant: 'danger' },
} as const;

type Status = keyof typeof DEVICE_STATUS;
const TONES: Record<Status, PillTone> = { ACTIVE: 'success', PAUSED: 'warning', INACTIVE: 'warning',
  PENDING_ACTIVATION: 'pending', REVOKED: 'neutral' };

export default function WearableDetailScreen() {
  const { deviceId } = useLocalSearchParams<{ deviceId: string }>();
  if (!healthDemoEnabled) return <WearableProfileScreen>{(elder, profileReady) =>
    <LiveDeviceDetail key={`${elder.id}/${deviceId}`} elder={elder} deviceId={deviceId} profileReady={profileReady} />}</WearableProfileScreen>;
  return (
    <WearableDemoScreen>
      {({ data, editable, update }) => {
        const device = data.devices.find(({ code }) => code === deviceId);
        if (!device) return <EmptyState icon="pulse" title="Không tìm thấy vòng tay" message="Quay lại danh sách để chọn vòng tay." />;
        return <DeviceDetail key={device.code} name={device.name} code={device.code} status={device.status}
          createdAt={device.registeredAt} demoToken={editable ? device.token : undefined}
          actions={editable ? DEVICE_ACTIONS[device.status] : []}
          onAction={(action) => update({ type: 'device', code: device.code, action })} />;
      }}
    </WearableDemoScreen>
  );
}

function LiveDeviceDetail({ elder, deviceId, profileReady }: { elder: ElderProfile; deviceId: string; profileReady: boolean }) {
  const { id, currentUserRole } = elder;
  const read = useFocusedRead(`${id}/${deviceId}`, () => getWearableDevice(id, deviceId));
  const credential = useWearableCredential<string>();
  const device = read.data;
  if (read.error instanceof ApiError && read.error.code === 'WEARABLE_DEVICE_NOT_FOUND') {
    return <EmptyState icon="pulse" title="Không tìm thấy vòng tay" message="Quay lại danh sách để chọn vòng tay." />;
  }
  if (!device) return read.error === undefined ? <WearableSkeleton />
    : <ErrorNotice message={errorMessage(read.error)} onRetry={read.retry} />;

  const actions: DeviceAction[] = [];
  if (profileReady && currentUserRole === 'OWNER' && device.status !== 'REVOKED' && !read.refreshing && read.error === undefined) {
    actions.push('rotate');
    if (device.status !== 'INACTIVE') actions.push('pause');
    actions.push('revoke');
  }
  const detail = device;
  async function act(action: DeviceAction) {
    try {
      if (action === 'rotate') {
        const visit = credential.begin();
        const { deviceToken, ...metadata } = await rotateWearableCredential(id, deviceId);
        read.replace({ ...detail, ...metadata, activatedAt: null });
        credential.reveal(visit, deviceToken);
      } else {
        read.replace(await (action === 'pause' ? deactivateWearableDevice(id, deviceId) : revokeWearableDevice(id, deviceId)));
      }
    } catch (error) {
      if (error instanceof ApiError && error.code === 'WEARABLE_STATUS_CHANGE_NOT_ALLOWED') {
        read.retry();
        throw new Error('Trạng thái vòng tay đã thay đổi. Mở lại chi tiết rồi thử lại.');
      }
      if (!(error instanceof ApiError) || error.status >= 500) {
        read.retry();
        if (action === 'rotate') throw new Error('Chưa xác nhận được kết quả cấp token. Kiểm tra trạng thái rồi cấp lại nếu cần.');
      }
      throw new Error(errorMessage(error));
    }
  }

  const details = [
    { title: 'Firmware', value: device.firmwareVersion },
    { title: 'Hoạt động gần nhất', value: device.lastSeenAt && demoDate(device.lastSeenAt) },
    { title: 'Kích hoạt lúc', value: device.activatedAt && demoDate(device.activatedAt) },
    { title: 'Thu hồi lúc', value: device.revokedAt && demoDate(device.revokedAt) },
  ];
  return <>
    {read.error !== undefined && <ErrorNotice message={errorMessage(read.error)} onRetry={read.retry} />}
    <DeviceDetail name={device.displayName} code={device.hardwareUid} status={device.status} createdAt={device.createdAt}
      details={details} actions={actions} onAction={act} />
    {credential.value && currentUserRole === 'OWNER' && <WearableCredential token={credential.value} onClose={() => {
      credential.clear();
      read.retry();
    }} />}
  </>;
}

function DeviceDetail({ name, code, status, createdAt, details = [], demoToken, actions, onAction }: {
  name: string; code: string; status: Status; createdAt: string | number; demoToken?: string | null;
  details?: { title: string; value: string | null }[]; actions: readonly DeviceAction[];
  onAction: (action: DeviceAction) => void | Promise<void>;
}) {
  const [pending, setPending] = useState<DeviceAction>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const executing = useRef(false);
  const confirmation = pending && ACTIONS[pending];

  async function run() {
    if (!pending || executing.current || !actions.includes(pending)) return;
    executing.current = true;
    setBusy(true);
    setFailure(undefined);
    try {
      await onAction(pending);
      setPending(undefined);
    } catch (error) {
      setPending(undefined);
      setFailure(error instanceof Error ? error.message : errorMessage(error));
    } finally {
      executing.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <View style={styles.heading}>
        <ThemedText type="cardTitle" accessibilityRole="header">{name}</ThemedText>
        <StatusPill label={DEVICE_STATUS[status]} tone={TONES[status]} />
      </View>
      <ListCard>
        <ListRow title="Mã thiết bị" subtitle={code} />
        <ListRow divided title="Đăng ký lúc" subtitle={demoDate(createdAt)} />
        {details.map(({ title, value }) => value && <ListRow key={title} divided title={title} subtitle={value} />)}
        {demoToken && <View style={styles.token}>
          <ThemedText type="label">Token mô phỏng</ThemedText>
          <ThemedText type="caption" themeColor="textSecondary" selectable accessibilityLiveRegion="polite">{demoToken}</ThemedText>
        </View>}
      </ListCard>
      {failure && <ThemedText type="caption" themeColor="error" accessibilityRole="alert">{failure}</ThemedText>}
      {actions.map((action) => (
        <Button key={action} variant={action === 'revoke' ? 'danger' : 'outline'}
          label={ACTIONS[action].label} disabled={busy} onPress={() => setPending(action)} />
      ))}
      {confirmation && pending && actions.includes(pending) && (
        <ConfirmDialog visible title={confirmation.label} message={confirmation.message} confirmLabel={confirmation.label}
          busy={busy} confirmVariant={confirmation.variant} onCancel={() => setPending(undefined)} onConfirm={run} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  heading: { alignItems: 'flex-start', gap: Spacing.two },
  token: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.twoHalf, gap: Spacing.half },
});
