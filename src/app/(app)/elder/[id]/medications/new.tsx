import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorNotice } from '@/components/error-notice';
import { MedicationForm } from '@/components/medication-form';
import { Skeleton } from '@/components/skeleton';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import {
  canEdit,
  createMedication,
  getElderProfile,
  type ElderProfileDetail,
  type MedicationBody,
} from '@/services/api';
import { errorMessage } from '@/utils/api-request';

export default function NewMedicationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<{ elder: ElderProfileDetail }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getElderProfile(id).then(
      (elder) => {
        if (active) setData({ elder });
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [id, attempt]);

  if (data && !canEdit(data.elder.currentUserRole)) {
    return <Redirect href="/schedule" />;
  }

  return (
    <ThemedView style={styles.screen}>
      {data ? (
        <MedicationForm
          elderName={data.elder.fullName}
          onSubmit={(body) => createMedication(id, body as MedicationBody)}
          // Replace the saved form so back from the first schedule returns to the starting screen.
          onSaved={(medication) =>
            router.replace({
              pathname: '/elder/[id]/medications/[medicationId]/schedules/new',
              params: { id, medicationId: medication.medicationId },
            })
          }
        />
      ) : (
        <View style={styles.content}>
          {error ? (
            <ErrorNotice
              message={error}
              onRetry={() => {
                setError(undefined);
                setAttempt((count) => count + 1);
              }}
            />
          ) : (
            <View accessible accessibilityLabel="Đang tải thuốc" style={styles.loading}>
              <Skeleton width="100%" height={100} radius={Radius.card} />
              <Skeleton width="100%" height={64} radius={Radius.card} />
              <Skeleton width="100%" height={64} radius={Radius.card} />
            </View>
          )}
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.three },
  loading: { gap: Spacing.three },
});
