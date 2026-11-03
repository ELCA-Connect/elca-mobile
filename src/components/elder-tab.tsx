import { router, useIsFocused } from 'expo-router';
import { Fragment, useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ElderSwitcherHeader } from '@/components/elder-switcher-header';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Skeleton } from '@/components/skeleton';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';
import { useElders } from '@/hooks/use-elders';
import type { ElderProfile } from '@/services/api';
import { loadElders } from '@/services/elders';

type ElderTabProps = {
  /** The tab's content for the elder picked in the header. */
  children: (elder: ElderProfile) => ReactNode;
};

/**
 * A tab that shows one elder's data under the switcher header. Picking another elder remounts
 * `children`, so everything in it loads again for the new one.
 */
export function ElderTab({ children }: ElderTabProps) {
  const { top } = useSafeAreaInsets();
  const bottom = useTabContentInset();
  const focused = useIsFocused();
  const { elders, selected, error } = useElders();

  // Read again whenever the tab comes back into view: a profile may have been added or shared.
  useEffect(() => {
    if (focused) loadElders();
  }, [focused]);

  if (!elders) {
    return (
      <ThemedView style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
        {error ? (
          <View style={styles.padded}>
            <ErrorNotice message={error} onRetry={loadElders} />
          </View>
        ) : (
          <View accessible accessibilityLabel="Đang tải" style={[styles.padded, styles.loading]}>
            <Skeleton width={40} height={40} radius={20} />
            <View style={styles.loadingText}>
              <Skeleton width="50%" height={16} />
              <Skeleton width="30%" height={12} />
            </View>
          </View>
        )}
      </ThemedView>
    );
  }

  if (!selected) {
    return (
      <ThemedView style={[styles.screen, { paddingTop: top, paddingBottom: bottom }]}>
        <EmptyState
          icon="group"
          title="Chưa có hồ sơ người thân"
          message="Thêm hồ sơ người lớn tuổi để theo dõi thuốc, lịch khám và cảnh báo."
          action={{ label: 'Thêm người thân', onPress: () => router.push('/elder/new') }}
        />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <ElderSwitcherHeader elders={elders} selected={selected} />
      <Fragment key={selected.id}>{children(selected)}</Fragment>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  padded: {
    padding: Spacing.three,
  },
  loading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
  },
  loadingText: {
    flex: 1,
    gap: Spacing.two,
  },
});
