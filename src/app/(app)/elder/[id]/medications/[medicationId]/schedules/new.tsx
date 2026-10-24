import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ErrorNotice } from '@/components/error-notice';
import { ScheduleForm } from '@/components/schedule-form';
import { Skeleton } from '@/components/skeleton';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import {
  canEdit,
  getElderProfile,
  getMedication,
  type ElderProfileDetail,
  type Medication,
  createSchedule,
} from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { medicationTitle, scheduleBody } from '@/utils/medication-form';

export default function NewScheduleScreen() {
  const { id, medicationId } = useLocalSearchParams<{ id: string; medicationId: string }>();
  const [data, setData] = useState<{ elder: ElderProfileDetail; medication: Medication }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([getElderProfile(id), getMedication(id, medicationId)]).then(
      ([elder, medication]) => {
        if (active) setData({ elder, medication });
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [id, medicationId, attempt]);

  if (data && (!canEdit(data.elder.currentUserRole) || data.medication.status === 'ARCHIVED')) {
    return (
      <Redirect
        href={{ pathname: '/elder/[id]/medications/[medicationId]', params: { id, medicationId } }}
      />
    );
  }

  return (
    <ThemedView style={styles.screen}>
      {data ? (
        <ScheduleForm
          title={medicationTitle(data.medication)}
          subtitle={[data.medication.form, data.elder.fullName].filter(Boolean).join(' • ')}
          onSubmit={(values) => createSchedule(medicationId, scheduleBody(values))}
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
            <View accessible accessibilityLabel="Đang tải lịch uống" style={styles.loading}>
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
