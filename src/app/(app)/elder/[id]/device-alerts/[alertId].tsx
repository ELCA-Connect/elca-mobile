import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { StatusPill, type PillTone } from '@/components/status-pill';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ALERT_STATUS, ALERT_TITLE, demoDate, WearableDemoScreen, WearableProfileScreen, WearableSkeleton } from '@/components/wearable-demo';
import { healthDemoEnabled } from '@/constants/env';
import { DeviceAlertLayout, Radius, Spacing } from '@/constants/theme';
import { useFocusedRead } from '@/hooks/use-focused-read';
import { useTheme } from '@/hooks/use-theme';
import { acknowledgeEmergencyAlert, dismissEmergencyAlert, getEmergencyAlert, resolveEmergencyAlert, type ElderProfile } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { alertActions, buildDismissBody, buildResolveBody, validateAlertNote, type EmergencyAction } from '@/utils/emergency-alerts';
import { ALERT_TRANSITIONS, type AlertStatus, type DemoAlert } from '@/utils/wearable-demo';

const ACTION_LABELS: Record<AlertStatus, string> = {
  NEW: 'Mới', ACKNOWLEDGED: 'Đánh dấu đã tiếp nhận', RESOLVED: 'Đánh dấu đã xử lý', FALSE_ALARM: 'Đánh dấu cảnh báo nhầm',
};
const TONES: Record<keyof typeof ALERT_STATUS, PillTone> = { NEW: 'emergency', ACTIVE: 'emergency', ACKNOWLEDGED: 'warning',
  RESOLVED: 'success', FALSE_ALARM: 'neutral', DISMISSED: 'neutral' };
const LIVE_ACTIONS = { acknowledge: ACTION_LABELS.ACKNOWLEDGED, resolve: ACTION_LABELS.RESOLVED, dismiss: ACTION_LABELS.FALSE_ALARM };

export default function DeviceAlertDetailScreen() {
  const { alertId } = useLocalSearchParams<{ alertId: string }>();
  const demo = healthDemoEnabled && (alertId === 'sos' || alertId === 'fall');
  if (!demo) return <WearableProfileScreen>{(elder, profileReady) =>
    <LiveAlertDetail key={`${elder.id}/${alertId}`} elder={elder} alertId={alertId} profileReady={profileReady} />}</WearableProfileScreen>;

  return (
    <WearableDemoScreen>
      {({ data, editable, update }) => {
        const alert = data.alerts.find(({ id }) => id === alertId);
        if (!alert) return <EmptyState icon="notifications" title="Không tìm thấy cảnh báo" message="Quay lại danh sách để chọn cảnh báo." />;
        return <AlertDetail key={alert.id} alert={alert} editable={editable}
          onStatus={(status) => update({ type: 'alert', id: alert.id, status, at: Date.now() })} />;
      }}
    </WearableDemoScreen>
  );
}

function AlertDetail({ alert, editable, onStatus }: { alert: DemoAlert; editable: boolean; onStatus: (status: AlertStatus) => void }) {
  const [confirmFalseAlarm, setConfirmFalseAlarm] = useState(false);

  return (
    <>
      <AlertSummary kind={alert.kind} status={alert.status} message={alert.kind === 'SOS'
        ? 'Vòng tay đã phát tín hiệu cầu cứu trong kịch bản mô phỏng.' : 'Vòng tay đã ghi nhận sự kiện té ngã trong kịch bản mô phỏng.'} />
      <ListCard>
        <ListRow title="Thời điểm phát hiện" subtitle={demoDate(alert.occurredAt)} />
        <ListRow divided title="Mã thiết bị" subtitle={alert.deviceCode} />
        {alert.updatedAt !== undefined && <ListRow divided title="Cập nhật lúc" subtitle={demoDate(alert.updatedAt)} />}
      </ListCard>
      {editable && ALERT_TRANSITIONS[alert.status].map((status) => (
        <Button key={status} label={ACTION_LABELS[status]} variant={status === 'FALSE_ALARM' ? 'outline' : 'primary'}
          onPress={() => status === 'FALSE_ALARM' ? setConfirmFalseAlarm(true) : onStatus(status)} />
      ))}
      {editable && confirmFalseAlarm && (
        <ConfirmDialog visible title="Xác nhận cảnh báo nhầm" message="Xác nhận thiết bị đã gửi nhầm cảnh báo này."
          confirmLabel="Xác nhận" confirmVariant="primary" onCancel={() => setConfirmFalseAlarm(false)} onConfirm={() => {
            onStatus('FALSE_ALARM');
            setConfirmFalseAlarm(false);
          }} />
      )}
    </>
  );
}

