# T-027 Ảnh đại diện người thân: kế hoạch

> **Cho agent thực thi:** đọc `AGENTS.md` (mục "Working from a plan") trước. Làm **từng task theo thứ tự**, đánh dấu `- [x]` → `- [x]`. Hết mỗi task: chạy phần "Kiểm tra", báo kết quả và commit message đề xuất, rồi **dừng** chờ người dùng. Không tự `git commit` / `git push`.

**Mục tiêu:** OWNER / EDITOR chọn được ảnh đại diện cho người thân khi thêm hoặc sửa hồ sơ; mọi chỗ hiện avatar người thân (header các tab, thẻ ở tab Hồ sơ, Chi tiết hồ sơ, form) hiện ảnh khi có, không có thì giữ chữ cái.

**Kiến trúc:** quy tắc thuần trong file mới `src/utils/avatar.ts` (nhận loại file, dựng part `avatar`), có check bằng Node. `multipart()` trong `src/services/api.ts` thêm part `avatar` tùy chọn. `Avatar` nhận thêm `uri` và hiện ảnh bằng `expo-image` (đã cài), lỗi tải thì quay về chữ cái. `ElderForm` có ô chọn ảnh ở đầu form, dùng `expo-image-picker` (dependency mới duy nhất).

**Tech stack:** Expo SDK 58, React Native 0.88, React 19 (React Compiler bật), Expo Router, TypeScript strict. API `expo-image-picker` theo https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/ (đã đọc 30/10/2026): `launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing, aspect, quality })` trả `{ canceled, assets }`, mỗi asset có `uri`, `mimeType?`, `fileName?`, và trên web có `file` (File). Mở thư viện ảnh không cần xin quyền.

**Backlog:** `docs/backlog.md` T-027, BR-46. Swagger `docs/design/api/openapi-2026-10-30.json`: `POST` / `PATCH /elder-profiles` multipart có part `avatar` (binary, tùy chọn); `ElderProfileResponse` có `avatarMediaFileId`, `avatarUrl`; `UpdateElderProfileRequest` **không có** trường gỡ ảnh.

## Ràng buộc chung

- Màu từ `useTheme()`; token mới (nếu có) thêm vào `src/constants/theme.ts` trước.
- Chỉ OWNER / EDITOR thấy ô chọn ảnh. VIEWER không vào được form (đã redirect ở `elder/[id]/edit.tsx`), nên không cần kiểm tra thêm trong form.
- Không lưu `avatarUrl` lâu dài: đây là signed URL hết hạn sau 10 phút. Luôn lấy từ response mới nhất (`getElderProfiles` / `getElderProfile`); không ghi vào secure store.
- Touch target ≥ 44 px; nút chỉ có icon phải có `accessibilityLabel`.
- Không tự đặt header `Content-Type` cho multipart.
- File thuần `src/utils/avatar.ts` không import React Native, không import runtime `@/` (chỉ `import type`).

## Quyết định đã chốt (người dùng chốt 30/10/2026)

1. **Vị trí ô chọn ảnh:** trên cùng `ElderForm`, trước thẻ "Hồ sơ đã điền x/y": avatar tròn 88 px căn giữa, huy hiệu máy ảnh tròn ở góc dưới phải, dòng chữ "Chọn ảnh" (chưa có ảnh) / "Đổi ảnh" (đã có) bên dưới. Cả cụm là một nút. Artboard không có phần này; đây là quyết định của người dùng, không phải từ Stitch.
2. **Xử lý ảnh:** cắt vuông (`allowsEditing: true`, `aspect: [1, 1]`), `quality: 0.7`. Chỉ nhận `image/jpeg`, `image/png`, `image/webp`; loại khác báo "Chọn ảnh JPG, PNG hoặc WebP." ngay dưới ô ảnh, không gửi. **Không** chặn dung lượng ở app cho tới khi backend trả lời BE-09; lỗi backend không có field error thì hiện ở `formError` như hiện tại.
3. **Chỉ đổi, không gỡ:** không có nút gỡ ảnh đã lưu (Swagger không có cách gỡ; hỏi backend ở BE-11). Trước khi lưu, ảnh vừa chọn bỏ được bằng "Bỏ ảnh vừa chọn".
4. **Sửa hồ sơ chỉ đổi ảnh** (không đổi field nào) vẫn gửi `PATCH` với `data` = `{ version }` và part `avatar`.
5. **Ảnh hết hạn / tải lỗi:** `Avatar` quay về chữ cái khi `expo-image` báo lỗi, không hiện ô trống, không thử lại.
6. **Không làm** màn xem ảnh lớn, chụp ảnh bằng camera, avatar của thành viên (người dùng không có ảnh trong API).

