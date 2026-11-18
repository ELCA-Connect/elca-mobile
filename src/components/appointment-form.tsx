import { router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CheckChips, ChoiceChips } from '@/components/choice-chips';
import { Icon, type IconName } from '@/components/icon';
import { TextField, type TextFieldProps } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  cancelReminders,
  createAppointment,
  replaceReminders,
  updateAppointment,
  type Appointment,
} from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import {
  APPOINTMENT_TYPES,
  appointmentBody,
  appointmentChanges,
  appointmentInstant,
  appointmentServerErrors,
  appointmentValues,
  DURATIONS,
  futureOffsets,
  isMoved,
  offsetText,
  REMINDER_OFFSETS,
  reminderPlan,
  validateAppointment,
  type AppointmentErrors,
  type AppointmentKey,
} from '@/utils/appointments';
import { maskDate, type Option } from '@/utils/elder-form';
import { maskTime } from '@/utils/medication-form';
import { leave } from '@/utils/navigation';

type AppointmentFormProps = {
  elderId: string;
  saved?: Appointment;
  /** The offsets set on `saved`, from configuredOffsets(). A new appointment starts with the defaults. */
  offsets?: number[];
};

const INPUT_ORDER = [
  'title',
  'date',
  'time',
  'doctorName',
  'specialty',
  'facilityName',
  'facilityAddress',
  'facilityPhone',
  'reason',
  'notes',
] as const;

type InputKey = (typeof INPUT_ORDER)[number];

/** A value saved from elsewhere that is not one of the quick picks stays pickable. */
function withSaved(options: Option[], saved: string | undefined, label: (value: string) => string) {
  return !saved || options.some((option) => option.value === saved)
    ? options
    : [...options, { value: saved, label: label(saved) }];
}