function LiveAlertDetail({ elder, alertId, profileReady }: { elder: ElderProfile; alertId: string; profileReady: boolean }) {
  const id = elder.id;
  const read = useFocusedRead(`${id}/${alertId}`, () => getEmergencyAlert(id, alertId));
  const [pending, setPending] = useState<EmergencyAction>();
  const [note, setNote] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [running, setRunning] = useState(false);
  const busy = useRef(false);
  const alert = read.data;

  if (read.error instanceof ApiError && read.error.code === 'EMERGENCY_ALERT_NOT_FOUND') {
    return <EmptyState icon="notifications" title="Không tìm thấy cảnh báo" message="Quay lại danh sách hoặc tải lại chi tiết."
      action={{ label: 'Thử lại', onPress: read.retry }} />;
  }
  if (!alert) return read.error === undefined ? <WearableSkeleton />
    : <ErrorNotice message={errorMessage(read.error)} onRetry={read.retry} />;

  const fall = alert.eventType === 'FALL_DETECTED';
  const actions = profileReady && !read.refreshing && read.error === undefined ? alertActions(alert.status, elder.currentUserRole) : [];
  function ask(action: EmergencyAction) {
    setFailure(undefined);
    setFieldError(undefined);
    setNote('');
    if (action === 'acknowledge') void submit(action);
    else setPending(action);
  }

  async function submit(action: EmergencyAction) {
    if (busy.current || !actions.includes(action)) return;
    const validation = validateAlertNote(action, action === 'acknowledge' ? '' : note);
    if (validation) {
      setFieldError(validation);
      return;
    }
    busy.current = true;
    setRunning(true);
    setFailure(undefined);
    setFieldError(undefined);
    try {
      const result = action === 'acknowledge' ? await acknowledgeEmergencyAlert(id, alertId)
        : action === 'resolve' ? await resolveEmergencyAlert(id, alertId, buildResolveBody(note))
        : await dismissEmergencyAlert(id, alertId, buildDismissBody(note));
      read.replace(result);
      setPending(undefined);
    } catch (error) {
      if (error instanceof ApiError && ['EMERGENCY_ALERT_ALREADY_CLOSED', 'EMERGENCY_ALERT_STATUS_CHANGE_NOT_ALLOWED',
        'EMERGENCY_ALERT_NOT_FOUND'].includes(error.code ?? '')) {
        setPending(undefined);
        setFailure('Cảnh báo vừa thay đổi. Kiểm tra lại các thao tác hiện có.');
        read.retry();
      } else if (error instanceof ApiError && error.errors.some(({ field }) => field === 'reason' || field === 'resolutionNote')) {
        setFieldError('Kiểm tra nội dung và nhập tối đa 1.000 ký tự.');
      } else setFailure(errorMessage(error));
    } finally {
      busy.current = false;
      setRunning(false);
    }
  }

  const rows = [
    ['Mã thiết bị', alert.deviceId],
    ['Lý do', alert.reason === 'NO_RESPONSE' ? 'Người đeo chưa phản hồi' : alert.reason === 'BUTTON_PRESSED' ? 'Người đeo nhấn nút SOS' : alert.reason],
    ['Đeo vòng tay', alert.deviceWorn ? 'Có' : 'Không'],
    ['Nhịp tim gần nhất', alert.lastHeartRate == null ? null : `${alert.lastHeartRate} bpm`],
    ['SpO₂ gần nhất', alert.lastSpO2 == null ? null : `${alert.lastSpO2}%`],
    ['Số đo trước sự kiện', alert.healthDataAgeMs == null ? null : `${alert.healthDataAgeMs} ms`],
    ['Gia tốc cực đại', fall && alert.peakAccelerationG != null ? `${alert.peakAccelerationG} g` : null],
    ['Thay đổi góc', fall && alert.orientationChangeDegrees != null ? `${alert.orientationChangeDegrees}°` : null],
    ['Bất động sau va chạm', fall && alert.postImpactStillnessMs != null ? `${alert.postImpactStillnessMs} ms` : null],
    ['Tiếp nhận lúc', alert.acknowledgedAt && demoDate(alert.acknowledgedAt)],
    ['Đóng lúc', alert.closedAt && demoDate(alert.closedAt)],
    [alert.status === 'DISMISSED' ? 'Lý do báo nhầm' : 'Ghi chú xử lý', alert.resolutionNote],
  ];

  return <>
    {read.error !== undefined && <ErrorNotice message={errorMessage(read.error)} onRetry={read.retry} />}
    <AlertSummary kind={fall ? 'FALL' : 'SOS'} status={alert.status} message={fall ? 'Vòng tay ghi nhận một sự kiện té ngã.' : 'Vòng tay đã phát tín hiệu cầu cứu.'} />
    <ListCard>
      <ListRow title="Nhận lúc" subtitle={demoDate(alert.receivedAt)} />
      {rows.map(([title, value]) => value && <ListRow key={title} divided title={title ?? ''} subtitle={value} />)}
    </ListCard>
    {failure && !pending && <ThemedText type="caption" themeColor="error" accessibilityRole="alert">{failure}</ThemedText>}
    {actions.map((action) => <Button key={action} variant={action === 'dismiss' ? 'outline' : 'primary'}
      label={running && !pending && action === 'acknowledge' ? 'Đang tiếp nhận…' : LIVE_ACTIONS[action]}
      disabled={running} onPress={() => ask(action)} />)}
    {pending && actions.includes(pending) && <ConfirmDialog visible title={LIVE_ACTIONS[pending]}
      message={pending === 'dismiss' ? 'Nhập lý do để đóng cảnh báo.' : 'Bạn có thể ghi lại cách đã xử lý cảnh báo.'}
      confirmLabel="Xác nhận" confirmVariant="primary" busy={running} error={failure}
      onCancel={() => setPending(undefined)} onConfirm={() => { void submit(pending); }}>
      <TextField label={pending === 'dismiss' ? 'Lý do báo nhầm' : 'Ghi chú (tùy chọn)'} value={note}
        onChangeText={(value) => { setNote(value); setFieldError(undefined); }} error={fieldError} multiline maxLength={1000} editable={!running} />
    </ConfirmDialog>}
  </>;
}

