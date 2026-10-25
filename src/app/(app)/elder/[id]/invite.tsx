import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { addElderMember, getElderProfile, type ElderRole } from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import {
  INVITE_ROLES,
  inviteBody,
  validateInvite,
  type InviteErrors,
  type InviteValues,
} from '@/utils/elder-form';
import { leave } from '@/utils/navigation';

// Built from the Stitch screen "Mời người cùng theo dõi". The title and the back button come
// from the stack header (see src/app/_layout.tsx).
export default function InviteMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  // "Chỉ xem" first: the narrower permission is the safer default.
  const [values, setValues] = useState<InviteValues>({
    email: '',
    memberRole: 'VIEWER',
    relationshipType: '',
  });
  const [errors, setErrors] = useState<InviteErrors>({});
  const [formError, setFormError] = useState<string>();
  const [sending, setSending] = useState(false);
  const email = useRef<TextInputInstance>(null);
  const relationship = useRef<TextInputInstance>(null);
  const [role, setRole] = useState<ElderRole>();

  // Only the owner invites (BR-17). The form shows meanwhile: the card only links here for owners.
  useEffect(() => {
    getElderProfile(id).then((elder) => setRole(elder.currentUserRole), () => {});
  }, [id]);

  function change(field: 'email' | 'relationshipType', text: string) {
    setValues({ ...values, [field]: text });
    if (errors[field]) setErrors({ ...errors, [field]: undefined });
  }

  async function send() {
    const found = validateInvite(values);
    setErrors(found);
    if (found.email) {
      email.current?.focus();
      return;
    }
    if (found.relationshipType) {
      relationship.current?.focus();
      return;
    }

    setSending(true);
    setFormError(undefined);
    try {
      await addElderMember(id, inviteBody(values));
      // The care group is read again when the profile tab regains focus.
      leave();
    } catch (caught) {
      const status = caught instanceof ApiError ? caught.status : undefined;
      const rejected = caught instanceof ApiError ? caught.errors : [];
      const emailError = rejected.find((item) => item.field === 'email')?.message;

      // ponytail: the Swagger does not list this endpoint's error statuses. 404 and 409 are read
      // here as "no such account" and "already in the group"; adjust once the backend confirms.
      if (emailError) setErrors({ email: emailError });
      else if (status === 404) {
        setErrors({ email: 'Chưa có tài khoản ELCA Connect nào dùng email này.' });
      } else if (status === 409) setErrors({ email: 'Người này đã ở trong nhóm chăm sóc.' });
      else setFormError(errorMessage(caught));

      if (emailError || status === 404 || status === 409) email.current?.focus();
      setSending(false);
    }
  }

  if (role && role !== 'OWNER') {
    return <Redirect href={{ pathname: '/elder/[id]', params: { id } }} />;
  }

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        <ThemedText type="body" themeColor="textSecondary">
          Người được mời sẽ thấy hồ sơ này trong ứng dụng của họ.
        </ThemedText>

        <TextField
          ref={email}
          label="Email người được mời"
          icon="mail"
          value={values.email}
          error={errors.email}
          helper="Người này cần đã có tài khoản ELCA Connect."
          editable={!sending}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          textContentType="emailAddress"
          onChangeText={(text) => change('email', text)}
          onBlur={() => setErrors({ ...errors, email: validateInvite(values).email })}
        />
        <ChoiceChips
          label="Quyền"
          options={INVITE_ROLES}
          value={values.memberRole}
          disabled={sending}
          onChange={(value) => setValues({ ...values, memberRole: value as InviteValues['memberRole'] })}
        />
        <TextField
          ref={relationship}
          label="Quan hệ với người thân (không bắt buộc)"
          value={values.relationshipType}
          error={errors.relationshipType}
          placeholder="Ví dụ: Chị gái"
          editable={!sending}
          onChangeText={(text) => change('relationshipType', text)}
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
        <Button label={sending ? 'Đang gửi…' : 'Gửi lời mời'} loading={sending} onPress={send} />
      </ScrollView>
    </ThemedView>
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
    gap: Spacing.four,
  },
  spacer: {
    flexGrow: 1,
  },
  centered: {
    textAlign: 'center',
  },
});
