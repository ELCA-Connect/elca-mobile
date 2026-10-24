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
  getSchedule,
  updateSchedule,
  archiveSchedule,
  type MedicationSchedule,
} from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { medicationTitle, scheduleChanges } from '@/utils/medication-form';

export default function EditScheduleScreen() {
  const { id, medicationId, scheduleId } = useLocalSearchParams<{
    id: string;
    medicationId: string;
    scheduleId: string;
  }>();
  const [data, setData] = useState<{
    elder: ElderProfileDetail;
    medication: Medication;
    schedule: MedicationSchedule;
  }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      getElderProfile(id),
      getMedication(id, medicationId),
      getSchedule(medicationId, scheduleId),
    ]).then(
      ([elder, medication, schedule]) => {
        if (active) setData({ elder, medication, schedule });
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [id, medicationId, scheduleId, attempt]);

  if (
    data &&
    (!canEdit(data.elder.currentUserRole) ||
      data.medication.status === 'ARCHIVED' ||
      data.schedule.status === 'ARCHIVED')
  ) {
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
          saved={data.schedule}
          onSubmit={(values) =>
            updateSchedule(medicationId, scheduleId, scheduleChanges(values, data.schedule))
          }
          onArchive={() => archiveSchedule(medicationId, scheduleId)}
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