## Bản đồ file

| File | Việc | Task |
|---|---|---|
| `src/utils/avatar.ts` | **Mới.** `AVATAR_TYPE_ERROR`, `avatarFile()`, type `PickedImage`, `AvatarFile` | 1 |
| `scripts/check-avatar.mjs` | **Mới.** Check thuần | 1 |
| `package.json`, `AGENTS.md` | Script và dòng lệnh `check:avatar` | 1 |
| `src/services/api.ts` | `avatarUrl` trên `ElderProfile`; part `avatar` trong `multipart()`; tham số `avatar` của `createElderProfile` / `updateElderProfile` | 2, 3 |
| `src/components/avatar.tsx` | Prop `uri`, hiện ảnh, lỗi thì chữ cái | 2 |
| `src/components/elder-card.tsx`, `src/components/elder-switcher-header.tsx`, `src/app/(app)/elder/[id]/index.tsx` | Truyền `uri={elder.avatarUrl}` | 2 |
| `package.json`, `package-lock.json`, `app.json` | `expo-image-picker` + config plugin | 3 |
| `src/components/icon.tsx` | Icon `photo-camera` | 3 |
| `src/components/elder-form.tsx` | Ô chọn ảnh, `onSubmit(body, avatar?)`, prop `savedAvatarUrl` | 3 |
| `src/app/(app)/elder/new.tsx`, `src/app/(app)/elder/[id]/edit.tsx` | Truyền ảnh vào API | 3 |
| `docs/backlog.md`, `docs/design/README.md`, plan này | Trạng thái, BE-11, kết quả | 4 |

---

### Task 1: Quy tắc thuần cho ảnh đại diện

**Files:**
- Create: `src/utils/avatar.ts`
- Create: `scripts/check-avatar.mjs`
- Modify: `package.json` (mục `scripts`), `AGENTS.md` (danh sách check scripts)

**Interfaces:**
- Produces: `type PickedImage = { uri: string; mimeType?: string | null; fileName?: string | null; file?: Blob }`, `type AvatarFile = { uri: string; name: string; type: string; file?: Blob }`, `AVATAR_TYPE_ERROR: string`, `avatarFile(image: PickedImage): AvatarFile | { error: string }`.

- [x] **Step 1: Viết check trước**

`scripts/check-avatar.mjs`:

```js
import assert from 'node:assert/strict';

import { AVATAR_TYPE_ERROR, avatarFile } from '../src/utils/avatar.ts';

// The picker's mimeType wins, and the part gets a stable name with a matching extension.
assert.deepEqual(avatarFile({ uri: 'file:///a/IMG_1.JPG', mimeType: 'image/jpeg' }), {
  uri: 'file:///a/IMG_1.JPG',
  name: 'avatar.jpg',
  type: 'image/jpeg',
  file: undefined,
});
assert.equal(avatarFile({ uri: 'file:///a/b', mimeType: 'image/png' }).type, 'image/png');
assert.equal(avatarFile({ uri: 'file:///a/b', mimeType: 'image/webp' }).name, 'avatar.webp');
// Some Android galleries report the non-standard image/jpg.
assert.equal(avatarFile({ uri: 'file:///a/b', mimeType: 'image/jpg' }).type, 'image/jpeg');

// Without a mimeType, the extension of fileName, then of the uri, decides.
assert.equal(avatarFile({ uri: 'file:///a/b', fileName: 'x.PNG' }).type, 'image/png');
assert.equal(avatarFile({ uri: 'file:///a/photo.jpeg?v=1' }).type, 'image/jpeg');

// The web File carries its own type and is passed through for FormData.
const file = new Blob([], { type: 'image/webp' });
const web = avatarFile({ uri: 'blob:http://localhost:8081/1', file });
assert.equal(web.type, 'image/webp');
assert.equal(web.file, file);

// Anything else is refused before it reaches the backend.
assert.deepEqual(avatarFile({ uri: 'file:///a/b.heic', mimeType: 'image/heic' }), {
  error: AVATAR_TYPE_ERROR,
});
assert.deepEqual(avatarFile({ uri: 'file:///a/b.gif' }), { error: AVATAR_TYPE_ERROR });
assert.deepEqual(avatarFile({ uri: 'file:///a/b' }), { error: AVATAR_TYPE_ERROR });

console.log('avatar ok');
```

