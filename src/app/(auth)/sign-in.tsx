import { useState } from 'react';

import { AuthCharacter } from '@/components/auth-character';
import { AuthFooterLink, AuthForm } from '@/components/auth-form';
import { Button } from '@/components/button';
import { GoogleButton } from '@/components/google-button';
import { ThemedText } from '@/components/themed-text';
import { signIn, type SignInMode } from '@/services/session';
import { ApiError } from '@/utils/api-request';

// No fields here on purpose: passwords are typed on Keycloak's page in the system browser,
// never in the app (docs/ELCA_Connect_Frontend_API_Integration_Guide.docx, section 2.1).
export default function SignInScreen() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function start(mode: SignInMode) {
    setPending(true);
    setError(undefined);
    try {
      const result = await signIn(mode);
      // The gate unmounts this screen on success, so there is no state left to reset.
      if (result.ok) return;
      setError(result.message);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Không kết nối được. Vui lòng thử lại.',
      );
    }
    setPending(false);
  }

  return (
    <AuthForm
      headerHeight={240}
      title="Đăng nhập"
      character={<AuthCharacter who="grandma" height={210} align="right" sink={46} />}
      error={error}
      actions={
        <>
          <Button
            label={pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
            loading={pending}
            onPress={() => start('login')}
          />
          <GoogleButton disabled={pending} onPress={() => start('google')} />
          <AuthFooterLink
            prompt="Chưa có tài khoản?"
            label="Đăng ký"
            disabled={pending}
            onPress={() => start('register')}
          />
        </>
      }>
      <ThemedText type="body" themeColor="textSecondary">
        Bạn sẽ đăng nhập trên trang bảo mật của ELCA. Ứng dụng không lưu mật khẩu của bạn.
      </ThemedText>
    </AuthForm>
  );
}
