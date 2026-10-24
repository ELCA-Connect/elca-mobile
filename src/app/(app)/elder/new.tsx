import { StyleSheet } from 'react-native';

import { ElderForm } from '@/components/elder-form';
import { ThemedView } from '@/components/themed-view';
import { createElderProfile } from '@/services/api';

// The title and the back button come from the stack header (see src/app/_layout.tsx).
export default function NewElderScreen() {
  return (
    <ThemedView style={styles.screen}>
      <ElderForm onSubmit={createElderProfile} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