Thêm vào `package.json`, ngay sau `check:pager`:

```json
"check:avatar": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-avatar.mjs"
```

- [x] **Step 2: Chạy, thấy fail**

Run: `npm run check:avatar`
Expected: FAIL, `Cannot find module '.../src/utils/avatar.ts'`.

- [x] **Step 3: Viết `src/utils/avatar.ts`**

```ts
// Rules for an elder profile photo (T-027, BR-46): which picked images are sent, and how the
// `avatar` part is described. Pure, so scripts/check-avatar.mjs can run it under Node.

/** The fields of an expo-image-picker asset used here. `file` is set on web only. */
export type PickedImage = {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
  file?: Blob;
};

/** A photo ready for the `avatar` part. `uri` also previews it before saving. */
export type AvatarFile = { uri: string; name: string; type: string; file?: Blob };

export const AVATAR_TYPE_ERROR = 'Chọn ảnh JPG, PNG hoặc WebP.';

// The types BR-46 accepts, with the extension the part's file name gets.
const ACCEPTED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function typeFromPath(path: string) {
  const extension = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(path)?.[1].toLowerCase();
  return extension ? BY_EXTENSION[extension] : undefined;
}

/** The picked image as an `avatar` part, or the message to show when its type is not accepted. */
export function avatarFile(image: PickedImage): AvatarFile | { error: string } {
  const reported = image.mimeType || image.file?.type || undefined;
  const type =
    (reported === 'image/jpg' ? 'image/jpeg' : reported) ??
    typeFromPath(image.fileName ?? '') ??
    typeFromPath(image.uri);
  if (!type || !ACCEPTED[type]) return { error: AVATAR_TYPE_ERROR };
  return { uri: image.uri, name: `avatar.${ACCEPTED[type]}`, type, file: image.file };
}
```

- [x] **Step 4: Chạy, thấy pass**

Run: `npm run check:avatar`
Expected: `avatar ok`.

- [x] **Step 5: Thêm dòng vào `AGENTS.md`**, trong danh sách check scripts, sau dòng `check:pager`:

```markdown
  - `npm run check:avatar` — elder profile photo rules (`scripts/check-avatar.mjs`)
```

**Kiểm tra:** `npm run check:avatar`, `npx tsc --noEmit`, `npx expo lint`.

Commit đề xuất:

```text
feat(profile): add elder photo type rules
```

---

### Task 2: Hiện ảnh đại diện ở mọi chỗ có avatar người thân

**Files:**
- Modify: `src/services/api.ts` (type `ElderProfile`, dòng ~68)
- Modify: `src/components/avatar.tsx`
- Modify: `src/components/elder-card.tsx` (dòng ~72), `src/components/elder-switcher-header.tsx` (dòng ~40 và ~94), `src/app/(app)/elder/[id]/index.tsx` (dòng ~200)

**Interfaces:**
- Produces: `ElderProfile.avatarUrl: string | null`; `Avatar` props `{ name: string; size?: number; uri?: string | null }`.

- [x] **Step 1: Thêm field vào `ElderProfile`** (`src/services/api.ts`). Cả `GET /elder-profiles` lẫn `GET /elder-profiles/{id}` trả `ElderProfileResponse`, nên `ElderProfileDetail` có luôn:

```ts
export type ElderProfile = {
  id: string;
  fullName: string;
  /** YYYY-MM-DD */
  dateOfBirth: string | null;
  status: 'ACTIVE' | 'ARCHIVED';
  currentUserRole: ElderRole;
  /** Signed URL, valid for 10 minutes: use the one from the latest response, never store it. */
  avatarUrl: string | null;
};
```

