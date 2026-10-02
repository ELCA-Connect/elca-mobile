import assert from 'node:assert/strict';

import { matchAccount, registerAccount, signIn, signInWithGoogle } from '../src/services/auth.ts';

const wrong = { ok: false, message: 'Email, số điện thoại hoặc mật khẩu chưa đúng' };
const list = () => [
  { name: 'Nguyễn Văn A', email: 'demo@elca.vn', phone: '0901234567', password: 'elca1234' },
];

// Sign in: by email (any case, surrounding spaces) or by phone (with or without spaces).
assert.deepEqual(matchAccount(list(), 'demo@elca.vn', 'elca1234'), { ok: true });
assert.deepEqual(matchAccount(list(), ' Demo@ELCA.vn ', 'elca1234'), { ok: true });
assert.deepEqual(matchAccount(list(), '0901234567', 'elca1234'), { ok: true });
assert.deepEqual(matchAccount(list(), '0901 234 567', 'elca1234'), { ok: true });

// Wrong password and unknown account give the same message.
assert.deepEqual(matchAccount(list(), 'demo@elca.vn', 'sai-mat-khau'), wrong);
assert.deepEqual(matchAccount(list(), 'khac@elca.vn', 'elca1234'), wrong);

// Sign up: duplicates are rejected on the matching field and nothing is added.
const accounts = list();
assert.deepEqual(
  registerAccount(accounts, {
    name: 'B',
    email: 'DEMO@elca.vn',
    phone: '0912345678',
    password: '12345678',
  }),
  { ok: false, field: 'email', message: 'Email này đã có tài khoản' },
);
assert.deepEqual(
  registerAccount(accounts, {
    name: 'B',
    email: 'b@elca.vn',
    phone: '0901 234 567',
    password: '12345678',
  }),
  { ok: false, field: 'phone', message: 'Số điện thoại này đã có tài khoản' },
);
assert.equal(accounts.length, 1);

// A new account is stored normalised and can sign in afterwards.
assert.deepEqual(
  registerAccount(accounts, {
    name: ' Trần Thị B ',
    email: ' B@elca.vn ',
    phone: '0912 345 678',
    password: '12345678',
  }),
  { ok: true },
);
assert.deepEqual(accounts[1], {
  name: 'Trần Thị B',
  email: 'b@elca.vn',
  phone: '0912345678',
  password: '12345678',
});
assert.deepEqual(matchAccount(accounts, '0912345678', '12345678'), { ok: true });

// The public async wrappers, against the real seeded demo account.
assert.deepEqual(await signIn('demo@elca.vn', 'elca1234'), { ok: true });
assert.deepEqual(await signIn('demo@elca.vn', 'sai-mat-khau'), wrong);
assert.deepEqual(await signInWithGoogle(), { ok: true });

console.log('auth-mock: ok');
