import { ElderTab } from '@/components/elder-tab';
import { EmptyState } from '@/components/empty-state';

export default function ReportsScreen() {
  return (
    <ElderTab>
      {(elder) => (
        <EmptyState
          icon="assessment"
          title="Chưa có báo cáo"
          message={`Báo cáo sức khỏe của ${elder.fullName} sẽ hiện ở đây.`}
        />
      )}
    </ElderTab>
  );
}