- [x] **Step 2: `Avatar` hiện ảnh** (`src/components/avatar.tsx`). Thay toàn bộ file:

```tsx
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { initials } from '@/utils/format';

type AvatarProps = {
  /** The initials are taken from this. */
  name: string;
  size?: number;
  /** A photo. Without one, or when it fails to load (signed URLs expire), the initials show. */
  uri?: string | null;
};

/** A photo or initials on a tinted circle. */
export function Avatar({ name, size = 40, uri }: AvatarProps) {
  const theme = useTheme();
  // The uri that failed, so a new one (a fresh signed URL, a newly picked photo) is tried again.
  const [failed, setFailed] = useState<string>();
  const photo = uri && uri !== failed ? uri : undefined;

  return (
    <View
      aria-hidden
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: theme.backgroundSelected,
        },
      ]}>
      {photo ? (
        <Image
          source={photo}
          contentFit="cover"
          transition={150}
          onError={() => setFailed(photo)}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        // Fixed size: the circle does not grow with the system text size.
        <ThemedText
          allowFontScaling={false}
          style={{ fontFamily: Fonts.bold, fontSize: size * 0.36, color: theme.primary }}>
          {initials(name)}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
```

- [x] **Step 3: Truyền `uri` ở các chỗ là người thân** (không đổi avatar của thành viên / người dùng):
  - `src/components/elder-card.tsx`: `<Avatar name={elder.fullName} size={48} uri={elder.avatarUrl} />`
  - `src/components/elder-switcher-header.tsx`: `<Avatar name={selected.fullName} uri={selected.avatarUrl} />` và trong sheet `leading={<Avatar name={elder.fullName} uri={elder.avatarUrl} />}`
  - `src/app/(app)/elder/[id]/index.tsx`: `<Avatar name={elder.fullName} size={72} uri={elder.avatarUrl} />`

- [x] **Step 4: Typecheck** — `npx tsc --noEmit`. Nếu chỗ nào dựng `ElderProfile` bằng tay (mock, test data) báo thiếu `avatarUrl`, thêm `avatarUrl: null` ở đó.

**Kiểm tra:** `npx tsc --noEmit`, `npx expo lint`, 8 check scripts. Trên web 390 px (light + dark), người dùng đăng nhập: hồ sơ chưa có ảnh vẫn hiện chữ cái ở header tab, tab Hồ sơ, Chi tiết hồ sơ. Hồ sơ có ảnh chỉ kiểm được sau Task 3.

Commit đề xuất:

```text
feat(profile): show elder photos in avatars
```

---

### Task 3: Chọn ảnh khi thêm / sửa hồ sơ

**Files:**
- Modify: `package.json`, `package-lock.json`, `app.json` (qua lệnh install + sửa `plugins`)
- Modify: `src/components/icon.tsx`
- Modify: `src/services/api.ts` (`multipart()` dòng ~44, `createElderProfile` / `updateElderProfile` dòng ~106–111)
- Modify: `src/components/elder-form.tsx`
- Modify: `src/app/(app)/elder/new.tsx`, `src/app/(app)/elder/[id]/edit.tsx`

**Interfaces:**
- Consumes: `avatarFile`, `AvatarFile` (Task 1); `Avatar` prop `uri`, `ElderProfile.avatarUrl` (Task 2).
- Produces: `createElderProfile(body: ElderBody, avatar?: AvatarFile)`, `updateElderProfile(id: string, body: ElderBody & { version: number }, avatar?: AvatarFile)`; `ElderForm` props `{ saved?: ElderSaved; savedAvatarUrl?: string | null; onSubmit: (body: ElderBody, avatar?: AvatarFile) => Promise<unknown> }`.

- [x] **Step 1: Cài thư viện**

Run: `npx expo install expo-image-picker`

Rồi trong `app.json`, mảng `expo.plugins`, thêm (chỉ dùng thư viện ảnh, nên chặn camera và micro):

```json
[
  "expo-image-picker",
  {
    "photosPermission": "ELCA Connect dùng ảnh bạn chọn làm ảnh đại diện cho người thân.",
    "cameraPermission": false,
    "microphonePermission": false
  }
]
```

Expo Go có sẵn `expo-image-picker`; development build cần build lại vì đổi config plugin.

