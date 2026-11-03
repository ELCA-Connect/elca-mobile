import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/empty-state';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';

export default function CareScreen() {
  const bottom = useTabContentInset();
  const { top } = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: top, paddingBottom: bottom }}>
      <EmptyState
        icon="health-and-safety"
        title="Sắp ra mắt"
        message="Dịch vụ đặt người chăm sóc và y tá tại nhà sẽ sớm có mặt."
      />
    </ScrollView>
  );
}
