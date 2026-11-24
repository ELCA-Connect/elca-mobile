import { launchImageLibraryAsync } from 'expo-image-picker';
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { Icon, type IconName } from '@/components/icon';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ApiError, errorMessage } from '@/utils/api-request';
import { avatarFile, type AvatarFile } from '@/utils/avatar';
import {
  bmi,
  ELDER_SECTIONS,
  elderBody,
  elderServerErrors,
  elderValues,
  filledCount,
  maskDate,
  parseDate,
  validateElder,
  type ElderBody,
  type ElderErrors,
  type ElderField,
  type ElderKey,
  type ElderSaved,
} from '@/utils/elder-form';
import { ageFrom, decimal } from '@/utils/format';
import { leave } from '@/utils/navigation';

// In ELDER_SECTIONS order.
const SECTION_ICONS: IconName[] = ['person', 'monitor-heart', 'directions-walk', 'contact-emergency'];

type ElderFormProps = {
  /** The profile being edited. Leave out for a new one. */
  saved?: ElderSaved;
  /** The saved photo of the profile being edited. */
  savedAvatarUrl?: string | null;
  /** Sends the body, and the photo when one was picked. Rejecting keeps the form open. */
  onSubmit: (body: ElderBody, avatar?: AvatarFile) => Promise<unknown>;
};

/**
 * The elder profile form, shared by "add" and "edit". Built from the Stitch screen
 * "Hồ sơ người thân (tạo / sửa)". Only the name is required, so the optional sections start
 * closed on a new profile.
 */
