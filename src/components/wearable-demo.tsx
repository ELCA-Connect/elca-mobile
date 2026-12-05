import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { HealthLayout, Radius, Spacing } from '@/constants/theme';
import { useElders } from '@/hooks/use-elders';
import { useFocusedRead } from '@/hooks/use-focused-read';
import { useTheme } from '@/hooks/use-theme';
import { canEdit, getElderProfile, type ElderProfile } from '@/services/api';
import { loadElders } from '@/services/elders';
import { errorMessage } from '@/utils/api-request';
import { applyDemoAction, createDemoData, type DemoAction, type DemoData } from '@/utils/wearable-demo';

type DemoStore = {
  dataFor: (id: string) => DemoData;
  update: (id: string, action: DemoAction) => void;
};

const DemoContext = createContext<DemoStore | null>(null);

export function WearableDemoProvider({ children }: { children: ReactNode }) {
  const [fixtures] = useState(() => createDemoData(Date.now()));
  const [profiles, setProfiles] = useState(() => new Map<string, DemoData>());

  function update(id: string, action: DemoAction) {
    setProfiles((previous) => {
      const current = previous.get(id) ?? fixtures;
      const next = applyDemoAction(current, action);
      return next === current ? previous : new Map(previous).set(id, next);
    });
  }

  return <DemoContext value={{ dataFor: (id) => profiles.get(id) ?? fixtures, update }}>{children}</DemoContext>;
}

type DemoScreenProps = {
  children: (context: {
    elder: ElderProfile;
    data: DemoData;
    editable: boolean;
    update: (action: DemoAction) => void;
  }) => ReactNode;
};

export function WearableDemoScreen({ children }: DemoScreenProps) {
  const demo = useContext(DemoContext);
  if (!demo) return null;
  return (
    <WearableProfileScreen demo>
      {(elder) => {
        const editable = canEdit(elder.currentUserRole);
        return children({ elder, editable, data: demo.dataFor(elder.id), update: (action) => {
          if (editable) demo.update(elder.id, action);
        } });
      }}
    </WearableProfileScreen>
  );
}

export function WearableProfileScreen({ children, demo = false }: {
  children: (elder: ElderProfile, profileReady: boolean) => ReactNode; demo?: boolean;
}) {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { elders, error } = useElders();
  const { bottom } = useSafeAreaInsets();
  const profile = useFocusedRead(demo ? undefined : id, () => getElderProfile(id));
  const elder = demo ? elders?.find((item) => item.id === id) : profile.data;
  const failure = demo ? error : profile.error && errorMessage(profile.error);

  useEffect(() => {
    if (demo && !elders && !error) void loadElders();
  }, [demo, elders, error]);

  if (!elder && (!demo || !elders)) {
    return (
      <ThemedView style={[styles.screen, styles.content]}>
        {typeof failure === 'string' ? <ErrorNotice message={failure} onRetry={demo ? loadElders : profile.retry} /> : <WearableSkeleton />}
      </ThemedView>
    );
  }
  if (!elder) {
    return <EmptyState icon="group" title="Không tìm thấy hồ sơ" message="Chọn một người thân từ Trang chủ để xem dữ liệu." />;
  }

  return (
    <ThemedView style={styles.screen}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        <View style={styles.heading}>
          <ThemedText type="subheading" accessibilityRole="header">{elder.fullName}</ThemedText>
          {demo && <ThemedText type="caption" themeColor="textSecondary">Dữ liệu mô phỏng</ThemedText>}
        </View>
        {typeof failure === 'string' && <ErrorNotice message={failure} onRetry={demo ? loadElders : profile.retry} />}
        {children(elder, !profile.refreshing && typeof failure !== 'string')}
      </ScrollView>
    </ThemedView>
  );
}

export function useWearableCredential<T>() {
  const focused = useIsFocused();
  const visit = useRef({ number: 0 });
  const [value, setValue] = useState<T>();
  useEffect(() => {
    if (!focused) return;
    const lifetime = visit.current;
    return () => {
      lifetime.number++;
      setValue(undefined);
    };
  }, [focused]);

  return {
    value: focused ? value : undefined,
    begin: () => visit.current.number,
    reveal: (startedOn: number, credential: T) => {
      if (startedOn !== visit.current.number) return false;
      setValue(credential);
      return true;
    },
    clear: () => setValue(undefined),
  };
}

export function WearableSkeleton() {
  return <View accessible accessibilityLabel="Đang tải" style={styles.loading}>
    <Skeleton width="40%" height={Spacing.four} />
    <Skeleton width="100%" height={Spacing.six} />
  </View>;
}

export function WearableCredential({ token, onClose }: { token: string; onClose: () => void }) {
  const theme = useTheme();
  return <Modal transparent onRequestClose={onClose}>
    <View style={[styles.overlay, { backgroundColor: theme.scrim }]}>
      <ThemedView type="surface" style={styles.dialog} accessibilityViewIsModal>
        <ScrollView style={styles.dialogScroll} contentContainerStyle={styles.content}>
          <ThemedText type="subheading" accessibilityRole="header">Token vòng tay</ThemedText>
          <ThemedText type="body">Token chỉ hiện một lần. Ghi lại token để nạp vào vòng tay trước khi đóng.</ThemedText>
          <ThemedText type="label" themeColor="primary">{token}</ThemedText>
          <Button label="Đóng" onPress={onClose} />
        </ScrollView>
      </ThemedView>
    </View>
  </Modal>;
}

export const DEVICE_STATUS = { ACTIVE: 'Đang hoạt động', PAUSED: 'Tạm ngừng', INACTIVE: 'Tạm ngừng',
  PENDING_ACTIVATION: 'Chờ kích hoạt', REVOKED: 'Đã thu hồi' } as const;
export const ALERT_STATUS = { NEW: 'Mới', ACTIVE: 'Mới', ACKNOWLEDGED: 'Đã tiếp nhận', RESOLVED: 'Đã xử lý',
  FALSE_ALARM: 'Cảnh báo nhầm', DISMISSED: 'Cảnh báo nhầm' } as const;
export const ALERT_TITLE = { SOS: 'Cảnh báo SOS', FALL: 'Cảnh báo té ngã' } as const;

export function demoDate(at: number | string) {
  return new Date(at).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.four },
  heading: { gap: Spacing.half },
  loading: { gap: Spacing.three },
  overlay: { flex: 1, justifyContent: 'center', padding: Spacing.three },
  dialog: { width: '100%', maxWidth: HealthLayout.historyWidth, maxHeight: '100%', alignSelf: 'center', borderRadius: Radius.card },
  dialogScroll: { flexShrink: 1 },
});
