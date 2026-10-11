# Đăng nhập Keycloak cho ELCA Connect: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay lớp auth mock bằng đăng nhập Keycloak thật (Authorization Code + PKCE S256 qua trình duyệt hệ thống), lưu refresh token trong secure storage, và có API client gọi Spring Boot đúng quy tắc 401/403 của tài liệu.

**Architecture:** `src/services/session.ts` giữ toàn bộ phiên Keycloak (mở trình duyệt, đổi code lấy token, refresh, đăng xuất) và là một external store; `useSignedIn()` đọc store đó bằng `useSyncExternalStore` để mở/đóng hai nhóm `Stack.Protected`. Chỉ refresh token được ghi xuống máy (`expo-secure-store`); access token nằm trong bộ nhớ và được cấp lại từ refresh token sau khi mở lại app. Quy tắc gọi API (gắn Bearer, 401 thì refresh đúng một lần, bóc envelope, map lỗi) là hàm thuần trong `src/utils/api-request.ts`, có script `assert` chạy bằng Node.

**Tech Stack:** Expo SDK 57, Expo Router, `expo-auth-session` + `expo-crypto`, `expo-web-browser` (đã cài), `expo-linking` (đã cài), `expo-secure-store`, Keycloak realm `elca`.

**Spec:** `docs/ELCA_Connect_Frontend_API_Integration_Guide.docx` (mục 1, 2.1, 5, 6, 7, 8). Mục 2.2 (Next.js Admin), 3 (Postman) và 4 (Swagger) là việc của repo khác hoặc thao tác tay, không có task ở đây.

> **Ghi đè skill:** `CLAUDE.md` cấm tự `git commit`. Bước cuối mỗi task **không commit**; nó để nguyên thay đổi và đưa message đề xuất cho người dùng tự commit.

## Quyết định cần người dùng xác nhận trước khi chạy

1. **Bỏ form mật khẩu trong app.** Tài liệu mục 2.1 ghi "không tự tạo form nhận password trong app". Plan này xoá màn Đăng ký, bỏ hai ô nhập ở màn Đăng nhập, và để Keycloak lo nhập liệu (đăng nhập, đăng ký, Google đều mở trang Keycloak). Thiết kế Stitch của hai màn này cần cập nhật theo.
2. **Android package id.** `app.json` chưa có `android.package`, nên `npx expo run:android` sẽ hỏi. Task 6 dùng `com.elca.connect`. Id này khó đổi sau khi lên store, hãy chốt trước.
3. **Chỉ có môi trường production.** Tài liệu chỉ cho URL production. Kiểm thử ở Task 6 sẽ tạo user thật trong Keycloak và backend production.

## Global Constraints

- `BACKEND_BASE_URL` = `https://elca-backend-production.up.railway.app`
- `KEYCLOAK_BASE_URL` = `https://elca-keycloak-production.up.railway.app`, realm `elca`, client id `elca-mobile` (public client, không có client secret).
- Redirect URI đúng từng ký tự: `elca://auth/callback`. `scheme` trong `app.json` phải là `elca`.
- Scope: `openid profile email`. Flow: Authorization Code với PKCE `S256`.
- Mở Keycloak bằng trình duyệt hệ thống. Không có ô nhập mật khẩu nào trong app. Không dùng Direct Access Grants.
- Refresh token chỉ nằm trong `expo-secure-store` (Keychain / Android Keystore). Không AsyncStorage, không localStorage.
- Access token chỉ đi trong header `Authorization: Bearer <access_token>`. Không đưa token vào URL, không `console.log` token, không gửi refresh token tới Spring Boot.
- 401: refresh đúng một lần rồi gọi lại; vẫn thất bại thì xoá phiên. 403: không refresh.
- Refresh thành công thì thay access token, và thay cả refresh token nếu Keycloak trả cái mới.
- `POST /api/v1/users/me/bootstrap` chạy ngay sau khi đăng nhập, trước khi mở cổng vào app.
- Package manager là **npm**. Cài thư viện bằng `npx expo install <package>`.
- Chỉ thêm 3 thư viện: `expo-auth-session`, `expo-crypto`, `expo-secure-store`.
- React Compiler đang bật: không viết `useMemo` / `useCallback`.
- Chữ trên màn là tiếng Việt. Màu đọc qua `useTheme()` / `themeColor`, không hard-code.
- Không sửa tay `ios/` hoặc `android/`.
- Trước khi báo xong một task: `npx tsc --noEmit` và `npx expo lint` phải sạch.

## Đã kiểm chứng ngày 2026-10-11

Những điều dưới đây đã được kiểm tra trực tiếp, người thực hiện không cần đoán lại:

- Discovery `…/realms/elca/.well-known/openid-configuration`: endpoint `auth`, `token`, `logout` đúng như đường dẫn trong Task 1; `code_challenge_methods_supported` có `S256`; `prompt_values_supported` có `create`.
- Trang đăng nhập Keycloak mở được với `client_id=elca-mobile` và `redirect_uri=elca://auth/callback` (HTTP 200, không báo sai redirect). Trang có link đăng ký và nút Google với alias `google` (`broker/google/login`).
- Swagger: `POST /api/v1/users/me/bootstrap` không có body, trả `ApiResponseAppUserResponse`. `GET /api/v1/users/me` trả cùng schema. `AppUserResponse` gồm `id`, `email`, `firstName`, `lastName`, `phoneNumber`, `status` (`ACTIVE` | `INACTIVE` | `BLOCKED`), `createdAt`, `updatedAt`. `ApiError` gồm `field`, `code`, `message`.
- `expo-router` 57.0.24 (`node_modules/expo-router/build/types.d.ts`): `redirectSystemPath` trả `null` thì router đứng yên.
- Docs Expo SDK 57: `expo-auth-session` mặc định `usePKCE: true` và `CodeChallengeMethod.S256`; `expo-secure-store` không chạy trên web; Expo Go không dùng được cho OAuth vì không đổi được scheme, phải dùng development build.

