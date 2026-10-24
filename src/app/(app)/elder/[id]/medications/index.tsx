import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getMedications, type Medication } from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { medicationTitle } from '@/utils/medication-form';

export default function InactiveMedicationsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const focused = useIsFocused();
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [rows, setRows] = useState<Medication[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!focused) return;
    let active = true;
    // ponytail: one page of 100, like the active list. Use usePagedList and status queries
    // if an elder's medication history ever reaches this limit.
    getMedications(id, { size: 100, sort: ['name,asc'] }).then(
      (page) => {
        if (!active) return;
        setRows(page.content.filter((item) => item.status !== 'ACTIVE'));
        setError(undefined);
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [focused, id, attempt]);

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        {error ? (
          <ErrorNotice
            message={error}
            onRetry={() => {
              setError(undefined);
              setAttempt((count) => count + 1);
            }}
          />
        ) : null}
        {!rows && !error ? (
          <View accessible accessibilityLabel="Đang tải thuốc" style={styles.group}>
            {[0, 1, 2].map((key) => (
              <Skeleton key={key} width="100%" height={72} />
            ))}
          </View>
        ) : null}
        {rows?.length === 0 ? (
          <EmptyState
            icon="medication"
            title="Không có thuốc nào"
            message="Thuốc tạm ngừng hoặc đã lưu trữ sẽ hiện ở đây."
          />
        ) : null}
        {(['INACTIVE', 'ARCHIVED'] as const).map((status) => {
          const medications = rows?.filter((item) => item.status === status);
          if (!medications?.length) return null;
          return (
            <View key={status} style={styles.group}>
              <ThemedText type="cardTitle" accessibilityRole="header">
                {status === 'INACTIVE' ? 'Tạm ngừng' : 'Đã lưu trữ'}
              </ThemedText>
              <ListCard>
                {medications.map((medication, index) => (
                  <ListRow
                    key={medication.medicationId}
                    divided={index > 0}
                    title={medicationTitle(medication)}
                    subtitle={
                      [medication.form, medication.purpose].filter(Boolean).join(' • ') || undefined
                    }
                    trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
                    onPress={() =>
                      router.push({
                        pathname: '/elder/[id]/medications/[medicationId]',
                        params: { id, medicationId: medication.medicationId },
                      })
                    }
                  />
                ))}
              </ListCard>
            </View>
          );
        })}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.four },
  group: { gap: Spacing.three },
});
