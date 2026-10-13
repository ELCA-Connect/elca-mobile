import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ErrorNotice } from '@/components/error-notice';
import { Skeleton } from '@/components/skeleton';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { getMe, updateMe, type AppUser } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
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

function leave() {
  // On web the screen can be opened directly, with nothing to go back to.
  if (router.canGoBack()) router.back();
  else router.replace('/profile');
}

function Form({ user }: { user: AppUser }) {
  const { bottom } = useSafeAreaInsets();
  const [values, setValues] = useState<ProfileValues>({
    lastName: user.lastName ?? '',
    firstName: user.firstName ?? '',
    phoneNumber: user.phoneNumber ?? '',
  });
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const lastName = useRef<TextInput>(null);
  const firstName = useRef<TextInput>(null);
  const phoneNumber = useRef<TextInput>(null);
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
    paddingTop: Spacing.four,
    // The Stitch form puts 20 between fields; the scale's nearest step is used instead.
    gap: Spacing.four,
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