## Ghi chú chung cho người thực hiện

- **Cây làm việc đang có thay đổi chưa commit** ở các màn auth (`welcome.tsx`, `auth-form.tsx`, `auth-header.tsx`, `auth-character.tsx`, `enter.tsx`, …). Task 4 xoá `sign-up.tsx` và viết lại `sign-in.tsx`, nên người dùng cần commit phần việc đó trước Task 4.
- **Node script đọc thẳng file `.ts`** (Node 22.18+, repo dùng 24). Node chỉ bóc kiểu, nên file được script import không dùng `enum`, không dùng parameter property (`constructor(public x)`), và không import qua alias `@/`.
- **Web:** bản web không đăng nhập được sau plan này (Keycloak chỉ đăng ký redirect `elca://auth/callback`, và web không có secure storage). Playwright vẫn kiểm tra được các màn chưa đăng nhập. Xem mục "Ngoài phạm vi".
- **Typed routes:** sau khi xoá hoặc thêm file route, chạy `npm run web` một lần để sinh lại `.expo/types/` rồi mới chạy `npx tsc --noEmit`.

## Cấu trúc file

| File | Việc | Trách nhiệm |
| --- | --- | --- |
| `src/constants/api.ts` | Tạo | `backendUrl`. |
| `src/constants/keycloak.ts` | Sửa | `clientId`, `scopes`, `discovery`, `redirectUri`. |
| `src/utils/api-request.ts` | Tạo | Hàm thuần: `ApiError`, `unwrap`, `authorizedFetch`. |
| `scripts/check-api-request.mjs` | Tạo | Kiểm tra `api-request.ts` bằng `assert`. |
| `src/services/token-store.ts` | Tạo | Đọc, ghi, xoá refresh token trong SecureStore. |
| `src/services/token-store.web.ts` | Tạo | Bản web: giữ trong bộ nhớ. |
| `src/services/session.ts` | Tạo | Phiên Keycloak: `signIn`, `refresh`, `getAccessToken`, `signOut`, `restore`, store. |
| `src/hooks/use-session.ts` | Tạo (thay `use-session.tsx`) | `useSignedIn()`. |
| `src/app/+native-intent.tsx` | Tạo | Chặn router điều hướng tới `elca://auth/callback`. |
| `src/app/_layout.tsx` | Sửa | Gọi `restore()`, giữ splash tới khi đọc xong phiên, bỏ `SessionProvider`. |
| `src/app/(auth)/sign-in.tsx` | Viết lại | Ba lối vào Keycloak, không có ô nhập. |
| `src/services/api.ts` | Tạo | `api()` nối `authorizedFetch` với phiên; `getMe()`. |
| `src/app/(app)/index.tsx` | Sửa | Dòng tài khoản tạm thời + nút Đăng xuất. |
| `app.json`, `package.json`, `CLAUDE.md` | Sửa | Plugin, script `check:api`, mô tả kiến trúc. |

Xoá: `src/services/auth.ts`, `src/hooks/use-session.tsx`, `src/hooks/use-auth-form.ts`, `src/utils/auth-validation.ts`, `src/app/(auth)/sign-up.tsx`, `scripts/check-auth-mock.mjs`, `scripts/check-auth-validation.mjs`.

Giữ lại dù tạm chưa ai dùng: `src/components/text-field.tsx` (form hồ sơ ở bước sau sẽ dùng).

---

### Task 1: Thư viện và hằng số môi trường

**Files:**
- Modify: `package.json`, `app.json` (qua `npx expo install`)
- Create: `src/constants/api.ts`
- Modify: `src/constants/keycloak.ts`

**Interfaces:**
- Consumes: không có.
- Produces:
  - `@/constants/api`: `backendUrl: string`
  - `@/constants/keycloak`: `clientId: string`, `scopes: string[]`, `discovery: { authorizationEndpoint: string; tokenEndpoint: string; endSessionEndpoint: string }`, `redirectUri: string`

- [ ] **Step 1: Cài thư viện**

```bash
npx expo install expo-auth-session expo-crypto expo-secure-store
```

Expected: `package.json` có thêm ba gói với phiên bản `~57.x`. Mở `app.json`: nếu mảng `plugins` chưa có `"expo-secure-store"` thì thêm nó ngay sau `"expo-router"`.

- [ ] **Step 2: Xác nhận `scheme`**

Mở `app.json`, dòng `scheme` phải là:

```json
"scheme": "elca",
```

- [ ] **Step 3: Tạo `src/constants/api.ts`**

```ts
// Source: docs/ELCA_Connect_Frontend_API_Integration_Guide.docx, section 1.
// ponytail: one hard-coded environment. Read it from EXPO_PUBLIC_* when a second one exists.
export const backendUrl = 'https://elca-backend-production.up.railway.app';
```

- [ ] **Step 4: Thay toàn bộ nội dung `src/constants/keycloak.ts`**

