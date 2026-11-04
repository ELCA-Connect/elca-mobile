import { StyleSheet, View } from 'react-native';

import AppTabs from '@/components/app-tabs';
import { EllySheet } from '@/components/elly-sheet';
import { useElly } from '@/hooks/use-elly';

export default function AppLayout() {
  const { open } = useElly();
  return (
    <>
      {/* Screen readers skip the tabs while the Elly popup covers them. */}
      <View style={styles.flex} importantForAccessibility={open ? 'no-hide-descendants' : 'auto'}>
        <AppTabs />
      </View>
      {/* Opened by the Elly button on the tab bar; only on the tabs, never over a pushed screen. */}
      <EllySheet />
    </>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });
