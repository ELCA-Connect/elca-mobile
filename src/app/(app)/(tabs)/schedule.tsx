import { ElderTab } from '@/components/elder-tab';
import { EmptyState } from '@/components/empty-state';

export default function ScheduleScreen() {
  return (
    <ElderTab>
      {(elder) => (
        <EmptyState
          icon="calendar-month"
          title="Chưa có lịch trình"
          message={`Lịch uống thuốc và lịch hẹn của ${elder.fullName} sẽ hiện ở đây.`}
        />
      )}
    </ElderTab>
  );
}