```ts
import { createURL } from 'expo-linking';

// Source: docs/ELCA_Connect_Frontend_API_Integration_Guide.docx, sections 1 and 2.1.
// ponytail: one hard-coded environment. Read it from EXPO_PUBLIC_* when a second one exists.
const realmUrl = 'https://elca-keycloak-production.up.railway.app/realms/elca';

// A public client: there is no client secret, and none may ever be added to the app.
export const clientId = 'elca-mobile';
export const scopes = ['openid', 'profile', 'email'];

// Keycloak's endpoint paths are fixed per realm, so they are written out here instead of being
// fetched from `${realmUrl}/.well-known/openid-configuration` before every sign-in.
export const discovery = {
  authorizationEndpoint: `${realmUrl}/protocol/openid-connect/auth`,
  tokenEndpoint: `${realmUrl}/protocol/openid-connect/token`,
  endSessionEndpoint: `${realmUrl}/protocol/openid-connect/logout`,
};

// Must match "Valid redirect URIs" on the Keycloak client exactly. It is built from the `scheme`
// in app.json, so it reads `elca://auth/callback` in a development or production build. Expo Go
// returns an exp:// URL with a changing IP, which cannot be registered: test in a development build.
export const redirectUri = createURL('auth/callback');
```

`postLogoutRedirectUri` bị bỏ: đăng xuất ở Task 3 gọi thẳng endpoint logout, không mở trình duyệt.

- [ ] **Step 5: Kiểm tra**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

Expected: cả hai sạch.

- [ ] **Step 6: Đề xuất commit (không tự commit)**

Files: `package.json`, `package-lock.json`, `app.json`, `src/constants/api.ts`, `src/constants/keycloak.ts`, `docs/ELCA_Connect_Frontend_API_Integration_Guide.docx`.

```text
build(auth): add Keycloak config and auth session dependencies

The backend guide fixes the redirect URI to elca://auth/callback, so the
app scheme changes from elcamobile to elca.
```

---

### Task 2: Quy tắc gọi API (hàm thuần + script kiểm tra)

**Files:**
- Create: `scripts/check-api-request.mjs`
- Create: `src/utils/api-request.ts`
- Modify: `package.json` (thêm script `check:api`)

**Interfaces:**
- Consumes: không có.
- Produces (`@/utils/api-request`):
  - `type ApiFieldError = { field: string; code: string; message: string }`
  - `type ApiInit = Omit<RequestInit, 'headers'> & { headers?: Record<string, string> }`
  - `type SessionDeps = { getAccessToken: () => Promise<string>; refresh: () => Promise<string>; signOut: () => Promise<void> }`
  - `class ApiError extends Error { status: number; code?: string; errors: ApiFieldError[]; traceId?: string }`
  - `unwrap<T>(response: Response): Promise<T>`
  - `authorizedFetch(deps: SessionDeps, fetcher: typeof fetch, url: string, init?: ApiInit): Promise<Response>`

- [ ] **Step 1: Viết script kiểm tra trước**

Tạo `scripts/check-api-request.mjs`:

```js
import assert from 'node:assert/strict';

import { ApiError, authorizedFetch, unwrap } from '../src/utils/api-request.ts';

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

console.log('api-request: ok');
```

- [ ] **Step 2: Chạy để thấy nó thất bại**

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-api-request.mjs
```

Expected: FAIL với `ERR_MODULE_NOT_FOUND` cho `src/utils/api-request.ts`.

- [ ] **Step 3: Tạo `src/utils/api-request.ts`**

```ts
// Request rules for the Spring Boot API, from sections 6 and 7 of
// docs/ELCA_Connect_Frontend_API_Integration_Guide.docx.
// Pure on purpose (no React Native or `@/` imports): scripts/check-api-request.mjs runs it in Node.

export type ApiFieldError = { field: string; code: string; message: string };

type Envelope = {
  success?: boolean;
  code?: string;
  data?: unknown;
  errors?: ApiFieldError[];
  traceId?: string;
};

export type ApiInit = Omit<RequestInit, 'headers'> & { headers?: Record<string, string> };

export type SessionDeps = {
  /** The current access token. May refresh first when none is in memory. */
  getAccessToken: () => Promise<string>;
  /** Trades the refresh token for a new access token. Rejects when that is not possible. */
  refresh: () => Promise<string>;
  signOut: () => Promise<void>;
};

const MESSAGES: Record<number, string> = {
  400: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền truy cập.',
  404: 'Không tìm thấy dữ liệu.',
  409: 'Dữ liệu vừa thay đổi. Vui lòng tải lại rồi thử lại.',
  429: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
};

export class ApiError extends Error {
  status: number;
  code?: string;
  /** Per-field validation errors of a 400, to show under the matching inputs. */
  errors: ApiFieldError[];
  /** The backend's log id for this request. */
  traceId?: string;

  constructor(status: number, body: Envelope) {
    // Unexpected errors carry the trace id, so a user can pass it on for a log lookup.
    const trace = body.traceId ? ` (mã lỗi: ${body.traceId})` : '';
    super(MESSAGES[status] ?? `Có lỗi xảy ra. Vui lòng thử lại.${trace}`);
    this.name = 'ApiError';
    this.status = status;
    this.code = body.code;
    this.errors = body.errors ?? [];
    this.traceId = body.traceId;
  }
}

/** Returns `data` from the `{ success, code, message, data, errors, traceId }` envelope, or throws ApiError. */
export async function unwrap<T>(response: Response): Promise<T> {
  // An error page from a proxy is not JSON, but its status is still usable.
  const body: Envelope = await response.json().catch(() => ({}));
  if (!response.ok || body.success === false) throw new ApiError(response.status, body);
  return body.data as T;
}

/**
 * Sends a request with the bearer token. A 401 causes exactly one refresh and one retry, and
 * clears the session when the retry is rejected too. A 403 is a missing permission, so it is
 * returned as it is.
 */
export async function authorizedFetch(
  deps: SessionDeps,
  fetcher: typeof fetch,
  url: string,
  init: ApiInit = {},
): Promise<Response> {
  const send = (token: string) =>
    fetcher(url, { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } });

  const response = await send(await deps.getAccessToken());
  if (response.status !== 401) return response;

  const retried = await send(await deps.refresh());
  if (retried.status === 401) await deps.signOut();
  return retried;
}
```

