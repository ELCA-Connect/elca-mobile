import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ElderTab } from '@/components/elder-tab';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { ListCard, ListRow } from '@/components/list-card';
import { SegmentedControl } from '@/components/segmented-control';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  canEdit,
  getMedications,
  getSchedules,
  type ElderProfile,
  type Medication,
} from '@/services/api';
import { errorMessage } from '@/utils/api-request';
import { dayMonth, weekdayLong } from '@/utils/format';
import { medicationLine, medicationTitle } from '@/utils/medication-form';

type Pane = 'medications' | 'appointments';

export default function ScheduleScreen() {
  const [view, setView] = useState<Pane>('medications');
  return (
    <ElderTab>
      {(elder) => (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={styles.content}>
          <View>
            <ThemedText type="heading">Lịch trình</ThemedText>
            <ThemedText
              type="caption"
              themeColor="textSecondary">{`${weekdayLong(new Date())}, ${dayMonth(new Date())}`}</ThemedText>
          </View>
          <SegmentedControl<Pane>
            label="Loại lịch"
            options={[
              { value: 'medications', label: 'Thuốc' },
              { value: 'appointments', label: 'Lịch khám' },
            ]}
            value={view}
            onChange={setView}
          />
          {view === 'medications' ? (
            <Medications elder={elder} />
          ) : (
            // E6 (T-060) puts the appointment list here.
            <EmptyState
              icon="calendar-month"
              title="Chưa có lịch khám"
              message={`Lịch khám của ${elder.fullName} sẽ hiện ở đây.`}
            />
          )}
        </ScrollView>
      )}
    </ElderTab>
  );
}

function Medications({ elder }: { elder: ElderProfile }) {
  const focused = useIsFocused();
  const theme = useTheme();
  const [rows, setRows] = useState<{ medication: Medication; line: string }[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!focused) return;
    let active = true;
    // ponytail: one page of 100 and one schedule request per medication. Move to usePagedList
    // and a schedule summary from the backend if an elder ever takes that many.
    getMedications(elder.id, { status: 'ACTIVE', size: 100, sort: ['name,asc'] })
      .then((page) =>
        Promise.all(
          page.content.map(async (medication) => ({
            medication,
            // A failed summary only shortens the second line.
            line: medicationLine(
              medication,
              await getSchedules(medication.medicationId, 'ACTIVE').catch(() => []),
            ),
          })),
        ),
      )
      .then(
        (found) => {
          if (!active) return;
          setRows(found);
          setError(undefined);
        },
        (caught: unknown) => {
          if (active) setError(errorMessage(caught));
        },
      );
    return () => {
      active = false;
    };
  }, [focused, elder.id, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  const add = () =>
    router.push({ pathname: '/elder/[id]/medications/new', params: { id: elder.id } });

  return (
    <View style={styles.list}>
      {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
      {!rows && !error ? (
        <View accessible accessibilityLabel="Đang tải thuốc" style={styles.list}>
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} width="100%" height={72} />
          ))}
        </View>
      ) : null}
      {rows?.length === 0 ? (
        <EmptyState
          icon="medication"
          title="Chưa có thuốc"
          message={`Thêm thuốc ${elder.fullName} đang dùng để được nhắc đúng giờ.`}
          action={
            canEdit(elder.currentUserRole) ? { label: 'Thêm thuốc', onPress: add } : undefined
          }
        />
      ) : null}
      {rows && rows.length > 0 ? (
        <>
          <ThemedText
            type="cardTitle"
            accessibilityRole="header">{`Thuốc đang dùng (${rows.length})`}</ThemedText>
          <ListCard>
            {rows.map(({ medication, line }, index) => (
              <ListRow
                key={medication.medicationId}
                divided={index > 0}
                title={medicationTitle(medication)}
                subtitle={line || undefined}
                leading={
                  <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
                    <Icon name="medication" color={theme.primary} />
                  </View>
                }
                trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
                onPress={() =>
                  router.push({
                    pathname: '/elder/[id]/medications/[medicationId]',
                    params: { id: elder.id, medicationId: medication.medicationId },
                  })
                }
              />
            ))}
          </ListCard>
          {canEdit(elder.currentUserRole) ? <Button label="Thêm thuốc" onPress={add} /> : null}
        </>
      ) : null}
      {rows ? (
        <ListCard>
          <ListRow
            title="Thuốc tạm ngừng và đã lưu trữ"
            trailing={<Icon name="chevron-right" color={theme.textSecondary} />}
            onPress={() =>
              router.push({ pathname: '/elder/[id]/medications', params: { id: elder.id } })
            }
          />
        </ListCard>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.four },
  list: { gap: Spacing.three },
  tile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
