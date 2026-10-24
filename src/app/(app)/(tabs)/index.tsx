import { ElderTab } from '@/components/elder-tab';
import { EmptyState } from '@/components/empty-state';

export default function HomeScreen() {
  return (
    <ElderTab>
      {(elder) => (
        <EmptyState
          icon="monitor-heart"
          title="Chưa có dữ liệu sức khỏe"
          message={`Tình trạng, thuốc và cảnh báo của ${elder.fullName} sẽ hiện ở đây.`}
        />
      )}
    </ElderTab>
  );
}