- [ ] **Step 4: Chạy lại để thấy nó qua**

```bash
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-api-request.mjs
```

Expected: in ra `api-request: ok`.

- [ ] **Step 5: Thêm script npm**

Trong `package.json`, thêm vào `scripts` ngay sau dòng `check:auth` (dòng `check:auth` bị xoá ở Task 4):

```json
"check:api": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-api-request.mjs"
```

Nhớ thêm dấu phẩy cuối dòng `check:auth`.

- [ ] **Step 6: Kiểm tra**

```bash
npm run check:api
```

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

Expected: `api-request: ok`, hai lệnh còn lại sạch.

- [ ] **Step 7: Đề xuất commit (không tự commit)**

Files: `src/utils/api-request.ts`, `scripts/check-api-request.mjs`, `package.json`.

```text
feat(auth): add API request rules with one-shot refresh on 401

A 401 refreshes once and retries; a second 401 clears the session. A 403
is never refreshed. Errors keep the backend's field errors and trace id.
```

---

### Task 3: Kho refresh token và phiên Keycloak

**Files:**
- Create: `src/services/token-store.ts`
- Create: `src/services/token-store.web.ts`
- Create: `src/services/session.ts`

**Interfaces:**
- Consumes:
  - `@/constants/api`: `backendUrl`
  - `@/constants/keycloak`: `clientId`, `scopes`, `discovery`, `redirectUri`
  - `@/utils/api-request`: `unwrap<T>(response: Response): Promise<T>`
- Produces:
  - `@/services/token-store`: `read(): Promise<string | null>`, `write(refreshToken: string): Promise<void>`, `clear(): Promise<void>`
  - `@/services/session`:
    - `type SignInMode = 'login' | 'register' | 'google'`
    - `type SignInResult = { ok: true } | { ok: false; message?: string }`
    - `isSignedIn(): boolean | undefined`
    - `subscribe(listener: () => void): () => void`
    - `restore(): Promise<void>`
    - `signIn(mode: SignInMode): Promise<SignInResult>` (ném lỗi khi mất mạng; ném `ApiError` khi bootstrap bị từ chối)
    - `getAccessToken(): Promise<string>`
    - `refresh(): Promise<string>`
    - `signOut(): Promise<void>`

Task này chỉ thêm file mới. Lớp mock `src/services/auth.ts` vẫn nguyên và app vẫn chạy như cũ; Task 4 mới nối phiên mới vào màn hình.

- [ ] **Step 1: Xác nhận cách `expo-auth-session` báo lỗi token**

`session.ts` dựa vào việc token endpoint trả `{ "error": "invalid_grant" }` thì thư viện ném `TokenError`.

```bash
grep -n "TokenError" node_modules/expo-auth-session/build/TokenRequest.js node_modules/expo-auth-session/build/*.d.ts
```

Expected: `TokenRequest.js` có dòng `throw new TokenError(` (hoặc `new Errors_1.TokenError(`), và một file `.d.ts` export `TokenError`. Nếu không thấy, **dừng lại và báo**, vì cách nhận biết phiên hết hạn ở Step 4 phải đổi.

- [ ] **Step 2: Tạo `src/services/token-store.ts`**

```ts
import * as SecureStore from 'expo-secure-store';

// Only the refresh token is written to the device (Keychain on iOS, Keystore-encrypted
// preferences on Android). The access token stays in memory and is re-issued from the refresh
// token after a restart, which also keeps the stored value well under the Keychain size limit.
const KEY = 'elca.refresh-token';

export const read = () => SecureStore.getItemAsync(KEY);
export const write = (refreshToken: string) => SecureStore.setItemAsync(KEY, refreshToken);
export const clear = () => SecureStore.deleteItemAsync(KEY);
```

- [ ] **Step 3: Tạo `src/services/token-store.web.ts`**

```ts
// SecureStore has no web implementation, and a refresh token must not sit in localStorage.
// ponytail: memory only, so a reload signs the web build out. The web build is for layout checks.
let stored: string | null = null;

export const read = async () => stored;

export const write = async (refreshToken: string) => {
  stored = refreshToken;
};

export const clear = async () => {
  stored = null;
};
```

- [ ] **Step 4: Tạo `src/services/session.ts`**

