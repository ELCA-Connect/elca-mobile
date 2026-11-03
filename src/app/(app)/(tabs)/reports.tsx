import { ScrollView } from 'react-native';

import { ElderTab } from '@/components/elder-tab';
import { EmptyState } from '@/components/empty-state';
import { useTabContentInset } from '@/hooks/use-tab-content-inset';

export default function ReportsScreen() {
  const bottom = useTabContentInset();
  return (
    <ElderTab>
      {(elder) => (
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom }}>
          <EmptyState
            icon="assessment"
            title="Chưa có báo cáo"
            message={`Báo cáo sức khỏe của ${elder.fullName} sẽ hiện ở đây.`}
          />
        </ScrollView>
      )}
    </ElderTab>
  );
}
