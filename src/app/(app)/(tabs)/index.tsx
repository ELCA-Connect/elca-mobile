import { ScrollView } from 'react-native';

import { ElderTab } from '@/components/elder-tab';
import { EmptyState } from '@/components/empty-state';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';

export default function HomeScreen() {
  const bottom = useTabContentInset();
  return (
    <ElderTab>
      {(elder) => (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom }}>
          <EmptyState
            icon="monitor-heart"
            title="Chưa có dữ liệu sức khỏe"
            message={`Tình trạng, thuốc và cảnh báo của ${elder.fullName} sẽ hiện ở đây.`}
          />
        </ScrollView>
      )}
    </ElderTab>
  );
}
