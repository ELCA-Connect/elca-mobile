import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { Icon } from '@/components/icon';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ApiError, errorMessage } from '@/utils/api-request';
import {
  ELDER_SECTIONS,
  elderBody,
  elderServerErrors,
  elderValues,
  maskDate,
  validateElder,
  type ElderBody,
  type ElderErrors,
  type ElderField,
  type ElderKey,
  type ElderSaved,
} from '@/utils/elder-form';
import { leave } from '@/utils/navigation';

type ElderFormProps = {
  /** The profile being edited. Leave out for a new one. */
  saved?: ElderSaved;
  /** Sends the body. Rejecting keeps the form open and shows the reason. */
  onSubmit: (body: ElderBody) => Promise<unknown>;
};

/**
 * The elder profile form, shared by "add" and "edit". Built from the Stitch screen
 * "Hồ sơ người thân (tạo / sửa)". Only the name is required, so the optional sections start
 * closed on a new profile.
 */
export function ElderForm({ saved, onSubmit }: ElderFormProps) {
  const { bottom } = useSafeAreaInsets();
  const [values, setValues] = useState(() => elderValues(saved));
  const [errors, setErrors] = useState<ElderErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(() => ELDER_SECTIONS.map((_, index) => index === 0 || Boolean(saved)));
  const inputs = useRef<Partial<Record<ElderKey, TextInput | null>>>({});

  const sections = ELDER_SECTIONS.map((section) => ({
    ...section,
    fields: section.fields.filter((field) => !(field.createOnly && saved)),
  }));

  function change(field: ElderField, text: string) {
    setValues({ ...values, [field.key]: field.kind === 'date' ? maskDate(text) : text });
    // The message goes away as soon as the user starts fixing the field.
    if (errors[field.key]) setErrors({ ...errors, [field.key]: undefined });
  }

  /** Opens every section that holds an error and puts the cursor in the first invalid field. */
  function reveal(found: ElderErrors) {
    setErrors(found);
    setOpen(open.map((isOpen, index) => isOpen || sections[index].fields.some((f) => found[f.key])));
    const first = sections.flatMap((section) => section.fields).find((field) => found[field.key]);
    // After the next render: the field may sit in a section that was closed until now.
    if (first) setTimeout(() => inputs.current[first.key]?.focus(), 50);
  }

  async function save() {
    const found = validateElder(values, saved);
    if (Object.keys(found).length > 0) {
      reveal(found);
      return;
    }

    const body = elderBody(values, saved);
    if (saved && Object.keys(body).length === 0) {
      leave();
      return;
    }

    setSaving(true);
    setFormError(undefined);
    try {
      await onSubmit(body);
      // The profile tab reads the list again when it regains focus.
      leave();
    } catch (caught) {
      const rejected = caught instanceof ApiError ? elderServerErrors(caught.errors) : {};
      reveal(rejected);
      // Without a field to point at, the message goes above the button.
      if (Object.keys(rejected).length === 0) {
        // 409: someone else saved first, so this form's `version` is stale and saving again
        // cannot work. Say what to do instead of the generic "try again".
        const conflict = caught instanceof ApiError && caught.status === 409;
        setFormError(
          conflict
            ? 'Hồ sơ vừa được người khác cập nhật. Quay lại rồi mở lại để sửa trên bản mới nhất.'
            : errorMessage(caught),
        );
      }
      setSaving(false);
    }
  }

  function renderField(field: ElderField) {
    if (field.kind === 'choice') {
      return (
        <ChoiceChips
          key={field.key}
          label={field.label}
          options={field.options ?? []}
          value={values[field.key]}
          disabled={saving}
          // A saved choice can be changed but not removed: PATCH has no way to send "none".
          allowClear={!saved?.[field.key]}
          onChange={(value) => setValues({ ...values, [field.key]: value })}
        />
      );
    }

    return (
      <TextField
        key={field.key}
        ref={(input) => {
          inputs.current[field.key] = input;
        }}
        label={field.label}
        icon={field.kind === 'phone' ? 'call' : undefined}
        value={values[field.key]}
        error={errors[field.key]}
        helper={field.helper}
        placeholder={field.placeholder}
        editable={!saving}
        multiline={field.kind === 'multiline'}
        keyboardType={
          field.kind === 'phone'
            ? 'phone-pad'
            : field.kind === 'number'
              ? 'decimal-pad'
              : field.kind === 'date'
                ? 'number-pad'
                : 'default'
        }
        autoCapitalize={field.key === 'fullName' || field.key === 'emergencyContactName' ? 'words' : 'sentences'}
        onChangeText={(text) => change(field, text)}
        onBlur={() => setErrors({ ...errors, [field.key]: validateElder(values, saved)[field.key] })}
      />
    );
  }

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
      {sections.map((section, index) => (
        <Section
          key={section.title}
          title={section.title}
          optional={section.optional}
          open={open[index]}
          onToggle={() => setOpen(open.map((isOpen, i) => (i === index ? !isOpen : isOpen)))}>
          {rows(section.fields).map((row) =>
            row.length === 1 ? (
              renderField(row[0])
            ) : (
              <View key={row[0].key} style={styles.pair}>
                {row.map((field) => (
                  <View key={field.key} style={styles.half}>
                    {renderField(field)}
                  </View>
                ))}
              </View>
            ),
          )}
        </Section>
      ))}

      <View style={styles.spacer} />
      {formError ? (
        <ThemedText
          type="caption"
          themeColor="error"
          role="alert"
          accessibilityLiveRegion="polite"
          style={styles.centered}>
          {formError}
        </ThemedText>
      ) : null}
      <Button label={saving ? 'Đang lưu…' : 'Lưu hồ sơ'} loading={saving} onPress={save} />
    </ScrollView>
  );
}

/** Groups consecutive half-width fields two to a row; every other field gets its own row. */
function rows(fields: ElderField[]) {
  const result: ElderField[][] = [];
  for (const field of fields) {
    const last = result[result.length - 1];
    if (field.half && last?.length === 1 && last[0].half) last.push(field);
    else result.push([field]);
  }
  return result;
}

type SectionProps = {
  title: string;
  optional: boolean;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

function Section({ title, optional, open, onToggle, children }: SectionProps) {
  const theme = useTheme();

  return (
    <ThemedView type="surface" style={[styles.card, { borderColor: theme.border }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}>
        <View style={styles.headerText}>
          <ThemedText type="cardTitle">{title}</ThemedText>
          {optional ? (
            <ThemedText type="caption" themeColor="textSecondary">
              Không bắt buộc
            </ThemedText>
          ) : null}
        </View>
        <View style={open && styles.flipped}>
          <Icon name="expand-more" size={24} color={theme.textSecondary} />
        </View>
      </Pressable>
      {open ? <View style={[styles.body, { borderTopColor: theme.border }]}>{children}</View> : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
    minHeight: 64,
  },
  headerText: {
    flex: 1,
  },
  flipped: {
    transform: [{ rotate: '180deg' }],
  },
  pressed: {
    opacity: 0.7,
  },
  body: {
    borderTopWidth: 1,
    padding: Spacing.three,
    gap: Spacing.four,
  },
  pair: {
    flexDirection: 'row',
    gap: Spacing.twoHalf,
  },
  half: {
    flex: 1,
  },
  spacer: {
    flexGrow: 1,
  },
  centered: {
    textAlign: 'center',
  },
});