export function ElderForm({ saved, savedAvatarUrl, onSubmit }: ElderFormProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [values, setValues] = useState(() => elderValues(saved));
  const [errors, setErrors] = useState<ElderErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  // A picked photo waiting to be saved, and why the last pick was refused.
  const [photo, setPhoto] = useState<AvatarFile>();
  const [photoError, setPhotoError] = useState<string>();
  const [open, setOpen] = useState(() => ELDER_SECTIONS.map((_, index) => index === 0 || Boolean(saved)));
  const inputs = useRef<Partial<Record<ElderKey, TextInputInstance | null>>>({});

  const sections = ELDER_SECTIONS.map((section) => ({
    ...section,
    fields: section.fields.filter((field) => !(field.createOnly && saved)),
  }));
  const allFields = sections.flatMap((section) => section.fields);
  const isoBirth = parseDate(values.dateOfBirth);
  const age = isoBirth ? ageFrom(isoBirth) : undefined;
  const index = bmi(values.heightCm, values.weightKg);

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
    if (saved && Object.keys(body).length === 0 && !photo) {
      leave();
      return;
    }

    setSaving(true);
    setFormError(undefined);
    try {
      await onSubmit(body, photo);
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

  async function pickPhoto() {
    // The library needs no permission prompt. The crop UI keeps the photo square.
    const result = await launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled) return;
    const picked = avatarFile(result.assets[0]);
    if ('error' in picked) {
      setPhotoError(picked.error);
      return;
    }
    setPhotoError(undefined);
    setPhoto(picked);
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
        suffix={field.key === 'dateOfBirth' && age !== undefined ? `${age} tuổi` : undefined}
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
      <PhotoPicker
        name={values.fullName}
        uri={photo?.uri ?? savedAvatarUrl}
        picked={Boolean(photo)}
        error={photoError}
        disabled={saving}
        onPick={pickPhoto}
        onDrop={() => setPhoto(undefined)}
      />
      <Progress
        filled={filledCount(values, allFields)}
        total={allFields.length}
        caption={
          saved
            ? 'Người chăm sóc đọc hồ sơ này khi cần hỗ trợ người thân.'
            : 'Chỉ cần họ và tên để lưu. Các mục khác có thể điền sau.'
        }
      />
      {sections.map((section, sectionIndex) => (
        <Section
          key={section.title}
          title={section.title}
          icon={SECTION_ICONS[sectionIndex]}
          subtitle={
            section.optional
              ? section.recommended
                ? 'Không bắt buộc • Nên điền'
                : 'Không bắt buộc'
              : undefined
          }
          filled={filledCount(values, section.fields)}
          total={section.fields.length}
          open={open[sectionIndex]}
          onToggle={() =>
            setOpen(open.map((isOpen, i) => (i === sectionIndex ? !isOpen : isOpen)))
          }>
          {rows(section.fields).map((row) =>
            row.length === 1 ? (
              renderField(row[0])
            ) : (
              <View key={row[0].key} style={styles.rowGroup}>
                <View style={styles.pair}>
                  {row.map((field) => (
                    <View key={field.key} style={styles.half}>
                      {renderField(field)}
                    </View>
                  ))}
                </View>
                {/* The only pair is height and weight, so the BMI goes under it. */}
                {row[0].key === 'heightCm' && index ? (
                  <View
                    style={[
                      styles.pill,
                      { backgroundColor: index.normal ? theme.successSoft : theme.warningSoft },
                    ]}>
                    <ThemedText
                      type="micro"
                      themeColor={index.normal ? 'onSuccessSoft' : 'onWarningSoft'}>
                      {`BMI ${decimal(index.value)} • ${index.label}`}
                    </ThemedText>
                  </View>
                ) : null}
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

type PhotoPickerProps = {
  name: string;
  uri?: string | null;
  /** A photo was picked and is not saved yet. */
  picked: boolean;
  error?: string;
  disabled: boolean;
  onPick: () => void;
  onDrop: () => void;
};

/** The photo at the top of the form. There is no way to remove a saved one yet (BE-11). */
function PhotoPicker({ name, uri, picked, error, disabled, onPick, onDrop }: PhotoPickerProps) {
  const theme = useTheme();
  const action = uri ? 'Đổi ảnh' : 'Chọn ảnh';

  return (
    <View style={styles.photo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${action} đại diện`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPick}
        style={({ pressed }) => [styles.photoButton, pressed && styles.pressed]}>
        <View>
          <Avatar name={name.trim() || '?'} size={88} uri={uri} />
          <View
            style={[
              styles.photoBadge,
              { backgroundColor: theme.primary, borderColor: theme.surface },
            ]}>
            <Icon name="photo-camera" size={16} color={theme.onPrimary} />
          </View>
        </View>
        <ThemedText type="label" themeColor="primary">
          {action}
        </ThemedText>
      </Pressable>
      {picked ? (
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={onDrop}
          style={({ pressed }) => [styles.photoDrop, pressed && styles.pressed]}>
          <ThemedText type="caption" themeColor="textSecondary">
            Bỏ ảnh vừa chọn
          </ThemedText>
        </Pressable>
      ) : null}
      {error ? (
        <ThemedText
          type="caption"
          themeColor="error"
          role="alert"
          accessibilityLiveRegion="polite"
          style={styles.centered}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** "Hồ sơ đã điền x/y mục" with a bar. Counts fields that hold something, not valid ones. */
function Progress({ filled, total, caption }: { filled: number; total: number; caption: string }) {
  const theme = useTheme();

  return (
    <ThemedView
      type="surface"
      style={[
        styles.card,
        styles.progress,
        { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) },
      ]}>
      <View style={styles.progressTitle}>
        <ThemedText type="label" style={styles.bold}>
          Hồ sơ đã điền
        </ThemedText>
        <ThemedText
          type="label"
          themeColor={filled > 0 ? 'primary' : 'textSecondary'}
          style={styles.bold}>
          {`${filled}/${total} mục`}
        </ThemedText>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`Đã điền ${filled} trên ${total} mục`}
        accessibilityValue={{ min: 0, max: total, now: filled }}
        style={[styles.track, { backgroundColor: theme.backgroundSelected }]}>
        <View
          style={[
            styles.fill,
            { width: `${(filled / total) * 100}%`, backgroundColor: theme.primary },
          ]}
        />
      </View>
      <ThemedText type="caption" themeColor="textSecondary">
        {caption}
      </ThemedText>
    </ThemedView>
  );
}

type SectionProps = {
  title: string;
  icon: IconName;
  subtitle?: string;
  filled: number;
  total: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

function Section({ title, icon, subtitle, filled, total, open, onToggle, children }: SectionProps) {
  const theme = useTheme();
  const complete = filled === total;

  return (
    <ThemedView
      type="surface"
      style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={[title, subtitle, filled > 0 && `đã điền ${filled} trên ${total}`]
          .filter(Boolean)
          .join(', ')}
        onPress={onToggle}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}>
        <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
          <Icon name={icon} size={20} color={theme.primary} />
        </View>
        <View style={styles.headerText}>
          <ThemedText type="cardTitle">{title}</ThemedText>
          {subtitle ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {subtitle}
            </ThemedText>
          ) : null}
        </View>
        {/* Nothing to count on an empty section, so no "0/6". */}
        {filled > 0 ? (
          <View
            style={[
              styles.badge,
              { backgroundColor: complete ? theme.successSoft : theme.neutralSoft },
            ]}>
            <ThemedText type="micro" themeColor={complete ? 'onSuccessSoft' : 'textSecondary'}>
              {`${filled}/${total}`}
            </ThemedText>
          </View>
        ) : null}
        <View style={open && styles.flipped}>
          <Icon name="expand-more" size={24} color={theme.textSecondary} play={open} />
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
  tile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    flexShrink: 0,
    paddingHorizontal: Spacing.two,
    paddingVertical: 1,
    borderRadius: 999,
  },
  progress: {
    padding: 20,
    gap: 10,
  },
  progressTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: Spacing.two,
  },
  bold: {
    fontFamily: Fonts.bold,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  rowGroup: {
    gap: Spacing.two,
  },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: Spacing.one,
    borderRadius: 999,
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
  photo: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  photoButton: {
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingVertical: Spacing.one,
  },
  photoBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoDrop: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
  centered: {
    textAlign: 'center',
  },
});
