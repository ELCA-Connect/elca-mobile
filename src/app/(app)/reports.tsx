import { EmptyState } from '@/components/empty-state';

export default function ReportsScreen() {
  return (
    <EmptyState
      icon="assessment"
      title="Chưa có báo cáo"
      message="Báo cáo sức khỏe của người thân sẽ hiện ở đây."
    />
  );
}