```ts
import * as AuthSession from 'expo-auth-session';

import { backendUrl } from '@/constants/api';
import { clientId, discovery, redirectUri, scopes } from '@/constants/keycloak';
import * as tokenStore from '@/services/token-store';
import { unwrap } from '@/utils/api-request';

// The Keycloak session. Flow: docs/ELCA_Connect_Frontend_API_Integration_Guide.docx, section 2.1.
// Tokens leave this module only through getAccessToken(), for the Authorization header.
// Never log them and never put them in a URL.

export type SignInMode = 'login' | 'register' | 'google';

/** `ok: false` without a message means the user closed the browser: there is nothing to show. */
export type SignInResult = { ok: true } | { ok: false; message?: string };

// Keycloak query parameters. `prompt=create` opens the registration form. `kc_idp_hint` skips
// Keycloak's own page and goes straight to the identity provider with that alias.
const EXTRA_PARAMS: Record<SignInMode, Record<string, string> | undefined> = {
  login: undefined,
  register: { prompt: 'create' },
  google: { kc_idp_hint: 'google' },
};

const FAILED = 'Đăng nhập chưa thành công. Vui lòng thử lại.';

// undefined until restore() has read the stored refresh token at launch.
let signedIn: boolean | undefined;
let accessToken: string | undefined;
let refreshing: Promise<string> | undefined;
const listeners = new Set<() => void>();

function setSignedIn(value: boolean) {
  signedIn = value;
  listeners.forEach((listener) => listener());
}

export const isSignedIn = () => signedIn;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Call once at launch. A stored refresh token counts as signed in; it is checked on first use. */
export async function restore() {
  setSignedIn(Boolean(await tokenStore.read().catch(() => null)));
}

async function clear() {
  accessToken = undefined;
  await tokenStore.clear().catch(() => {});
  setSignedIn(false);
}

/**
 * Opens Keycloak in the system browser (Authorization Code + PKCE), then registers the user with
 * the backend. Rejects on a network failure, and with ApiError when the backend refuses.
 */
export async function signIn(mode: SignInMode): Promise<SignInResult> {
  const request = await AuthSession.loadAsync(
    {
      clientId,
      redirectUri,
      scopes,
      codeChallengeMethod: AuthSession.CodeChallengeMethod.S256,
      extraParams: EXTRA_PARAMS[mode],
    },
    discovery,
  );

  const result = await request.promptAsync(discovery);
  if (result.type === 'error') return { ok: false, message: FAILED };
  if (result.type !== 'success') return { ok: false };

  const tokens = await AuthSession.exchangeCodeAsync(
    {
      clientId,
      redirectUri,
      code: result.params.code,
      extraParams: { code_verifier: request.codeVerifier ?? '' },
    },
    discovery,
  );
  if (!tokens.refreshToken) return { ok: false, message: FAILED };

  // The backend creates or syncs its app_user row from the JWT. The call is idempotent and has
  // to succeed before any other endpoint is used, so the gate stays closed until it does.
  await unwrap(
    await fetch(`${backendUrl}/api/v1/users/me/bootstrap`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    }),
  );

  await tokenStore.write(tokens.refreshToken);
  accessToken = tokens.accessToken;
  setSignedIn(true);
  return { ok: true };
}

/**
 * The access token for the Authorization header. After a restart there is none in memory.
 * ponytail: an expired token is only noticed through a 401 (src/utils/api-request.ts). Track
 * `expiresIn` and refresh ahead of time if that extra round trip ever matters.
 */
export async function getAccessToken() {
  return accessToken ?? refresh();
}

/**
 * Trades the refresh token for new tokens. Concurrent callers share one request, because
 * Keycloak may rotate the refresh token and reject a second use of the old one.
 */
export function refresh(): Promise<string> {
  refreshing ??= renew().finally(() => {
    refreshing = undefined;
  });
  return refreshing;
}

async function renew() {
  const refreshToken = await tokenStore.read();
  if (!refreshToken) {
    await clear();
    throw new Error('No session to refresh');
  }

  try {
    const tokens = await AuthSession.refreshAsync({ clientId, refreshToken }, discovery);
    // Keycloak sends a new refresh token when rotation is on. Otherwise the old one stays valid.
    if (tokens.refreshToken) await tokenStore.write(tokens.refreshToken);
    accessToken = tokens.accessToken;
    return tokens.accessToken;
  } catch (error) {
    // TokenError is Keycloak's own answer (invalid_grant: expired or revoked), so the session is
    // over. Anything else is a network failure: keep the session and let the caller try again.
    if (error instanceof AuthSession.TokenError) await clear();
    throw error;
  }
}

export async function signOut() {
  const refreshToken = await tokenStore.read().catch(() => null);
  // Local state first: the user is signed out even when the request below never arrives.
  await clear();
  if (!refreshToken) return;

  // Ends the Keycloak SSO session, so the browser asks for credentials at the next sign-in.
  // ponytail: Keycloak-only shortcut (logout endpoint + refresh token, no browser). Switch to
  // RP-initiated logout (id_token_hint + post_logout_redirect_uri) if the provider changes.
  await fetch(discovery.endSessionEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `client_id=${encodeURIComponent(clientId)}&refresh_token=${encodeURIComponent(refreshToken)}`,
  }).catch(() => {});
}
```

- [ ] **Step 5: Kiểm tra**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

```bash
npm run check:api
```

Expected: cả ba sạch. Nếu `tsc` báo `result.params` không tồn tại, kiểm tra thứ tự hai câu `if (result.type …)`: sau hai câu đó `result` chỉ còn nhánh `success`.

- [ ] **Step 6: Đề xuất commit (không tự commit)**

Files: `src/services/token-store.ts`, `src/services/token-store.web.ts`, `src/services/session.ts`.

```text
feat(auth): add Keycloak session with PKCE and secure refresh token

Only the refresh token is stored (expo-secure-store); the access token
stays in memory. Sign-in calls /users/me/bootstrap before opening the gate.
```

---

### Task 4: Nối phiên Keycloak vào cổng auth và màn Đăng nhập

**Điều kiện:** người dùng đã commit phần việc dở ở các màn auth (xem "Ghi chú chung").

**Files:**
- Create: `src/hooks/use-session.ts`
- Create: `src/app/+native-intent.tsx`
- Modify: `src/app/_layout.tsx`
- Modify: `src/app/(auth)/sign-in.tsx` (viết lại)
- Modify: `package.json` (xoá script `check:auth`)
- Delete: `src/hooks/use-session.tsx`, `src/hooks/use-auth-form.ts`, `src/services/auth.ts`, `src/utils/auth-validation.ts`, `src/app/(auth)/sign-up.tsx`, `scripts/check-auth-mock.mjs`, `scripts/check-auth-validation.mjs`

