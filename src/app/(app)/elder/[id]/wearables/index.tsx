import { router } from 'expo-router';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { DEVICE_STATUS, WearableDemoScreen, WearableProfileScreen, WearableSkeleton } from '@/components/wearable-demo';
import { healthDemoEnabled } from '@/constants/env';
import { useFocusedRead } from '@/hooks/use-focused-read';
import { useTheme } from '@/hooks/use-theme';
import { listWearableDevices, type ElderProfile } from '@/services/api';
import { errorMessage } from '@/utils/api-request';

export default function WearablesScreen() {
  if (!healthDemoEnabled) return <WearableProfileScreen>{(elder, profileReady) =>
    <LiveWearables key={elder.id} elder={elder} profileReady={profileReady} />}</WearableProfileScreen>;
  return (
    <WearableDemoScreen>
      {({ elder, data, editable }) => <WearableRows id={elder.id} editable={editable}
        devices={data.devices.map(({ code, name, status }) => ({ id: code, name, code, status }))} />}
    </WearableDemoScreen>
  );
}

function LiveWearables({ elder, profileReady }: { elder: ElderProfile; profileReady: boolean }) {
  const { data, error, retry } = useFocusedRead(elder.id, () => listWearableDevices(elder.id));
  return <>
    {error !== undefined && <ErrorNotice message={errorMessage(error)} onRetry={retry} />}
    {data ? <WearableRows id={elder.id} editable={profileReady && elder.currentUserRole === 'OWNER'}
      devices={data.map(({ deviceId, displayName, hardwareUid, status }) => ({ id: deviceId, name: displayName, code: hardwareUid, status }))} />
      : error === undefined && <WearableSkeleton />}
  </>;
}

function WearableRows({ id, editable, devices }: { id: string; editable: boolean;
  devices: { id: string; name: string; code: string; status: keyof typeof DEVICE_STATUS }[];
}) {
  const theme = useTheme();
  const register = () => router.push({ pathname: '/elder/[id]/wearables/new', params: { id } });
  if (!devices.length) return <EmptyState icon="pulse" title="Chưa có vòng tay" message="Vòng tay đã đăng ký sẽ xuất hiện ở đây."
    action={editable ? { label: 'Đăng ký vòng tay', onPress: register } : undefined} />;
  return <>
    {editable && <Button label="Đăng ký vòng tay" onPress={register} />}
    <ListCard>
      {devices.map((device, index) => <ListRow key={device.id} divided={index > 0} title={device.name}
        subtitle={`${device.code} • ${DEVICE_STATUS[device.status]}`} leading={<Icon name="pulse" color={theme.primary} />}
        trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
        onPress={() => router.push({ pathname: '/elder/[id]/wearables/device/[deviceId]', params: { id, deviceId: device.id } })} />)}
    </ListCard>
  </>;
}
