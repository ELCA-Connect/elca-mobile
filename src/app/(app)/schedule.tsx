import { EmptyState } from '@/components/empty-state';

export default function ScheduleScreen() {
  return (
    <EmptyState
      icon="calendar-month"
      title="Chưa có lịch trình"
      message="Lịch uống thuốc và lịch hẹn của người thân sẽ hiện ở đây."
    />
  );
}
