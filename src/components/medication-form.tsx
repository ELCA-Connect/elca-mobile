import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { TextField, type TextFieldProps } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MedicationLayout, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { Medication, MedicationBody } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import {
  MEDICATION_FORMS,
  medicationBody,
  medicationServerErrors,
  medicationValues,
  validateMedication,
  type MedicationErrors,
  type MedicationKey,
} from '@/utils/medication-form';
import { leave } from '@/utils/navigation';

type MedicationFormProps = {
  elderName: string;
  saved?: Medication;
  onSubmit: (body: Partial<MedicationBody>) => Promise<Medication>;
  onSaved?: (medication: Medication) => void;
};

const INPUT_ORDER: MedicationKey[] = [
  'name',
  'strengthValue',
  'strengthUnit',
  'form',
  'purpose',
  'instructions',
  'prescribedBy',
  'notes',
];

export function MedicationForm({ elderName, saved, onSubmit, onSaved }: MedicationFormProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [values, setValues] = useState(() => medicationValues(saved));
  const [other, setOther] = useState(
    () => values.form !== '' && !MEDICATION_FORMS.includes(values.form),
  );
  const [errors, setErrors] = useState<MedicationErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const inputs = useRef<Partial<Record<MedicationKey, TextInputInstance | null>>>({});

  function change(key: MedicationKey, value: string) {
    setValues({ ...values, [key]: value });
    setErrors({ ...errors, [key]: undefined });
  }

  function reveal(found: MedicationErrors) {
    setErrors(found);
    const first = INPUT_ORDER.find((key) => found[key] && inputs.current[key]);
    if (first) inputs.current[first]?.focus();
  }

  async function save() {
    const found = validateMedication(values, saved);
    if (Object.keys(found).length) {
      reveal(found);
      return;
    }
    const body = medicationBody(values, saved);
    if (saved && !Object.keys(body).length) {
      leave('/schedule');
      return;
    }
    setSaving(true);
    setFormError(undefined);
    try {
      const medication = await onSubmit(body);
      if (onSaved) onSaved(medication);
      else leave('/schedule');
    } catch (caught) {
      const rejected = caught instanceof ApiError ? medicationServerErrors(caught.errors) : {};
      reveal(rejected);
      if (!Object.keys(rejected).length)
        setFormError(
          caught instanceof ApiError && caught.status === 409
            ? 'Thuốc vừa được cập nhật. Quay lại rồi mở lại để sửa trên bản mới nhất.'
            : errorMessage(caught),
        );
      setSaving(false);
    }
  }

  function field(key: MedicationKey, props: TextFieldProps) {
    return (
      <TextField
        {...props}
        value={values[key]}
        error={errors[key]}
        editable={!saving}
        ref={(input) => {
          inputs.current[key] = input;
        }}
        onChangeText={(text) => change(key, text)}
      />
    );
  }

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
      <ThemedView type="surface" style={[styles.card, { borderColor: theme.border }]}>
        <Avatar name={elderName} size={MedicationLayout.avatarSize} />
        <View style={styles.half}>
          <ThemedText type="caption" themeColor="textSecondary">
            Cho <ThemedText type="label">{elderName}</ThemedText>
          </ThemedText>
        </View>
      </ThemedView>
      {field('name', {
        label: 'Tên thuốc (bắt buộc)',
        placeholder: 'Ví dụ: Amlodipine',
        autoCapitalize: 'words',
        maxLength: 200,
      })}
      <View style={styles.pair}>
        <View style={styles.half}>
          {field('strengthValue', {
            label: 'Hàm lượng',
            placeholder: '5',
            keyboardType: 'decimal-pad',
          })}
        </View>
        <View style={styles.half}>
          {field('strengthUnit', {
            label: 'Đơn vị',
            placeholder: 'mg',
            autoCapitalize: 'none',
            maxLength: 30,
          })}
        </View>
      </View>
      <View style={styles.group}>
        <ChoiceChips
          label="Dạng thuốc"
          allowClear
          disabled={saving}
          options={[
            ...MEDICATION_FORMS.map((label) => ({ value: label, label })),
            { value: 'other', label: 'Khác' },
          ]}
          value={other ? 'other' : values.form}
          onChange={(value) => {
            setOther(value === 'other');
            change('form', value === 'other' ? '' : value);
          }}
        />
        {other ? (
          field('form', { label: 'Dạng thuốc khác', maxLength: 50 })
        ) : errors.form ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            {errors.form}
          </ThemedText>
        ) : null}
      </View>
      {field('purpose', { label: 'Công dụng', placeholder: 'Ví dụ: Huyết áp', maxLength: 255 })}
      {field('instructions', {
        label: 'Cách dùng',
        placeholder: 'Ví dụ: Uống sau bữa tối',
        multiline: true,
        maxLength: 2000,
      })}
      {field('prescribedBy', { label: 'Bác sĩ kê đơn', autoCapitalize: 'words', maxLength: 200 })}
      {field('notes', { label: 'Ghi chú', multiline: true, maxLength: 2000 })}
      <View style={styles.spacer} />
      <View style={styles.group}>
        {formError ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            {formError}
          </ThemedText>
        ) : null}
        <Button
          label={saving ? 'Đang lưu…' : saved ? 'Lưu thay đổi' : 'Lưu và đặt lịch uống'}
          loading={saving}
          onPress={save}
        />
        {!saved ? (
          <ThemedText type="micro" themeColor="textSecondary" style={styles.centered}>
            Thuốc chỉ được nhắc sau khi có lịch uống.
          </ThemedText>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, gap: Spacing.four },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    padding: Spacing.three,
    paddingVertical: Spacing.twoHalf,
    borderWidth: 1,
    borderRadius: Radius.button,
  },
  pair: { flexDirection: 'row', gap: Spacing.twoHalf },
  half: { flex: 1, minWidth: 0 },
  group: { gap: Spacing.two },
  spacer: { flexGrow: 1 },
  centered: { textAlign: 'center' },
});