- [x] **Step 2: Icon máy ảnh** (`src/components/icon.tsx`, trong `symbols`):

```ts
  'photo-camera': { ios: 'camera', android: 'photo_camera', web: 'photo_camera' },
```

- [x] **Step 3: Part `avatar` trong API** (`src/services/api.ts`). Thêm `import type { AvatarFile } from '@/utils/avatar';` vào khối import, rồi thay `multipart()` và hai hàm hồ sơ:

```ts
/**
 * `multipart/form-data` whose `data` part is JSON, for the endpoints that also take a file. Spring
 * reads that part only when it carries its own `application/json` type: React Native sends a
 * `{ string, type }` value as such a part, the web build needs a Blob. A file goes the same way:
 * `{ uri, name, type }` on native, the picker's File on web. No Content-Type header, so fetch adds
 * the boundary.
 */
function multipart(method: 'POST' | 'PATCH', data: unknown, avatar?: AvatarFile): ApiInit {
  const text = JSON.stringify(data);
  const form = new FormData();
  form.append(
    'data',
    Platform.OS === 'web'
      ? new Blob([text], { type: 'application/json' })
      : // Not in React Native's FormData typings, but its native networking reads `string`.
        ({ string: text, type: 'application/json' } as unknown as Blob),
  );
  if (avatar) {
    if (Platform.OS === 'web' && avatar.file) form.append('avatar', avatar.file, avatar.name);
    // Not in React Native's FormData typings either: native networking uploads the file at `uri`.
    else form.append('avatar', { uri: avatar.uri, name: avatar.name, type: avatar.type } as unknown as Blob);
  }
  return { method, body: form };
}
```

```ts
/** The caller becomes the profile's owner. `avatar` is optional (BR-46). */
export const createElderProfile = (body: ElderBody, avatar?: AvatarFile) =>
  api<ElderProfileDetail>('/api/v1/elder-profiles', multipart('POST', body, avatar));

/** Owner or editor only. Fields left out of `body` keep their value, and so does the photo. */
export const updateElderProfile = (
  elderProfileId: string,
  body: ElderBody & { version: number },
  avatar?: AvatarFile,
) =>
  api<ElderProfileDetail>(
    `/api/v1/elder-profiles/${elderProfileId}`,
    multipart('PATCH', body, avatar),
  );
```

- [x] **Step 4: Ô chọn ảnh trong `ElderForm`** (`src/components/elder-form.tsx`).

4a. Import thêm:

```ts
import { launchImageLibraryAsync } from 'expo-image-picker';

import { Avatar } from '@/components/avatar';
import { avatarFile, type AvatarFile } from '@/utils/avatar';
```

4b. Props:

```ts
type ElderFormProps = {
  /** The profile being edited. Leave out for a new one. */
  saved?: ElderSaved;
  /** The saved photo of the profile being edited. */
  savedAvatarUrl?: string | null;
  /** Sends the body, and the photo when one was picked. Rejecting keeps the form open. */
  onSubmit: (body: ElderBody, avatar?: AvatarFile) => Promise<unknown>;
};

export function ElderForm({ saved, savedAvatarUrl, onSubmit }: ElderFormProps) {
```

4c. State, ngay sau `const [saving, setSaving] = useState(false);`:

```ts
  // A picked photo waiting to be saved, and why the last pick was refused.
  const [photo, setPhoto] = useState<AvatarFile>();
  const [photoError, setPhotoError] = useState<string>();
```

4d. Trong `save()`, đổi điều kiện "không có gì thay đổi" để ảnh mới vẫn được gửi, và truyền ảnh:

```ts
    const body = elderBody(values, saved);
    if (saved && Object.keys(body).length === 0 && !photo) {
      leave();
      return;
    }
```

```ts
      await onSubmit(body, photo);
```

4e. Hàm chọn ảnh, đặt sau `save()`:

```ts
  async function pickPhoto() {
    // The library needs no permission prompt. The crop UI keeps the photo square.
    const result = await launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled) return;
    const picked = avatarFile(result.assets[0]);
    if ('error' in picked) {
      setPhotoError(picked.error);
      return;
    }
    setPhotoError(undefined);
    setPhoto(picked);
  }
```

4f. JSX: chèn **trước** `<Progress … />`:

