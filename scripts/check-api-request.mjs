import assert from 'node:assert/strict';

import { ApiError, authorizedFetch, multipartForm, query, unwrap } from '../src/utils/api-request.ts';

// SDK58 fetch rejects React Native URI dictionaries: multipart parts must be Blob/File.
const upload = multipartForm({ fullName: 'Kiểm thử multipart' }, [{ field: 'avatar', blob: new Blob(['image bytes'], { type: 'image/png' }), name: 'probe.png' }]);
assert.equal(upload.get('data').type, 'application/json');
assert.deepEqual(JSON.parse(await upload.get('data').text()), { fullName: 'Kiểm thử multipart' });
assert.equal(upload.get('avatar').type, 'image/png');
assert.equal(upload.get('avatar').name, 'probe.png');
assert.equal(await upload.get('avatar').text(), 'image bytes');
assert.equal(multipartForm(undefined, []).has('data'), false);

const url = 'https://api.test/api/v1/users/me';

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** A fetch that replays `responses` in order and records the headers of each call. */
function fakeFetch(...responses) {
  const seen = [];
  const fetcher = async (_url, init) => {
    seen.push(init.headers);
    return responses.shift();
  };
  return { fetcher, seen };
}

function fakeSession() {
  const calls = { refresh: 0, signOut: 0 };
  const deps = {
    getAccessToken: async () => 'old',
    refresh: async () => {
      calls.refresh += 1;
      return 'new';
    },
    signOut: async () => {
      calls.signOut += 1;
    },
  };
  return { deps, calls };
}

// 200: one request with the current token, no refresh, and the envelope's data comes back.
{
  const { fetcher, seen } = fakeFetch(json(200, { success: true, data: { id: '1' } }));
  const { deps, calls } = fakeSession();
  assert.deepEqual(await unwrap(await authorizedFetch(deps, fetcher, url)), { id: '1' });
  assert.deepEqual(seen, [{ Authorization: 'Bearer old' }]);
  assert.deepEqual(calls, { refresh: 0, signOut: 0 });
}

// 401 then 200: exactly one refresh, and the retry carries the new token.
{
  const { fetcher, seen } = fakeFetch(json(401, {}), json(200, { success: true, data: 'ok' }));
  const { deps, calls } = fakeSession();
  assert.equal(await unwrap(await authorizedFetch(deps, fetcher, url)), 'ok');
  assert.deepEqual(seen, [{ Authorization: 'Bearer old' }, { Authorization: 'Bearer new' }]);
  assert.deepEqual(calls, { refresh: 1, signOut: 0 });
}

// 401 twice: still one refresh, no third request, and the session is cleared.
{
  const { fetcher, seen } = fakeFetch(json(401, {}), json(401, {}));
  const { deps, calls } = fakeSession();
  await assert.rejects(
    async () => unwrap(await authorizedFetch(deps, fetcher, url)),
    (error) => error instanceof ApiError && error.status === 401,
  );
  assert.equal(seen.length, 2);
  assert.deepEqual(calls, { refresh: 1, signOut: 1 });
}

// Refresh fails: its error reaches the caller and nothing is retried.
{
  const { fetcher, seen } = fakeFetch(json(401, {}));
  const { deps } = fakeSession();
  deps.refresh = async () => {
    throw new Error('invalid_grant');
  };
  await assert.rejects(authorizedFetch(deps, fetcher, url), /invalid_grant/);
  assert.equal(seen.length, 1);
}

// 403 is a missing permission, not an expired token: never refreshed.
{
  const { fetcher, seen } = fakeFetch(json(403, { success: false, code: 'FORBIDDEN' }));
  const { deps, calls } = fakeSession();
  await assert.rejects(
    async () => unwrap(await authorizedFetch(deps, fetcher, url)),
    (error) =>
      error.status === 403 &&
      error.code === 'FORBIDDEN' &&
      error.message === 'Bạn không có quyền truy cập.',
  );
  assert.equal(seen.length, 1);
  assert.deepEqual(calls, { refresh: 0, signOut: 0 });
}

// 400 keeps the per-field errors for the form to show.
{
  const errors = [{ field: 'phoneNumber', code: 'Pattern', message: 'Số điện thoại không hợp lệ' }];
  await assert.rejects(unwrap(json(400, { success: false, errors })), (error) => {
    assert.deepEqual(error.errors, errors);
    return error.status === 400;
  });
}

// 500 shows a general message that carries the trace id.
await assert.rejects(
  unwrap(json(500, { success: false, traceId: 'abc123' })),
  (error) =>
    error.traceId === 'abc123' &&
    error.message === 'Có lỗi xảy ra. Vui lòng thử lại. (mã lỗi: abc123)',
);

// An error page that is not JSON (a proxy's 502) still becomes an ApiError.
await assert.rejects(
  unwrap(new Response('<html>Bad gateway</html>', { status: 502 })),
  (error) => error instanceof ApiError && error.status === 502 && error.errors.length === 0,
);

// The caller's method and headers survive next to Authorization.
{
  const { fetcher, seen } = fakeFetch(json(200, { success: true }));
  const { deps } = fakeSession();
  await authorizedFetch(deps, fetcher, url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
  });
  assert.deepEqual(seen, [{ 'Content-Type': 'application/json', Authorization: 'Bearer old' }]);
}

// Query strings: undefined is left out, arrays repeat the key, values are encoded.
assert.equal(query({}), '');
assert.equal(query({ status: undefined }), '');
assert.equal(
  query({ elderProfileId: 'a1', page: 0, read: false, sort: ['scheduledAt,desc', 'name'] }),
  '?elderProfileId=a1&page=0&read=false&sort=scheduledAt%2Cdesc&sort=name',
);
assert.equal(query({ from: '2026-10-24T00:00:00+07:00' }), '?from=2026-10-24T00%3A00%3A00%2B07%3A00');

console.log('api-request: ok');
