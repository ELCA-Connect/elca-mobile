import assert from 'node:assert/strict';

import { validateSignIn, validateSignUp } from '../src/utils/auth-validation.ts';

// Sign in
assert.deepEqual(validateSignIn({ identifier: '', password: '' }), {
  identifier: 'Nhập email hoặc số điện thoại',
  password: 'Nhập mật khẩu',
});
assert.deepEqual(validateSignIn({ identifier: '   ', password: 'x' }), {
  identifier: 'Nhập email hoặc số điện thoại',
});
assert.deepEqual(validateSignIn({ identifier: 'abc', password: 'x' }), {
  identifier: 'Email hoặc số điện thoại chưa đúng',
});
assert.deepEqual(validateSignIn({ identifier: '090123456', password: 'x' }), {
  identifier: 'Email hoặc số điện thoại chưa đúng',
});
assert.deepEqual(validateSignIn({ identifier: 'ten@email.com', password: 'x' }), {});
assert.deepEqual(validateSignIn({ identifier: ' ten@email.com ', password: 'x' }), {});
assert.deepEqual(validateSignIn({ identifier: '0901 234 567', password: 'x' }), {});
assert.deepEqual(validateSignIn({ identifier: '0901234567', password: 'x' }), {});

// Sign up
assert.deepEqual(validateSignUp({ name: '', email: '', phone: '', password: '' }), {
  name: 'Nhập họ và tên',
  email: 'Email chưa đúng định dạng',
  phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0',
  password: 'Mật khẩu cần ít nhất 8 ký tự',
});
assert.deepEqual(
  validateSignUp({ name: ' A ', email: 'a@b', phone: '1901234567', password: '1234567' }),
  {
    name: 'Nhập họ và tên',
    email: 'Email chưa đúng định dạng',
    phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0',
    password: 'Mật khẩu cần ít nhất 8 ký tự',
  },
);
assert.deepEqual(
  validateSignUp({ name: 'An', email: 'a@b.c', phone: '09012345678', password: '12345678' }),
  { phone: 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0' },
);
assert.deepEqual(
  validateSignUp({
    name: 'Nguyễn Văn A',
    email: 'ten@email.com',
    phone: '0901 234 567',
    password: '12345678',
  }),
  {},
);

console.log('auth-validation: ok');