**Interfaces:**
- Consumes (`@/services/session`): `isSignedIn(): boolean | undefined`, `subscribe(listener: () => void): () => void`, `restore(): Promise<void>`, `signIn(mode: SignInMode): Promise<SignInResult>`, `type SignInMode = 'login' | 'register' | 'google'`
- Consumes (`@/utils/api-request`): `class ApiError`
- Produces (`@/hooks/use-session`): `useSignedIn(): boolean | undefined`

- [ ] **Step 1: Xoá các file của lớp mock và form**

Chạy trong Git Bash. Dùng `rm` thường, không đụng tới index của git:

```bash
rm "src/hooks/use-session.tsx" "src/hooks/use-auth-form.ts" "src/services/auth.ts" "src/utils/auth-validation.ts" "src/app/(auth)/sign-up.tsx" "scripts/check-auth-mock.mjs" "scripts/check-auth-validation.mjs"
```

Trong `package.json`, xoá dòng `"check:auth": …` (giữ `check:api`, bỏ dấu phẩy thừa nếu có).

- [ ] **Step 2: Tạo `src/hooks/use-session.ts`**

```ts
import { useSyncExternalStore } from 'react';

import { isSignedIn, subscribe } from '@/services/session';

/** `undefined` while the stored session is still being read at launch. */
export function useSignedIn() {
  return useSyncExternalStore(subscribe, isSignedIn, isSignedIn);
}
```

- [ ] **Step 3: Tạo `src/app/+native-intent.tsx`**

```tsx
// Keycloak redirects to elca://auth/callback after sign-in. expo-web-browser picks that URL up
// and hands it to expo-auth-session; it is not a screen, so the router must not navigate to it.
// Android delivers the redirect as a deep link. iOS keeps it inside the auth session.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return path.includes('auth/callback') ? null : path;
}
```

- [ ] **Step 4: Thay toàn bộ nội dung `src/app/_layout.tsx`**

```tsx
import {
  Lexend_400Regular,
  Lexend_500Medium,
  Lexend_700Bold,
  useFonts,
} from '@expo-google-fonts/lexend';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { Colors } from '@/constants/theme';
import { useSignedIn } from '@/hooks/use-session';
import { restore } from '@/services/session';

SplashScreen.preventAutoHideAsync();
// Reads the stored refresh token. The splash stays up until this and the fonts are done.
restore();

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [fontsLoaded, fontError] = useFonts({ Lexend_400Regular, Lexend_500Medium, Lexend_700Bold });
  const signedIn = useSignedIn();
  const ready = (fontsLoaded || Boolean(fontError)) && signedIn !== undefined;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // The native splash stays up until the fonts and the stored session are ready (see the effect above).
  if (!ready) return null;

  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const colors = Colors[scheme];
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      primary: colors.primary,
      border: colors.border,
    },
  };

  return (
    <ThemeProvider value={theme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!signedIn}>
          {/* No stack animation between auth screens: AuthHeader slides the wave to its new height. */}
          <Stack.Screen name="(auth)/welcome" options={{ animation: 'none' }} />
          <Stack.Screen name="(auth)/sign-in" options={{ animation: 'none' }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn === true}>
          <Stack.Screen name="(app)" options={{ animation: 'fade' }} />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}
```

- [ ] **Step 5: Thay toàn bộ nội dung `src/app/(auth)/sign-in.tsx`**

```tsx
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
```

- [ ] **Step 6: Kiểm tra tĩnh**

Chạy `npm run web` ở chế độ nền một lần để sinh lại typed routes, rồi:

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

```bash
npm run check:api
```

Expected: cả ba sạch. Không còn chỗ nào import `@/services/auth`, `use-auth-form` hay `auth-validation`:

```bash
grep -rn "services/auth'\|use-auth-form\|auth-validation\|SessionProvider" src scripts
```

Expected: không có kết quả.

- [ ] **Step 7: Kiểm tra giao diện trên web (chỉ các màn chưa đăng nhập)**

```bash
playwright-cli open http://localhost:8081
```

```bash
playwright-cli resize 390 844
```

```bash
playwright-cli snapshot
```

Bấm "Bắt đầu" bằng `playwright-cli click <ref>` (ref lấy từ snapshot), chụp màn Đăng nhập ở light, rồi đổi sang dark và chụp lại:

```bash
playwright-cli run-code "async page => await page.emulateMedia({ colorScheme: 'dark' })"
```

```bash
playwright-cli screenshot
```

Expected: màn Chào mừng hiện ngay sau splash (không kẹt màn trắng); màn Đăng nhập có tiêu đề, một dòng giải thích, nút "Đăng nhập", nút Google, link "Đăng ký"; không còn ô nhập; chữ đọc được ở cả hai theme. Bấm nút trên web không đăng nhập được, đó là đúng (xem "Ghi chú chung").

- [ ] **Step 8: Đề xuất commit (không tự commit)**

Files: mọi file ở mục **Files** của task này.

```text
feat(auth): sign in through Keycloak instead of the mock service

The backend guide forbids password fields in the app, so the sign-up
screen and the sign-in inputs are gone: login, registration and Google
all open Keycloak in the system browser.
```

---

### Task 5: API client, hồ sơ người dùng và nút Đăng xuất

**Files:**
- Create: `src/services/api.ts`
- Modify: `src/app/(app)/index.tsx`