function AlertSummary({ kind, status, message }: { kind: keyof typeof ALERT_TITLE; status: keyof typeof ALERT_STATUS; message: string }) {
  const theme = useTheme();
  const open = status === 'NEW' || status === 'ACTIVE' || status === 'ACKNOWLEDGED';
  return <View style={[styles.summary, { backgroundColor: open ? theme.emergencySoft : theme.surface }]}>
    <View style={[styles.symbol, { backgroundColor: open ? theme.emergency : theme.backgroundSelected }]}>
      <Icon name={kind === 'SOS' ? 'contact-emergency' : 'directions-walk'} size={DeviceAlertLayout.icon} color={open ? theme.onEmergency : theme.primary} />
    </View>
    <ThemedText type="subheading" accessibilityRole="header" themeColor={open ? 'onEmergencySoft' : 'text'} style={styles.center}>
      {ALERT_TITLE[kind]}
    </ThemedText>
    <ThemedText type="body" themeColor="textSecondary" style={styles.center}>{message}</ThemedText>
    <View accessibilityLiveRegion="polite"><StatusPill label={ALERT_STATUS[status]} tone={TONES[status]} /></View>
  </View>;
}

const styles = StyleSheet.create({
  summary: { alignItems: 'center', gap: Spacing.twoHalf, padding: Spacing.four, borderRadius: Radius.card },
  symbol: { width: DeviceAlertLayout.badge, height: DeviceAlertLayout.badge,
    borderRadius: DeviceAlertLayout.badge / 2, alignItems: 'center', justifyContent: 'center' },
  center: { textAlign: 'center' },
});