export function AppointmentForm({ elderId, saved, offsets = [] }: AppointmentFormProps) {
  const { bottom } = useSafeAreaInsets();
  const [values, setValues] = useState(() => appointmentValues(saved, saved ? offsets : undefined));
  // The saved type after mapping labels to codes, so "Tái khám" matches its FOLLOW_UP chip.
  const [initialType] = useState(values.appointmentType);
  const [errors, setErrors] = useState<AppointmentErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const inputs = useRef<Partial<Record<InputKey, TextInputInstance | null>>>({});

  const types = withSaved(APPOINTMENT_TYPES, initialType || undefined, (value) => value);
  const durations = withSaved(
    DURATIONS,
    saved?.estimatedDurationMinutes == null ? undefined : String(saved.estimatedDurationMinutes),
    (value) => offsetText(Number(value)),
  );
  const reminderOptions = [...new Set([...REMINDER_OFFSETS, ...offsets])]
    .sort((a, b) => b - a)
    .map((minutes) => ({ value: String(minutes), label: offsetText(minutes) }));
  const current = saved ? offsets : [];
  const dropped = futureOffsets(values.reminders, values).length < values.reminders.length
    ? values.reminders.filter((minutes) => !futureOffsets([minutes], values).length)
    : [];
  const dateKnown = appointmentInstant(values) !== undefined;
  const detail = (appointmentId: string, notice?: 'reminders') =>
    ({
      pathname: '/elder/[id]/appointments/[appointmentId]',
      params: { id: elderId, appointmentId, ...(notice ? { notice } : {}) },
    }) as const;

  function change(key: AppointmentKey, value: string) {
    setValues({ ...values, [key]: value });
    setErrors({ ...errors, [key]: undefined });
  }

  function reveal(found: AppointmentErrors) {
    setErrors(found);
    const first = INPUT_ORDER.find((key) => found[key] && inputs.current[key]);
    if (first) inputs.current[first]?.focus();
  }

  /** Creates or updates the appointment and returns its id. */
  async function persist() {
    if (!saved) return (await createAppointment(elderId, appointmentBody(values))).appointmentId;
    const changes = appointmentChanges(values, saved);
    if (Object.keys(changes).length) await updateAppointment(saved.appointmentId, changes);
    return saved.appointmentId;
  }

  async function save() {
    const found = validateAppointment(values, saved);
    if (Object.keys(found).length) {
      reveal(found);
      return;
    }
    const plan = reminderPlan(values.reminders, current, !!saved && isMoved(values, saved));
    if (saved && plan === 'keep' && !Object.keys(appointmentChanges(values, saved)).length) {
      leave(detail(saved.appointmentId));
      return;
    }
    // The backend now drops past offsets itself (measured 2026-11-16); dropping them here too keeps
    // the request matching the "Mốc đã qua" notice the form shows.
    const ahead = futureOffsets(values.reminders, values);
    setSaving(true);
    setFormError(undefined);

    let appointmentId: string;
    try {
      appointmentId = await persist();
    } catch (caught) {
      const rejected = caught instanceof ApiError ? appointmentServerErrors(caught.errors) : {};
      reveal(rejected);
      const onInput = Object.keys(rejected).some((key) => (INPUT_ORDER as readonly string[]).includes(key));
      if (!onInput) {
        setFormError(
          caught instanceof ApiError && caught.status === 409
            ? 'Lịch khám vừa được cập nhật. Quay lại rồi mở lại để sửa trên bản mới nhất.'
            : Object.values(rejected)[0] ?? errorMessage(caught),
        );
      }
      setSaving(false);
      return;
    }

    try {
      if (plan === 'replace' && ahead.length) await replaceReminders(appointmentId, ahead);
      else if (plan !== 'keep' && current.length) await cancelReminders(appointmentId);
    } catch {
      if (!saved) {
        // The appointment exists now; saving the form again would create a second one.
        router.replace(detail(appointmentId, 'reminders'));
        return;
      }
      setFormError('Đã lưu lịch khám nhưng chưa lưu được nhắc lịch. Bấm lưu để thử lại.');
      setSaving(false);
      return;
    }

    if (saved) leave(detail(appointmentId));
    // Replace the form so back from the new appointment returns to the list.
    else router.replace(detail(appointmentId));
  }

  function field(key: InputKey, props: TextFieldProps) {
    return (
      <TextField
        {...props}
        value={values[key]}
        error={errors[key]}
        editable={!saving}
        ref={(input) => {
          inputs.current[key] = input;
        }}
        // The date and time fields put in their own "/" and ":" while the user types.
        onChangeText={(text) =>
          change(key, key === 'date' ? maskDate(text) : key === 'time' ? maskTime(text) : text)
        }
      />
    );
  }

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
      <Card icon="calendar-month" title="Lịch khám">
        {field('title', {
          label: 'Tên lịch khám (bắt buộc)',
          placeholder: 'Ví dụ: Khám tim mạch định kỳ',
          maxLength: 150,
        })}
        <ChoiceChips
          label="Loại khám"
          allowClear
          disabled={saving}
          options={types}
          value={values.appointmentType}
          onChange={(value) => change('appointmentType', value)}
        />
        <View style={styles.pair}>
          <View style={styles.wide}>
            {field('date', {
              label: 'Ngày (bắt buộc)',
              placeholder: 'dd/mm/yyyy',
              keyboardType: 'number-pad',
              maxLength: 10,
            })}
          </View>
          <View style={styles.narrow}>
            {field('time', {
              label: 'Giờ',
              placeholder: '09:00',
              keyboardType: 'number-pad',
              maxLength: 5,
            })}
          </View>
        </View>
        <ChoiceChips
          label="Thời gian dự kiến"
          allowClear
          disabled={saving}
          options={durations}
          value={values.duration}
          onChange={(value) => change('duration', value)}
        />
      </Card>
      <Card icon="health-and-safety" title="Bác sĩ & nơi khám" subtitle="Không bắt buộc">
        <View style={styles.pair}>
          <View style={styles.wide}>
            {field('doctorName', { label: 'Bác sĩ', autoCapitalize: 'words', maxLength: 150 })}
          </View>
          <View style={styles.narrow}>
            {field('specialty', { label: 'Chuyên khoa', placeholder: 'Tim mạch', maxLength: 150 })}
          </View>
        </View>
        {field('facilityName', { label: 'Bệnh viện / phòng khám', maxLength: 200 })}
        {field('facilityAddress', { label: 'Địa chỉ', maxLength: 500 })}
        {field('facilityPhone', {
          label: 'Số điện thoại nơi khám',
          icon: 'call',
          keyboardType: 'phone-pad',
          maxLength: 20,
        })}
      </Card>
      <Card icon="notes" title="Lý do & ghi chú" subtitle="Không bắt buộc">
        {field('reason', { label: 'Lý do khám', maxLength: 500 })}
        {field('notes', {
          label: 'Ghi chú',
          placeholder: 'Ví dụ: Nhịn ăn sáng, mang sổ khám',
          multiline: true,
          maxLength: 2000,
        })}
      </Card>
      <Card icon="notifications" title="Nhắc trước">
        <CheckChips
          label="Nhắc trước"
          labelHidden
          disabled={saving}
          options={reminderOptions}
          value={values.reminders.map(String)}
          onChange={(picked) => setValues({ ...values, reminders: picked.map(Number) })}
        />
        {dateKnown && dropped.length ? (
          <ThemedText type="caption" themeColor="textSecondary">
            {`Mốc đã qua sẽ không được đặt: ${dropped.map(offsetText).join(', ')}.`}
          </ThemedText>
        ) : null}
      </Card>
      <View style={styles.spacer} />
      <View style={styles.group}>
        {formError ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            {formError}
          </ThemedText>
        ) : null}
        <Button
          label={saving ? 'Đang lưu…' : saved ? 'Lưu thay đổi' : 'Lưu lịch khám'}
          loading={saving}
          onPress={save}
        />
      </View>
    </ScrollView>
  );
}

function Card({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <ThemedView
      type="surface"
      style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
          <Icon name={icon} color={theme.primary} />
        </View>
        <View style={styles.flex}>
          <ThemedText type="cardTitle" accessibilityRole="header">
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {subtitle}
            </ThemedText>
          ) : null}
        </View>
      </View>
      <View style={[styles.cardBody, { borderTopColor: theme.border }]}>{children}</View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: Spacing.three },
  card: { borderRadius: Radius.card, borderWidth: 1, overflow: 'hidden' },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 64,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
  },
  tile: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, minWidth: 0 },
  cardBody: { gap: Spacing.four, padding: Spacing.three, borderTopWidth: 1 },
  pair: { flexDirection: 'row', gap: Spacing.twoHalf },
  wide: { flex: 3, minWidth: 0 },
  narrow: { flex: 2, minWidth: 0 },
  spacer: { flexGrow: 1 },
  group: { gap: Spacing.two },
});
