import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppointmentForm } from '@/components/appointment-form';
import { ErrorNotice } from '@/components/error-notice';
import { Skeleton } from '@/components/skeleton';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { canEdit, getElderProfile, type ElderProfileDetail } from '@/services/api';
import { errorMessage } from '@/utils/api-request';

export default function NewAppointmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [elder, setElder] = useState<ElderProfileDetail>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getElderProfile(id).then(
      (found) => {
        if (active) setElder(found);
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [id, attempt]);

  if (elder && !canEdit(elder.currentUserRole)) {
    return <Redirect href={{ pathname: '/schedule', params: { view: 'appointments' } }} />;
  }

  return (
    <ThemedView style={styles.screen}>
      {elder ? (
        <AppointmentForm elderId={id} />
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
