import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getMe, updateMe, type AppUser } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { displayName } from '@/utils/format';
import { leave } from '@/utils/navigation';
import {
  PROFILE_FIELDS,
  profileChanges,
  serverErrors,
  validateProfile,
  type ProfileErrors,
  type ProfileField,
  type ProfileValues,
} from '@/utils/profile-form';

// Built from the Stitch screen "Thông tin cá nhân - ELCA Connect (Family)". The title and the
// back button come from the stack header (see src/app/_layout.tsx).
export default function EditProfileScreen() {
  const [user, setUser] = useState<AppUser>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  // Read again here instead of being passed in, so the form never starts from stale values.
  useEffect(() => {
    getMe().then(setUser, (caught: unknown) => setError(errorMessage(caught)));
  }, [attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  return (
    <ThemedView style={styles.screen}>
      {user ? (
        <Form user={user} />
      ) : (
        <View style={styles.content}>
          {error ? <ErrorNotice message={error} onRetry={retry} /> : <Loading />}
        </View>
      )}
    </ThemedView>
  );
}

function Form({ user }: { user: AppUser }) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  // The saved name, not the one being typed: the card shows who the account is now.
  const name = displayName(user);
  const [values, setValues] = useState<ProfileValues>({
    lastName: user.lastName ?? '',
    firstName: user.firstName ?? '',
    phoneNumber: user.phoneNumber ?? '',
  });
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const lastName = useRef<TextInputInstance>(null);
  const firstName = useRef<TextInputInstance>(null);
  const phoneNumber = useRef<TextInputInstance>(null);
  const inputs = { lastName, firstName, phoneNumber };

  function change(field: ProfileField, text: string) {
    setValues({ ...values, [field]: text });
    // The message goes away as soon as the user starts fixing the field.
    if (errors[field]) setErrors({ ...errors, [field]: undefined });
  }

  /** Checks one field when the user leaves it, so they are not corrected while typing. */
  function check(field: ProfileField) {
    setErrors({ ...errors, [field]: validateProfile(values, user)[field] });
  }

  async function save() {
    const found = validateProfile(values, user);
    setErrors(found);
    const firstInvalid = PROFILE_FIELDS.find((field) => found[field]);
    if (firstInvalid) {
      inputs[firstInvalid].current?.focus();
      return;
    }

    const changes = profileChanges(values, user);
    if (Object.keys(changes).length === 0) {
      leave();
      return;
    }

    setSaving(true);
    setFormError(undefined);
    try {
      await updateMe(changes);
      // The profile tab reads the user again when it regains focus.
      leave();
    } catch (caught) {
      const rejected = caught instanceof ApiError ? serverErrors(caught.errors) : {};
      setErrors(rejected);
      // Without a field to point at, the message goes above the button.
      if (Object.keys(rejected).length === 0) setFormError(errorMessage(caught));
      setSaving(false);
    }
  }

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
      <ThemedView
        type="surface"
        style={[
          styles.card,
          styles.identity,
          { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) },
        ]}>
        <Avatar name={name} size={64} />
        <View style={styles.identityText}>
          <ThemedText type="subheading">{name}</ThemedText>
          {/* Without a name the email is already the heading. */}
          {name === user.email ? null : (
            <ThemedText type="caption" themeColor="textSecondary">
              {user.email}
            </ThemedText>
          )}
        </View>
      </ThemedView>

      <ThemedView
        type="surface"
        style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
        <View style={styles.header}>
          <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
            <Icon name="person" size={20} color={theme.primary} />
          </View>
          <ThemedText type="cardTitle" accessibilityRole="header">
            Thông tin cơ bản
          </ThemedText>
        </View>
        <View style={[styles.body, { borderTopColor: theme.border }]}>
          <View style={styles.pair}>
            <View style={styles.half}>
              <TextField
                ref={lastName}
                label="Họ"
                value={values.lastName}
                error={errors.lastName}
                editable={!saving}
                autoCapitalize="words"
                autoComplete="family-name"
                textContentType="familyName"
                returnKeyType="next"
                submitBehavior="submit"
                onChangeText={(text) => change('lastName', text)}
                onBlur={() => check('lastName')}
                onSubmitEditing={() => firstName.current?.focus()}
              />
            </View>
            <View style={styles.half}>
              <TextField
                ref={firstName}
                label="Tên"
                value={values.firstName}
                error={errors.firstName}
                editable={!saving}
                autoCapitalize="words"
                autoComplete="given-name"
                textContentType="givenName"
                returnKeyType="next"
                submitBehavior="submit"
                onChangeText={(text) => change('firstName', text)}
                onBlur={() => check('firstName')}
                onSubmitEditing={() => phoneNumber.current?.focus()}
              />
            </View>
          </View>
          <TextField
            ref={phoneNumber}
            label="Số điện thoại"
            icon="call"
            value={values.phoneNumber}
            error={errors.phoneNumber}
            helper="Số di động Việt Nam, ví dụ 0901234567."
            editable={!saving}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            onChangeText={(text) => change('phoneNumber', text)}
            onBlur={() => check('phoneNumber')}
          />
          <TextField
            label="Email"
            value={user.email}
            readOnly
            helper="Email dùng để đăng nhập nên không sửa được ở đây."
          />
        </View>
      </ThemedView>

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
      <Button label={saving ? 'Đang lưu…' : 'Lưu thay đổi'} loading={saving} onPress={save} />
    </ScrollView>
  );
}

function Loading() {
  return (
    <View accessible accessibilityLabel="Đang tải thông tin cá nhân" style={styles.loading}>
      {PROFILE_FIELDS.map((field) => (
        <View key={field} style={styles.loadingField}>
          <Skeleton width={96} height={18} />
          <Skeleton width="100%" height={52} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  identityText: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
    minHeight: 64,
  },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: Spacing.four,
    padding: Spacing.three,
    borderTopWidth: 1,
  },
  pair: {
    flexDirection: 'row',
    gap: Spacing.twoHalf,
  },
  half: {
    flex: 1,
    minWidth: 0,
  },
  spacer: {
    flexGrow: 1,
  },
  centered: {
    textAlign: 'center',
  },
  loading: {
    gap: Spacing.four,
  },
  loadingField: {
    gap: Spacing.two,
  },
});
