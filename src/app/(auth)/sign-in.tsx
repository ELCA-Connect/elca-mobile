import { router } from 'expo-router';
import { useRef } from 'react';
import { Keyboard, Pressable, StyleSheet, type TextInput } from 'react-native';

import { AuthCharacter } from '@/components/auth-character';
import { AuthFooterLink, AuthForm } from '@/components/auth-form';
import { Button } from '@/components/button';
import { GoogleButton } from '@/components/google-button';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useAuthForm } from '@/hooks/use-auth-form';
import { useTheme } from '@/hooks/use-theme';
import * as auth from '@/services/auth';
import { validateSignIn, type SignInValues } from '@/utils/auth-validation';

export default function SignInScreen() {
  const theme = useTheme();
  const form = useAuthForm<SignInValues>(
    { identifier: '', password: '' },
    validateSignIn,
    ({ identifier, password }) => auth.signIn(identifier, password),
  );
  const identifierRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  function submit() {
    const invalid = form.submit();
    if (invalid) (invalid === 'identifier' ? identifierRef : passwordRef).current?.focus();
    else Keyboard.dismiss();
  }

  return (
    <AuthForm
      headerHeight={240}
      title="Đăng nhập"
      character={<AuthCharacter who="grandma" height={210} align="right" sink={46} />}
      error={form.formError}
      actions={
        <>
          <Button
            label={form.submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
            loading={form.submitting}
            onPress={submit}
          />
          <GoogleButton
            disabled={form.submitting}
            onPress={() => form.send(auth.signInWithGoogle)}
          />
          <AuthFooterLink
            prompt="Chưa có tài khoản?"
            label="Đăng ký"
            disabled={form.submitting}
            onPress={() => router.replace('/sign-up')}
          />
        </>
      }>
      <TextField
        ref={identifierRef}
        label="Email hoặc số điện thoại"
        icon="person"
        placeholder="0901 234 567"
        value={form.values.identifier}
        error={form.errors.identifier}
        editable={!form.submitting}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={(text) => form.change('identifier', text)}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Mật khẩu"
        icon="lock"
        secure
        value={form.values.password}
        error={form.errors.password}
        editable={!form.submitting}
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="done"
        submitBehavior="submit"
        // react-native-web 0.21 only reads the deprecated `blurOnSubmit`, so Enter would still
        // blur this field on web. Native ignores it because `submitBehavior` wins.
        blurOnSubmit={false}
        onChangeText={(text) => form.change('password', text)}
        onSubmitEditing={submit}
      />
      {/* No reset-password screen yet (out of scope in the spec), so this link has no action. */}
      <Pressable
        accessibilityRole="link"
        accessibilityState={{ disabled: true }}
        disabled
        style={styles.forgot}>
        <ThemedText style={[styles.forgotText, { color: theme.primary }]}>Quên mật khẩu?</ThemedText>
      </Pressable>
    </AuthForm>
  );
}

const styles = StyleSheet.create({
  forgot: {
    alignSelf: 'flex-end',
    minHeight: 44,
    justifyContent: 'center',
    // Tightens the 16 field gap above the link.
    marginTop: -8,
  },
  forgotText: {
    fontFamily: Fonts.medium,
    fontSize: 15,
    lineHeight: 22,
  },
});
