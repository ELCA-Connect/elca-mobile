import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppointmentForm } from '@/components/appointment-form';
import { ErrorNotice } from '@/components/error-notice';
import { Skeleton } from '@/components/skeleton';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import {
  canEdit,
  getAppointment,
  getElderProfile,
  getReminders,
  type Appointment,
  type AppointmentReminder,
  type ElderProfileDetail,
} from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { configuredOffsets } from '@/utils/appointments';

export default function EditAppointmentScreen() {
  const { id, appointmentId } = useLocalSearchParams<{ id: string; appointmentId: string }>();
  const [data, setData] = useState<{
    elder: ElderProfileDetail;
    appointment: Appointment;
    reminders: AppointmentReminder[];
  }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    // The form needs the current reminders to know what changed, so they are not optional here.
    Promise.all([getElderProfile(id), getAppointment(appointmentId), getReminders(appointmentId)]).then(
      ([elder, appointment, reminders]) => {
        if (active) setData({ elder, appointment, reminders });
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [id, appointmentId, attempt]);

  if (data && (!canEdit(data.elder.currentUserRole) || data.appointment.status !== 'SCHEDULED')) {
    return (
      <Redirect
        href={{ pathname: '/elder/[id]/appointments/[appointmentId]', params: { id, appointmentId } }}
      />
    );
  }

  return (
    <ThemedView style={styles.screen}>
      {data ? (
        <AppointmentForm
          elderId={id}
          saved={data.appointment}
          offsets={configuredOffsets(data.reminders)}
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
            <View accessible accessibilityLabel="Đang tải" style={styles.loading}>
              <Skeleton width="100%" height={280} radius={Radius.card} />
              <Skeleton width="100%" height={200} radius={Radius.card} />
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