```tsx
      <PhotoPicker
        name={values.fullName}
        uri={photo?.uri ?? savedAvatarUrl}
        picked={Boolean(photo)}
        error={photoError}
        disabled={saving}
        onPick={pickPhoto}
        onDrop={() => setPhoto(undefined)}
      />
```

4g. Component trong cùng file (chỉ form này dùng), đặt trước `function Progress`:

```tsx
type PhotoPickerProps = {
  name: string;
  uri?: string | null;
  /** A photo was picked and is not saved yet. */
  picked: boolean;
  error?: string;
  disabled: boolean;
  onPick: () => void;
  onDrop: () => void;
};

/** The photo at the top of the form. There is no way to remove a saved one yet (BE-11). */
function PhotoPicker({ name, uri, picked, error, disabled, onPick, onDrop }: PhotoPickerProps) {
  const theme = useTheme();
  const action = uri ? 'Đổi ảnh' : 'Chọn ảnh';

  return (
    <View style={styles.photo}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${action} đại diện`}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPick}
        style={({ pressed }) => [styles.photoButton, pressed && styles.pressed]}>
        <View>
          <Avatar name={name.trim() || '?'} size={88} uri={uri} />
          <View
            style={[
              styles.photoBadge,
              { backgroundColor: theme.primary, borderColor: theme.surface },
            ]}>
            <Icon name="photo-camera" size={16} color={theme.onPrimary} />
          </View>
        </View>
        <ThemedText type="label" themeColor="primary">
          {action}
        </ThemedText>
      </Pressable>
      {picked ? (
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={onDrop}
          style={({ pressed }) => [styles.photoDrop, pressed && styles.pressed]}>
          <ThemedText type="caption" themeColor="textSecondary">
            Bỏ ảnh vừa chọn
          </ThemedText>
        </Pressable>
      ) : null}
      {error ? (
        <ThemedText
          type="caption"
          themeColor="error"
          role="alert"
          accessibilityLiveRegion="polite"
          style={styles.centered}>
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}
```

4h. Style, thêm vào `StyleSheet.create` của file (giữ các key đã có; nếu `centered` / `pressed` đã có thì dùng lại, không thêm trùng):

```ts
  photo: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  photoButton: {
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
    paddingVertical: Spacing.one,
  },
  photoBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoDrop: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
  },
```

- [x] **Step 5: Hai màn gọi form**

`src/app/(app)/elder/new.tsx`: `onSubmit={createElderProfile}` giữ nguyên (chữ ký `(body, avatar?)` đã khớp).

`src/app/(app)/elder/[id]/edit.tsx`:

```tsx
        <ElderForm
          saved={elder}
          savedAvatarUrl={elder.avatarUrl}
          onSubmit={(body, avatar) =>
            updateElderProfile(id, { ...body, version: elder.version }, avatar)
          }
        />
