import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  enablePush,
  getPermission,
  openSettings,
  pushSupported,
  requestPermission,
  type PushPermission,
} from '@/services/push';

/** "Bật thông báo" at the top of the inbox, until the system permission is granted (Android only). */
export function PushPrompt() {
  const theme = useTheme();
  const [permission, setPermission] = useState<PushPermission>();
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (!pushSupported) return;
    getPermission().then(setPermission, () => {});
    // Back from Settings: register as soon as the permission is there.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      getPermission().then((next) => {
        if (next !== 'granted') return;
        setPermission(next);
        enablePush().catch(() => {});
      }, () => {});
    });
    return () => subscription.remove();
  }, []);

  if (!pushSupported || permission === undefined || permission === 'granted') return null;

  async function enable() {
    if (permission === 'blocked') {
      openSettings();
      return;
    }
    setAsking(true);
    const result = await requestPermission().catch((): PushPermission => 'denied');
    setPermission(result);
    setAsking(false);
    if (result === 'granted') enablePush().catch(() => {});
  }

  return (
    <ThemedView
      type="surface"
      style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      <View style={styles.row}>
        <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
          <Icon name="notifications" color={theme.primary} />
        </View>
        <ThemedText type="body" style={styles.text}>
          Bật thông báo để nhận nhắc uống thuốc và lịch khám ngay cả khi không mở app.
        </ThemedText>
      </View>
      <Button
        label={permission === 'blocked' ? 'Mở cài đặt' : asking ? 'Đang mở…' : 'Bật thông báo'}
        loading={asking}
        onPress={enable}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.card, padding: Spacing.three, gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf },
  tile: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
});
