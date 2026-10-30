import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ElderForm } from '@/components/elder-form';
import { ErrorNotice } from '@/components/error-notice';
import { Skeleton } from '@/components/skeleton';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import {
  canEdit,
  getElderProfile,
  updateElderProfile,
  type ElderProfileDetail,
} from '@/services/api';
import { errorMessage } from '@/utils/api-request';

// The title and the back button come from the stack header (see src/app/_layout.tsx).
export default function EditElderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [elder, setElder] = useState<ElderProfileDetail>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    getElderProfile(id).then(setElder, (caught: unknown) => setError(errorMessage(caught)));
  }, [id, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  // A viewer reaching this through a link: the profile is still there to read, the form is not.
  if (elder && !canEdit(elder.currentUserRole)) {
    return <Redirect href={{ pathname: '/elder/[id]', params: { id } }} />;
  }

  return (
    <ThemedView style={styles.screen}>
      {elder ? (
        // `version` is the one the form was loaded with: the backend answers 409 when someone
        // else saved in between.
        <ElderForm
          saved={elder}
          savedAvatarUrl={elder.avatarUrl}
          onSubmit={(body, avatar) =>
            updateElderProfile(id, { ...body, version: elder.version }, avatar)
          }
        />
      ) : (
        <View style={styles.content}>
          {error ? (
            <ErrorNotice message={error} onRetry={retry} />
          ) : (
            <View accessible accessibilityLabel="Đang tải hồ sơ" style={styles.loading}>
              <Skeleton width="100%" height={240} radius={Radius.card} />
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
  screen: {
    flex: 1,
  },
  content: {
    padding: Spacing.three,
  },
  loading: {
    gap: Spacing.three,
  },
});
