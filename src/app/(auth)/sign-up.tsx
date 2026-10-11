import { router } from 'expo-router';
import { useRef } from 'react';
import { Keyboard, type TextInput } from 'react-native';

import { AuthCharacter } from '@/components/auth-character';
import { AuthFooterLink, AuthForm } from '@/components/auth-form';
import { Button } from '@/components/button';
import { TextField } from '@/components/text-field';
import { useAuthForm } from '@/hooks/use-auth-form';
import * as auth from '@/services/auth';
import { validateSignUp, type SignUpValues } from '@/utils/auth-validation';

export default function SignUpScreen() {
  const form = useAuthForm<SignUpValues>(
    { name: '', email: '', phone: '', password: '' },
    validateSignUp,
    auth.signUp,
  );
  const nameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  function submit() {
    const invalid = form.submit();
    if (!invalid) return Keyboard.dismiss();
    if (invalid === 'name') nameRef.current?.focus();
    else if (invalid === 'email') emailRef.current?.focus();
    else if (invalid === 'phone') phoneRef.current?.focus();
    else passwordRef.current?.focus();
  }

  return (
    <AuthForm
      headerHeight={160}
      title="Đăng ký"
      character={<AuthCharacter who="grandpa" height={150} align="right" sink={30} />}
      error={form.formError}
      actions={
        <>
          <Button
            label={form.submitting ? 'Đang tạo tài khoản…' : 'Tạo tài khoản'}
            loading={form.submitting}
            onPress={submit}
          />
          <AuthFooterLink
            prompt="Đã có tài khoản?"
            label="Đăng nhập"
            disabled={form.submitting}
            onPress={() => router.replace('/sign-in')}
          />
        </>
      }>
      <TextField
        ref={nameRef}
        label="Họ và tên"
        icon="person"
        placeholder="Nguyễn Văn A"
        value={form.values.name}
        error={form.errors.name}
        editable={!form.submitting}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={(text) => form.change('name', text)}
        onSubmitEditing={() => emailRef.current?.focus()}
      />
      <TextField
        ref={emailRef}
        label="Email"
        icon="mail"
        placeholder="ten@email.com"
        value={form.values.email}
        error={form.errors.email}
        editable={!form.submitting}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={(text) => form.change('email', text)}
        onSubmitEditing={() => phoneRef.current?.focus()}
      />
      <TextField
        ref={phoneRef}
        label="Số điện thoại"
        icon="call"
        placeholder="0901 234 567"
        value={form.values.phone}
        error={form.errors.phone}
        editable={!form.submitting}
        keyboardType="phone-pad"
        autoComplete="tel"
        returnKeyType="next"
        submitBehavior="submit"
        onChangeText={(text) => form.change('phone', text)}
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Mật khẩu"
        icon="lock"
        secure
        helper="Ít nhất 8 ký tự"
        value={form.values.password}
        error={form.errors.password}
        editable={!form.submitting}
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="done"
        submitBehavior="submit"
        // react-native-web 0.21 only reads the deprecated `blurOnSubmit`, so Enter would still
        // blur this field on web. Native ignores it because `submitBehavior` wins.
        blurOnSubmit={false}
        onChangeText={(text) => form.change('password', text)}
        onSubmitEditing={submit}
      />
    </AuthForm>
  );
}