```

- [x] **Step 6: Typecheck + lint** — `npx tsc --noEmit`, `npx expo lint`.

**Kiểm tra** (web 390 px, light + dark, người dùng đăng nhập trên Keycloak; dữ liệu test tên "Kiểm thử …", lưu trữ khi xong):
1. Thêm người thân "Kiểm thử ảnh" có chọn ảnh PNG → 201, header tab, thẻ tab Hồ sơ, Chi tiết hồ sơ hiện ảnh.
2. Sửa hồ sơ chỉ đổi ảnh (không đổi field) → PATCH 200, ảnh mới hiện ở Chi tiết.
3. Chọn file không phải JPG/PNG/WebP (ví dụ GIF) → hiện "Chọn ảnh JPG, PNG hoặc WebP.", không gửi.
4. "Bỏ ảnh vừa chọn" đưa về ảnh đã lưu / chữ cái.
5. Ghi lại status và mã lỗi nếu backend từ chối ảnh lớn (cho BE-09).
6. Không kiểm được trên web: crop vuông và nén (chỉ native). Ghi rõ trong báo cáo nếu không có thiết bị.

Commit đề xuất:

```text
feat(profile): pick an elder photo when adding or editing a profile
```

---

### Task 4: Tài liệu

**Files:** `docs/backlog.md`, `docs/design/README.md`, plan này.

- [x] **Step 1:** `docs/backlog.md`:
  - T-027 → **Xong** (ghi rõ phần chưa kiểm: native, ảnh hết hạn sau 10 phút).
  - Thêm dòng EB: `| BE-11 | Cách gỡ ảnh đại diện người thân |  | PATCH /elder-profiles/{id} | BR-46 | UpdateElderProfileRequest chưa có trường gỡ ảnh (ví dụ removeAvatar: true). | P2 |  |  | Chờ backend | App chỉ cho đổi ảnh. |`
  - Cập nhật bảng "Tổng quan" và story point.
- [x] **Step 2:** `docs/design/README.md`, dòng `Avatar` trong bảng component: ghi `Avatar` nhận `uri`, lỗi tải thì chữ cái; thêm một dòng mô tả ô chọn ảnh trong mục "Thêm / Sửa người thân".
- [x] **Step 3:** Ghi "Kết quả thực thi" vào cuối plan này: lệnh đã chạy, kết quả, phần chưa kiểm.

**Kiểm tra:** `npx tsc --noEmit`, `npx expo lint`, mọi `npm run check:*`.

Commit đề xuất:

```text
docs(profile): record elder photo delivery and BE-11
```

## Việc cần hỏi backend

1. **BE-09:** giới hạn dung lượng ảnh `avatar`, các định dạng nhận, HTTP status và mã lỗi khi vượt.
2. **BE-11 (mới):** cách gỡ ảnh đại diện đã lưu; `UpdateElderProfileRequest` chưa có trường nào cho việc này.
3. Signed URL hết hạn 10 phút: có trả thời điểm hết hạn không, hay app cứ đọc lại hồ sơ khi ảnh lỗi.

## Tự rà soát

- Tiêu chí T-027: chọn JPG / PNG / WebP gửi part `avatar` → Task 1 + 3; chỉ OWNER/EDITOR → form chỉ mở được với quyền này (redirect sẵn có); `Avatar` hiện `avatarUrl`, không có thì chữ cái → Task 2; không lưu `avatarUrl` lâu dài → Ràng buộc chung + Task 2 (lấy từ response, lỗi thì chữ cái).
- Màn trong T-027: Thêm người thân, Sửa hồ sơ (Task 3), Chi tiết hồ sơ, Hồ sơ, header các tab (Task 2).
- Tên dùng chung giữa task: `avatarFile`, `AvatarFile`, `PickedImage`, `AVATAR_TYPE_ERROR`, `ElderProfile.avatarUrl`, `Avatar.uri`, `savedAvatarUrl`, `onSubmit(body, avatar?)`.

## Kết quả thực thi (30/10/2026)

Người dùng cho chạy cả plan. Không commit.

- **Task 1:** `npm run check:avatar` fail trước khi có `src/utils/avatar.ts` (`ERR_MODULE_NOT_FOUND`), pass sau đó (`avatar ok`).
- **Task 2, 3:** `npx tsc --noEmit` và `npx expo lint` sạch. `npx expo install expo-image-picker` cài `~58.0.10`; thêm config plugin vào `app.json`.
- **Playwright trên web, 390 px, backend thật, tài khoản OWNER** (người dùng đăng nhập Keycloak):
  - Chọn GIF → "Chọn ảnh JPG, PNG hoặc WebP.", không gửi.
  - Thêm "Kiểm thử ảnh" kèm PNG → `POST /elder-profiles` multipart 201, response có `avatarMediaFileId` và `avatarUrl` (R2, `elder-avatars/{elderId}/{file}.png`).
  - Sửa hồ sơ chỉ đổi ảnh → `PATCH` 200, `version` 2, `avatarMediaFileId` mới, đường dẫn file mới.
  - Ảnh hiện ở thẻ tab Hồ sơ, Chi tiết hồ sơ, header tab và sheet đổi người thân (DOM dùng file mới). Light và dark.
  - Hồ sơ kiểm thử đã lưu trữ (`DELETE …?version=2` 200).
- **Chưa kiểm:** điện thoại (crop vuông, nén, upload `{ uri, name, type }` native, tên file ảnh HEIC sau crop trên iOS), ảnh hết hạn sau 10 phút (Avatar quay về chữ cái), ảnh lớn bị backend từ chối (BE-09), tài khoản EDITOR.