**Interfaces:**
- Consumes (`@/services/session`): `getAccessToken(): Promise<string>`, `refresh(): Promise<string>`, `signOut(): Promise<void>`
- Consumes (`@/utils/api-request`): `authorizedFetch(deps, fetcher, url, init?)`, `unwrap<T>(response)`, `type ApiInit`, `class ApiError`
- Consumes (`@/constants/api`): `backendUrl`
- Produces (`@/services/api`):
  - `api<T>(path: string, init?: ApiInit): Promise<T>`
  - `type AppUser = { id: string; email: string; firstName: string | null; lastName: string | null; phoneNumber: string | null; status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED'; createdAt: string; updatedAt: string }`
  - `getMe(): Promise<AppUser>`

- [ ] **Step 1: Tạo `src/services/api.ts`**

```ts
import { backendUrl } from '@/constants/api';
import { getAccessToken, refresh, signOut } from '@/services/session';
import { authorizedFetch, unwrap, type ApiInit } from '@/utils/api-request';

const session = { getAccessToken, refresh, signOut };

/**
 * Calls the Spring Boot API with the session's bearer token and returns the envelope's `data`.
 * Throws ApiError for an error status, and a plain error when the network fails.
 */
export async function api<T>(path: string, init?: ApiInit) {
  return unwrap<T>(await authorizedFetch(session, fetch, backendUrl + path, init));
}

// AppUserResponse in the backend's Swagger. Take request bodies and validation rules from the
// Swagger schemas too: https://elca-backend-production.up.railway.app/swagger-ui/index.html
export type AppUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  status: 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
  createdAt: string;
  updatedAt: string;
};

export const getMe = () => api<AppUser>('/api/v1/users/me');
```

- [ ] **Step 2: Thêm dòng tài khoản vào `src/app/(app)/index.tsx`**

Thêm các import (giữ thứ tự: thư viện trước, `@/` sau):

```tsx
import { useEffect, useState } from 'react';
```

```tsx
import { Button } from '@/components/button';
import { getMe, type AppUser } from '@/services/api';
import { signOut } from '@/services/session';
import { ApiError } from '@/utils/api-request';
```

Thêm component này ngay trên `export default function HomeScreen()`:

```tsx
// ponytail: temporary account row on the starter screen, so sign-in, /users/me and sign-out can
// be checked end to end. Replace it when the home screen is built from the Stitch design.
function Account() {
  const [user, setUser] = useState<AppUser>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    getMe().then(setUser, (caught: unknown) =>
      setError(
        caught instanceof ApiError ? caught.message : 'Không kết nối được. Vui lòng thử lại.',
      ),
    );
  }, []);

  // Vietnamese order: family name first.
  const name = user && ([user.lastName, user.firstName].filter(Boolean).join(' ') || user.email);

  return (
    <ThemedView type="backgroundElement" style={styles.stepContainer}>
      <ThemedText type="small" themeColor={error ? 'error' : 'text'}>
        {error ?? name ?? 'Đang tải…'}
      </ThemedText>
      <Button label="Đăng xuất" onPress={signOut} />
    </ThemedView>
  );
}
```

Trong JSX của `HomeScreen`, thêm `<Account />` ngay sau khối `<ThemedView type="backgroundElement" style={styles.stepContainer}> … </ThemedView>` hiện có và trước dòng `{Platform.OS === 'web' && <WebBadge />}`:

```tsx
        <Account />
```

- [ ] **Step 3: Kiểm tra**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

```bash
npm run check:api
```

Expected: cả ba sạch. Màn này chỉ xem được sau khi đăng nhập, nên phần kiểm tra chạy thật nằm ở Task 6.

- [ ] **Step 4: Đề xuất commit (không tự commit)**

Files: `src/services/api.ts`, `src/app/(app)/index.tsx`.

```text
feat(auth): add API client and a temporary account row with sign-out

The row on the starter home screen exists to exercise /users/me and
sign-out end to end; the Stitch home screen replaces it later.
```

---

### Task 6: Development build, kiểm tra trên Android và cập nhật tài liệu

**Files:**
- Modify: `app.json` (thêm `android.package`)
- Modify: `CLAUDE.md`

**Interfaces:**
- Consumes: toàn bộ các task trước.
- Produces: không có code mới.

- [ ] **Step 1: Thêm Android package id**

Trong `app.json`, thêm `package` vào khối `android` (id đã được người dùng chốt; mặc định của plan là `com.elca.connect`):

```json
"android": {
  "package": "com.elca.connect",
  "adaptiveIcon": {
    "backgroundColor": "#FFFFFF",
    "foregroundImage": "./assets/images/android-icon-foreground.png",
    "monochromeImage": "./assets/images/android-icon-monochrome.png"
  },
  "predictiveBackGestureEnabled": false
},
```

- [ ] **Step 2: Build và chạy development build**

Mở sẵn một Android emulator (hoặc cắm máy thật đã bật USB debugging), rồi:

```bash
npx expo run:android
```

Expected: lần đầu mất vài phút để prebuild và build Gradle; app "ELCA Connect" mở trên máy và nối với Metro. Thư mục `android/` sinh ra nằm trong `.gitignore`, không commit. Không dùng Expo Go: nó trả redirect `exp://…` mà Keycloak không chấp nhận.

- [ ] **Step 3: Chạy checklist bàn giao (tài liệu mục 8)**

Cần một tài khoản thử trong realm `elca`. Làm lần lượt và ghi lại kết quả từng dòng:

| # | Thao tác | Kết quả phải thấy |
| --- | --- | --- |
| 1 | Chào mừng → "Bắt đầu" → "Đăng nhập" | Custom Tab mở trang "Sign in to elca" của Keycloak. |
| 2 | Nhập tài khoản thử, đăng nhập | Tab đóng, app vào màn chính. Không hiện màn "Unmatched Route". Dòng tài khoản hiện họ tên hoặc email (nghĩa là `bootstrap` và `GET /users/me` đều qua). |
| 3 | Tắt hẳn app rồi mở lại | Vào thẳng màn chính, dòng tài khoản tải lại được (refresh token đọc từ Keystore, access token cấp lại bằng refresh). |
| 4 | Bấm "Đăng xuất" | Về màn Chào mừng. |
| 5 | "Bắt đầu" → "Đăng nhập" lần nữa | Keycloak hỏi lại mật khẩu (phiên SSO đã kết thúc), không tự đăng nhập lại. |
| 6 | Mở trang đăng nhập rồi đóng Custom Tab bằng nút X | Về màn Đăng nhập, không có thông báo lỗi, các nút bấm lại được. |
| 7 | Bấm "Tiếp tục với Google" | Mở thẳng trang chọn tài khoản Google. |
| 8 | Bấm "Đăng ký" | Mở form đăng ký của Keycloak. |
| 9 | Bật chế độ máy bay rồi bấm "Đăng nhập" | Hiện "Không kết nối được. Vui lòng thử lại." và các nút bấm lại được. |

Nếu dòng 5 tự đăng nhập lại, endpoint logout đã không nhận yêu cầu: **dừng và báo**, kèm status mà `fetch` trong `signOut` nhận được (tạm bỏ `.catch` để xem), không sửa mò.

Đường 401 → refresh → gọi lại không có thao tác tay tương ứng trên màn tạm này; nó được `npm run check:api` kiểm tra.

- [ ] **Step 4: Cập nhật `CLAUDE.md`**

Trong mục **Commands**, thay dòng bắt đầu bằng `` - `npm run check:auth` `` bằng:

```markdown
- `npm run check:api` runs the API request checks (`scripts/check-api-request.mjs`). It is a plain Node script that imports the `.ts` source directly, so it needs Node 22.18 or later (24 is what the repo is developed on). There is no test runner.
```

Trong mục **Architecture**, thay dòng bắt đầu bằng `` - `src/app/_layout.tsx` is the root. `` bằng:

```markdown
- `src/app/_layout.tsx` is the root. It loads Lexend, calls `restore()` to read the stored session, wraps the app in a React Navigation `ThemeProvider` built from `Colors`, hides the native splash once the fonts and the session are ready, and renders a `Stack` with two `Stack.Protected` groups: the `(auth)` screens when signed out, the `(app)` group when signed in.
```

Thay hai dòng bắt đầu bằng `- Auth state lives in` và `- The two auth forms share` bằng:

```markdown
- Auth is Keycloak (realm `elca`, public client `elca-mobile`), following `docs/ELCA_Connect_Frontend_API_Integration_Guide.docx`. `src/services/session.ts` owns the session: Authorization Code + PKCE through the system browser (`expo-auth-session`), then `POST /api/v1/users/me/bootstrap`, refresh and sign-out. It is an external store read with `useSignedIn()` (`src/hooks/use-session.ts`). Only the refresh token is persisted (`src/services/token-store.ts`, `expo-secure-store`); the access token stays in memory. There are no password fields in the app: login, registration and Google all open Keycloak.
- Call the backend through `api()` in `src/services/api.ts`. The rules (bearer header, one refresh on 401, no refresh on 403, envelope and `ApiError`) are pure functions in `src/utils/api-request.ts`. Take request and response shapes from the backend's Swagger.
- The Keycloak flow needs a development build (`npx expo run:android`): Expo Go cannot register the `elca://auth/callback` redirect. The web build cannot sign in (no secure storage, redirect not registered), so Playwright only reaches the signed-out screens. `src/app/+native-intent.tsx` keeps the router from navigating to the redirect URL on Android.
```

Ví dụ commit ở mục **Git workflow** nhắc tới `src/services/auth.ts` chỉ để minh hoạ định dạng message; giữ nguyên.

- [ ] **Step 5: Kiểm tra cuối**

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

```bash
npm run check:api
```

```bash
npx expo-doctor
```

Expected: cả bốn sạch.

- [ ] **Step 6: Đề xuất commit (không tự commit)**

Files: `app.json`, `CLAUDE.md`.

```text
docs(auth): describe the Keycloak session and set the Android package

A development build is required for the redirect, so the app needs an
Android package id.
```

---

## Ngoài phạm vi (việc tiếp theo)

- **API hồ sơ người lớn tuổi** (tài liệu mục 5, dòng 3 đến 7): `GET/POST /api/v1/elder-profiles`, `GET/PATCH /api/v1/elder-profiles/{id}`, `…/members`. Dùng `api()` của Task 5; phần hiển thị lỗi 400 theo `errors[].field` và xử lý 409 theo `version` thuộc về các form đó.
- **Đăng nhập trên web** để Playwright vào được các màn sau đăng nhập: cần backend thêm `http://localhost:8081/auth/callback` vào Valid redirect URIs và `http://localhost:8081` vào Web origins của client `elca-mobile`, rồi thêm route nhận callback gọi `WebBrowser.maybeCompleteAuthSession()`.
- **Role** (`realm_access.roles`: `FAMILY_MEMBER`, `ADMIN`): chưa màn nào cần, nên chưa giải mã JWT.
- **iOS:** thêm `ios.bundleIdentifier` khi build qua EAS (máy phát triển hiện tại là Windows).
- **Trước khi phát hành:** nhắc backend gỡ callback Postman khỏi client (tài liệu mục 8).
