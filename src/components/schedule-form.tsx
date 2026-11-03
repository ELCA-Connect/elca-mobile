import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Icon } from '@/components/icon';
import { TextField, type TextFieldProps } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { MedicationSchedule, Weekday } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { maskDate } from '@/utils/elder-form';
import {
  maskTime,
  scheduleChanges,
  scheduleSentence,
  scheduleServerErrors,
  scheduleValues,
  validateSchedule,
  WEEKDAYS,
  type ScheduleErrors,
  type ScheduleValues,
} from '@/utils/medication-form';
import { leave } from '@/utils/navigation';

type ScheduleFormProps = {
  title: string;
  subtitle: string;
  saved?: MedicationSchedule;
  onSubmit: (values: ScheduleValues) => Promise<unknown>;
  onArchive?: () => Promise<unknown>;
};

const INPUT_ORDER = ['doseAmount', 'doseUnit', 'scheduledTime', 'startDate', 'endDate'] as const;

export function ScheduleForm({ title, subtitle, saved, onSubmit, onArchive }: ScheduleFormProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [values, setValues] = useState(() => scheduleValues(saved));
  const [errors, setErrors] = useState<ScheduleErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [archiveError, setArchiveError] = useState<string>();
  const inputs = useRef<Partial<Record<keyof ScheduleValues, TextInputInstance | null>>>({});
  const sentence = scheduleSentence(values);
  const locked = saving || archiving;

  function change<K extends keyof ScheduleValues>(key: K, value: ScheduleValues[K]) {
    setValues({ ...values, [key]: value });
    setErrors({ ...errors, [key]: undefined });
  }

  function reveal(found: ScheduleErrors) {
    setErrors(found);
    const first = INPUT_ORDER.find((key) => found[key]);
    if (first) inputs.current[first]?.focus();
  }

  async function save() {
    const found = validateSchedule(values);
    if (Object.keys(found).length) {
      reveal(found);
      return;
    }
    if (saved && !Object.keys(scheduleChanges(values, saved)).length) {
      leave('/schedule');
      return;
    }
    setSaving(true);
    setFormError(undefined);
    try {
      await onSubmit(values);
      leave('/schedule');
    } catch (caught) {
      const rejected = caught instanceof ApiError ? scheduleServerErrors(caught.errors) : {};
      reveal(rejected);
      if (!Object.keys(rejected).length)
        setFormError(
          caught instanceof ApiError && caught.status === 409
            ? 'Lịch uống vừa được cập nhật. Quay lại rồi mở lại để sửa trên bản mới nhất.'
            : errorMessage(caught),
        );
      setSaving(false);
    }
  }

  async function archive() {
    if (!onArchive) return;
    setArchiving(true);
    setArchiveError(undefined);
    try {
      await onArchive();
      setConfirming(false);
      leave('/schedule');
    } catch (caught) {
      setArchiveError(errorMessage(caught));
      setArchiving(false);
    }
  }

  function field(key: (typeof INPUT_ORDER)[number], props: TextFieldProps) {
    return (
      <TextField
        {...props}
        value={values[key]}
        error={errors[key]}
        editable={!locked}
        ref={(input) => {
          inputs.current[key] = input;
        }}
        onChangeText={(text) =>
          change(
            key,
            key === 'scheduledTime'
              ? maskTime(text)
              : key === 'startDate' || key === 'endDate'
                ? maskDate(text)
                : text,
          )
        }
      />
    );
  }

  return (
    <>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        <ThemedView type="surface" style={[styles.card, { borderColor: theme.border }]}>
          <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
            <Icon name="medication" color={theme.primary} />
          </View>
          <View style={styles.half}>
            <ThemedText type="label" style={styles.title}>{title}</ThemedText>
            <ThemedText type="micro" themeColor="textSecondary">
              {subtitle}
            </ThemedText>
          </View>
        </ThemedView>
        <View style={styles.pair}>
          <View style={styles.half}>
            {field('doseAmount', { label: 'Liều mỗi lần', keyboardType: 'decimal-pad' })}
          </View>
          <View style={styles.half}>{field('doseUnit', { label: 'Đơn vị', maxLength: 30 })}</View>
        </View>
        {field('scheduledTime', {
          label: 'Giờ uống',
          keyboardType: 'number-pad',
          helper: 'Theo giờ Việt Nam.',
          icon: 'schedule',
        })}
        <View style={styles.group}>
          <ChoiceChips
            label="Lặp lại"
            disabled={locked}
            value={values.recurrenceType}
            options={[
              { value: 'DAILY', label: 'Hằng ngày' },
              { value: 'WEEKLY', label: 'Hằng tuần' },
            ]}
            onChange={(value) =>
              change('recurrenceType', value as ScheduleValues['recurrenceType'])
            }
          />
          {errors.recurrenceType ? (
            <ThemedText type="caption" themeColor="error" role="alert">
              {errors.recurrenceType}
            </ThemedText>
          ) : null}
        </View>
        {values.recurrenceType === 'WEEKLY' ? (
          <View style={styles.group}>
            <ThemedText type="label">Vào các ngày</ThemedText>
            <WeekdayPicker
              value={values.daysOfWeek}
              disabled={locked}
              onChange={(days) => change('daysOfWeek', days)}
            />
            {errors.daysOfWeek ? (
              <ThemedText type="caption" themeColor="error" role="alert">
                {errors.daysOfWeek}
              </ThemedText>
            ) : null}
          </View>
        ) : null}
        <View style={styles.pair}>
          <View style={styles.half}>
            {field('startDate', {
              label: 'Bắt đầu',
              keyboardType: 'number-pad',
              placeholder: 'dd/MM/yyyy',
            })}
          </View>
          <View style={styles.half}>
            {field('endDate', {
              label: 'Kết thúc',
              keyboardType: 'number-pad',
              placeholder: 'Không bắt buộc',
            })}
          </View>
        </View>
        {sentence ? (
          <View style={[styles.summary, { backgroundColor: theme.backgroundSelected }]}>
            <ThemedText type="body" accessibilityLiveRegion="polite">
              {sentence}
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.spacer} />
        {formError ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            {formError}
          </ThemedText>
        ) : null}
        <Button
          label={saving ? 'Đang lưu…' : 'Lưu lịch uống'}
          loading={saving}
          disabled={archiving}
          onPress={save}
        />
        {onArchive ? (
          <View style={[styles.danger, { borderTopColor: theme.border }]}>
            <Button
              variant="danger"
              label="Lưu trữ lịch uống"
              disabled={locked}
              onPress={() => {
                setArchiveError(undefined);
                setConfirming(true);
              }}
            />
          </View>
        ) : null}
      </ScrollView>
      <ConfirmDialog
        visible={confirming}
        title="Lưu trữ lịch uống này?"
        message="Thuốc sẽ không còn được nhắc theo lịch này."
        confirmLabel="Lưu trữ"
        busy={archiving}
        error={archiveError}
        onConfirm={archive}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}

function WeekdayPicker({
  value,
  disabled,
  onChange,
}: {
  value: Weekday[];
  disabled: boolean;
  onChange: (days: Weekday[]) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.days} accessibilityLabel="Các ngày trong tuần">
      {WEEKDAYS.map((day) => {
        const checked = value.includes(day.value);
        return (
          <Pressable
            key={day.value}
            accessibilityRole="checkbox"
            accessibilityState={{ checked, disabled }}
          aria-checked={checked}
            accessibilityLabel={day.long}
            disabled={disabled}
            onPress={() =>
              onChange(checked ? value.filter((item) => item !== day.value) : [...value, day.value])
            }
            style={({ pressed }) => [
              styles.day,
              {
                backgroundColor: checked ? theme.backgroundSelected : theme.surface,
                borderColor: checked ? theme.primary : theme.outline,
                opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
              },
            ]}>
            {checked ? <Icon name="check" size={14} color={theme.primary} /> : null}
            <ThemedText type="micro" themeColor={checked ? 'primary' : 'text'}>
              {day.short}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: Spacing.four },
  title: { fontFamily: Fonts.bold },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    padding: Spacing.three,
    paddingVertical: Spacing.twoHalf,
    borderWidth: 1,
    borderRadius: Radius.button,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: Radius.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pair: { flexDirection: 'row', gap: Spacing.twoHalf },
  half: { flex: 1, minWidth: 0 },
  group: { gap: Spacing.two },
  days: { flexDirection: 'row', gap: Spacing.one },
  day: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: { padding: Spacing.three, borderRadius: Radius.card },
  spacer: { flexGrow: 1 },
  danger: { borderTopWidth: 1, paddingTop: Spacing.three },
});
