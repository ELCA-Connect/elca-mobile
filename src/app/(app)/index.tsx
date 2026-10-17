import { EmptyState } from '@/components/empty-state';

export default function HomeScreen() {
  return (
    <EmptyState
      icon="monitor-heart"
      title="Chưa có dữ liệu sức khỏe"
      message="Tình trạng, thuốc và cảnh báo của người thân sẽ hiện ở đây."
    />
  );
}
