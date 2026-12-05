import { router, useIsFocused } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { ALERT_STATUS, ALERT_TITLE, demoDate, WearableDemoScreen, WearableProfileScreen, WearableSkeleton } from '@/components/wearable-demo';
import { healthDemoEnabled } from '@/constants/env';
import { usePagedList } from '@/hooks/use-paged-list';
import { useTheme } from '@/hooks/use-theme';
import { listEmergencyAlerts, type EmergencyAlertStatus, type EmergencyEventType } from '@/services/api';

const STATUSES = ['ACTIVE', 'ACKNOWLEDGED', 'RESOLVED', 'DISMISSED'] as const;
const EVENTS = [{ value: '', label: 'Tất cả' }, { value: 'MANUAL_SOS', label: 'SOS' }, { value: 'FALL_DETECTED', label: 'Té ngã' }];
const FILTERS = [{ value: '', label: 'Tất cả' }, ...STATUSES.map((value) => ({ value, label: ALERT_STATUS[value] }))];
type AlertRow = { id: string; kind: keyof typeof ALERT_TITLE; status: keyof typeof ALERT_STATUS; occurredAt: number | string };

export default function DeviceAlertsScreen() {
  if (!healthDemoEnabled) return <WearableProfileScreen>{(elder) => <LiveAlerts key={elder.id} id={elder.id} />}</WearableProfileScreen>;
  return (
    <WearableDemoScreen>
      {({ elder, data }) => <AlertRows id={elder.id} items={data.alerts} />}
    </WearableDemoScreen>
  );
}

function LiveAlerts({ id }: { id: string }) {
  const focused = useIsFocused();
  const [status, setStatus] = useState<EmergencyAlertStatus>();
  const [eventType, setEventType] = useState<EmergencyEventType>();
  return <>
    <ChoiceChips label="Trạng thái" options={FILTERS} value={status ?? ''}
      onChange={(value) => setStatus(STATUSES.find((item) => item === value))} />
    <ChoiceChips label="Loại cảnh báo" options={EVENTS} value={eventType ?? ''}
      onChange={(value) => setEventType(value === 'MANUAL_SOS' || value === 'FALL_DETECTED' ? value : undefined)} />
    {focused && <AlertResults id={id} status={status} eventType={eventType} />}
  </>;
}

function AlertResults({ id, status, eventType }: { id: string; status?: EmergencyAlertStatus; eventType?: EmergencyEventType }) {
  const page = usePagedList(`${id}/${status ?? ''}/${eventType ?? ''}`, (number) =>
    listEmergencyAlerts(id, { status, eventType, page: number, size: 20, sort: ['receivedAt,desc'] }));
  return <>
    {page.items.length > 0 && <AlertRows id={id} items={page.items.map((alert) => ({
      id: alert.alertId, kind: alert.eventType === 'MANUAL_SOS' ? 'SOS' : 'FALL', status: alert.status, occurredAt: alert.receivedAt,
    }))} />}
    {page.error ? <ErrorNotice message={page.error} onRetry={page.more} />
      : page.loading || (!page.items.length && !page.done) ? <WearableSkeleton />
      : page.done && !page.items.length ? <AlertRows id={id} items={[]} />
      : !page.done && <Button variant="outline" label="Xem thêm" onPress={page.more} />}
  </>;
}

function AlertRows({ id, items }: { id: string; items: AlertRow[] }) {
  const theme = useTheme();
  if (!items.length) return <EmptyState icon="notifications" title="Chưa có cảnh báo" message="Cảnh báo phù hợp sẽ xuất hiện ở đây." />;
  return <ListCard>
    {items.map((alert, index) => <ListRow key={alert.id} divided={index > 0} title={ALERT_TITLE[alert.kind]}
      subtitle={`${ALERT_STATUS[alert.status]} • ${demoDate(alert.occurredAt)}`}
      leading={<Icon name={alert.kind === 'SOS' ? 'contact-emergency' : 'directions-walk'}
        color={alert.status === 'RESOLVED' || alert.status === 'DISMISSED' || alert.status === 'FALSE_ALARM' ? theme.textSecondary : theme.onEmergencySoft} />}
      trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
      onPress={() => router.push({ pathname: '/elder/[id]/device-alerts/[alertId]', params: { id, alertId: alert.id } })} />)}
  </ListCard>;
}
