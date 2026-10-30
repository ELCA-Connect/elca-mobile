# E5 Theo dõi uống thuốc: kế hoạch

> **Cho agent thực thi:** đọc `AGENTS.md` (mục "Working from a plan") và spec `docs/superpowers/specs/2026-10-25-medication-intakes-design.md` trước. Làm **từng task theo thứ tự**, đánh dấu `- [ ]` → `- [x]`. Hết mỗi task: chạy phần "Kiểm tra", báo kết quả và commit message đề xuất. **Cập nhật 30/10: người dùng cho phép chạy toàn bộ phần còn lại, không dừng giữa task.** Không tự `git commit` / `git push`.

**Mục tiêu:** tab Lịch trình hiện liều thuốc hôm nay của người thân, cho ghi Đã uống / Bỏ qua trên từng liều, và hiện người ghi nhận ở cả tab lẫn lịch sử uống của Chi tiết thuốc.

**Kiến trúc:** quy tắc thuần trong file mới `src/utils/intakes.ts` (đọc liều theo trang tới hết hôm nay, người xác nhận, dòng phụ, thẻ cảnh báo), có check bằng Node. Tab Lịch trình (`src/app/(app)/(tabs)/schedule.tsx`) đọc liều cùng lúc với danh sách thuốc đã có từ E4. Mọi endpoint đã có trong `src/services/api.ts`, **không thêm hàm API**.

**Tech stack:** Expo SDK 58, React Native 0.88, React 19 (React Compiler bật), Expo Router typed routes, TypeScript strict. Đối chiếu `package.json` và docs SDK 58 trước khi dùng API Expo/React Native.

**Spec:** `docs/superpowers/specs/2026-10-25-medication-intakes-design.md`. Backlog: `docs/backlog.md` mục **E5** (T-050 … T-054), BR-25, BR-26.

## Ràng buộc chung

- Mọi ràng buộc chung của plan E4 (`docs/superpowers/plans/2026-10-24-medications.md`, mục "Ràng buộc chung") vẫn áp dụng: màu từ `useTheme()`, skeleton không spinner, `ErrorNotice` + Thử lại, VIEWER không thấy nút ghi nhận, `ConfirmDialog` thay `Alert.alert`, ≥ 44 px, không thêm dependency.
- Liều bị lỡ dùng `warning` / `warningSoft` / `warningStrong`, **không** dùng `emergency`.
- Giờ hiện `HH:mm` theo giờ máy (`timeOf` trong `src/utils/format.ts`).
- Không có route mới trong E5, nên không cần sinh lại typed routes.

## Quyết định đã chốt (đổi được trước khi bắt đầu)

1. **Liều hôm nay** = với mỗi thuốc ACTIVE, `getIntakes(medicationId, { page, size: 20, sort: ['scheduledAt,desc'] })` qua `dosesBetween()`, tối đa 5 trang mỗi thuốc; vượt thì báo lỗi, không hiện thiếu. Có BE-01 thì thay bằng một lời gọi.
2. **Đã uống / Đã uống muộn** là một chạm, dùng `markIntakeTaken(id)` hiện có để gửi JSON `{}` (không gửi `takenAt`/`notes`, backend lấy giờ hiện tại). Swagger 30/10 yêu cầu requestBody; không body trả 400 `MALFORMED_JSON`. Không có ô ghi chú cho Đã uống.
3. **Bỏ qua** mở `ConfirmDialog` có ô ghi chú (tối đa 1000, không bắt buộc). Để làm được, `ConfirmDialog` nhận thêm `children` và `confirmVariant`.
4. **Người xác nhận**: tên từ `getElderMembers` (cả thành viên REVOKED); DEVICE "Vòng tay", SYSTEM "Hệ thống", không tìm thấy "Thành viên khác".
5. **Một thuốc lỗi đọc liều** → cả khối "Hôm nay" hiện `ErrorNotice` (không hiện một ngày thiếu liều); danh sách thuốc vẫn hiện.
6. **Ghi nhận thành công** thay đúng liều đó bằng response; `ApiError.code === 'MEDICATION_INTAKE_NOT_PENDING'` (đã đo HTTP 409) → dùng nguyên câu có sẵn của app "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại." và đọc lại danh sách. Mã này không cho biết ai ghi nhận hay lần đọc lại đã thành công. Lỗi khác dùng `errorMessage()`; không nhận diện chỉ từ HTTP 400/409.
7. **Không tách hook** đọc liều: chỉ tab Lịch trình dùng. Trang chủ (E9) tách khi cần.
8. **Không làm màn chi tiết một liều** (`GET /medication-intakes/{id}`): danh sách đã có đủ field.
9. **Điều chỉnh concurrency đã duyệt khi triển khai Task 4:** dùng tập id đồng bộ để chặn gửi trùng cùng liều và state busy theo từng liều; hai liều khác nhau có thể gửi đồng thời. Mỗi lần đọc đang chạy giữ response mutation thành công để phủ lên dữ liệu đọc cũ; map chỉ sống trong lần đọc đó, lần đọc kế tiếp vẫn là nguồn sự thật. Không dùng một `busyId` chung như snippet minh họa bên dưới.
10. **Đo bổ sung 30/10, BE-10:** MISSED gọi taken và skip đều 409 `MEDICATION_INTAKE_NOT_PENDING`, vẫn MISSED/source SYSTEM. Contract hiện không phân biệt MISSED bị từ chối với liều đã được ghi nơi khác; thông báo frontend dùng câu kiểm tra thông tin trung tính, không suy ra tác nhân hay hoàn tất đọc lại. Không coi luồng MISSED đã đạt; giữ T-051/T-052 Chờ backend.

## Bản đồ file

| File | Việc | Task |
|---|---|---|
| `src/utils/intakes.ts` | **Mới.** `dayBounds`, `byTime`, `dosesBetween`, `resolverName`, `intakeDetail`, `missedNotice`, `noteBody` | 1 |
| `scripts/check-intakes.mjs` | **Mới.** Check thuần | 1 |
| `package.json`, `AGENTS.md` | Script và dòng lệnh `check:intakes` | 1 |
| `src/components/button.tsx` | Prop `accessibilityLabel` | 2 |
| `src/components/dose-row.tsx` | Nhãn đọc kèm tên thuốc và giờ cho hai nút | 2 |
| `src/components/confirm-dialog.tsx` | Prop `children`, `confirmVariant` | 2 |
| `src/app/(app)/(tabs)/schedule.tsx` | Thẻ cảnh báo, khối Hôm nay, Đã uống / Bỏ qua | 3, 4 |
| `src/app/(app)/elder/[id]/medications/[medicationId]/index.tsx` | Tên người xác nhận trong Lịch sử uống | 5 |
| `docs/backlog.md`, `docs/design/README.md`, plan này | Trạng thái, kết quả | 6 |
| `docs/superpowers/specs/2026-10-25-medication-intakes-design.md` | Đồng bộ contract đã đo với plan | Sửa plan 30/10 |

---

### Task 0: Đo backend (không viết code)

**Mục đích:** trả lời các điều spec chưa biết trước khi code. Cần phiên đăng nhập thật: mở web (`npm run web`, `playwright-cli open http://localhost:8081 --headed`) và **nhờ người dùng tự đăng nhập Keycloak**. Gọi API bằng chính app (tạo thuốc/lịch qua UI E4) và đọc response trong network, hoặc `fetch` trong console trang với access token của phiên (không in token ra báo cáo).

- [x] **Bước 1:** Tạo thuốc "Kiểm thử E5 <ngày>" cho một người thân, thêm 2 lịch DAILY bắt đầu hôm nay: một lịch giờ **đã qua** hôm nay (ví dụ 1 giờ trước), một lịch giờ **sắp tới** (ví dụ 15 phút nữa).
- [x] **Bước 2:** `GET /api/v1/medication-intakes?medicationId=<id>&size=50&sort=scheduledAt,desc`. Ghi lại: có liều hôm nay chưa (ngay sau khi tạo, và sau vài phút); backend sinh liều trước bao nhiêu ngày (đếm liều sau hôm nay); liều giờ đã qua là PENDING hay MISSED, và bao lâu thì chuyển MISSED. **Đã ghi quan sát; chưa xác minh được thời điểm chuyển MISSED hay khoảng sinh liều tối đa.**
- [x] **Bước 3:** Với một liều PENDING: so sánh `POST …/taken` không body và JSON `{}` → ghi kết quả, `status`, `takenAt`, `resolvedByUserId` (so với `GET /api/v1/users/me` → `id`), `resolutionSource`. Gọi `taken` với `{}` lần nữa trên liều đó → ghi HTTP status và `code`. Gọi `skip` trên liều đã TAKEN → ghi status và `code`.
- [x] **Bước 4:** Với liều MISSED (nếu có): `taken` (uống muộn) và, trên liều khác, `skip` kèm `{"notes":"Kiểm thử"}` → ghi kết quả. **Đã đo bổ sung 30/10 ở vòng Task 4/6: cả hai trả 409 `MEDICATION_INTAKE_NOT_PENDING`, vẫn MISSED/source SYSTEM. Đo xong; tiêu chí ghi nhận MISSED bị chặn BE-10.**
- [x] **Bước 5:** Quyết định theo kết quả, ghi vào mục "Kết quả Task 0" cuối file này:
  - Nếu backend sinh hơn 100 liều tương lai cho một thuốc 1 lần/ngày (tức > 5 trang × 20), tăng `size` trong Task 3 lên 50 và ghi lý do.
  - Ghi mã lỗi và HTTP status của "ghi lại liều đã ghi" để Task 4 dùng: đã đo **409 `MEDICATION_INTAKE_NOT_PENDING`**. Nhận diện bằng `ApiError.code`; 400 `MALFORMED_JSON` và lỗi khác không phải ghi trùng.
  - Nếu không có liều nào được sinh trong ngày cho lịch mới tạo, ghi rõ: khối Hôm nay sẽ trống cho tới khi backend sinh liều (không phải lỗi app).
- [x] **Bước 6:** Lưu trữ thuốc kiểm thử (Chi tiết thuốc → Lưu trữ thuốc). **Đã dọn qua hàm API của app và đọc lại xác minh ARCHIVED.**

**Kiểm tra:** mục "Kết quả Task 0" có đủ 5 bước. Không có thay đổi code. **Dừng và báo.**

**Chốt tiếp tục ngày 30/10:** người dùng cho phép sửa plan theo kết quả đo và triển khai tiếp. Bước 4 chưa kiểm chứng do chưa có MISSED, được giữ là việc cần kiểm tra ở Task 4/6; không chặn Task 1 (check thuần). Không tự suy ra MISSED từ giờ máy, luôn dùng trạng thái backend.

---

### Task 1: Quy tắc thuần cho liều thuốc

**Backlog:** nền cho T-050 … T-054.

**Files:**
- Create: `src/utils/intakes.ts`, `scripts/check-intakes.mjs`
- Modify: `package.json`, `AGENTS.md`

**Interfaces (Produces):**
```ts
export function dayBounds(now?: Date): { start: number; end: number };
export const byTime: (a: MedicationIntake, b: MedicationIntake) => number;
export const MAX_PAGES: 5;
export function dosesBetween(
  fetchPage: (page: number) => Promise<Page<MedicationIntake>>,
  start: number,
  end: number,
): Promise<MedicationIntake[]>; // rejects past MAX_PAGES
export function resolverName(intake: MedicationIntake, names: Record<string, string>): string | undefined;
export function intakeDetail(intake: MedicationIntake, names: Record<string, string>, open?: string): string | undefined;
export function missedNotice(doses: MedicationIntake[]): { title: string; message: string } | undefined;
export function noteBody(text: string): { notes?: string };
```
`names` là map `appUserId → tên hiển thị`, do màn hình dựng bằng `displayName()` (file thuần không import được `format.ts` lúc chạy, xem `AGENTS.md`).

- [x] **Bước 1: Viết check trước** — tạo `scripts/check-intakes.mjs`. Ngoài các case dưới đây, script kiểm tra biên nửa đêm `[start, end)`, trang thứ 5 hoàn tất và trang thứ 5 chưa hoàn tất (không gọi trang thứ 6), lỗi trang sau phải reject cả ngày, qua năm/DST, nguồn DEVICE/SYSTEM ưu tiên hơn userId, ghi chú và CANCELLED. Fixture đầy đủ field theo MedicationIntakeResponse 30/10:

```js
import assert from 'node:assert/strict';

import {
  byTime,
  dayBounds,
  dosesBetween,
  intakeDetail,
  MAX_PAGES,
  missedNotice,
  noteBody,
  resolverName,
} from '../src/utils/intakes.ts';

// Local times, so the checks pass in any time zone.
const at = (day, hours, minutes = 0) => new Date(2026, 9, day, hours, minutes).toISOString();
const dose = (id, scheduledAt, extra = {}) => ({
  intakeId: id,
  medicationName: 'Amlodipine',
  scheduledAt,
  status: 'PENDING',
  takenAt: null,
  resolvedByUserId: null,
  resolutionSource: null,
  notes: null,
  ...extra,
});

const { start, end } = dayBounds(new Date(2026, 9, 25, 15, 30));
assert.equal(start, new Date(2026, 9, 25).getTime());
assert.equal(end, new Date(2026, 9, 26).getTime());

// Newest-first pages: future doses, then today, then the past. Reading stops at the first page
// that reaches back past midnight.
{
  const pages = [
    [dose('f2', at(27, 8)), dose('f1', at(26, 8)), dose('t3', at(25, 20))],
    [
      dose('t2', at(25, 12, 30)),
      dose('x', at(25, 9), { status: 'CANCELLED' }),
      dose('t1', at(25, 7)),
    ],
    [dose('p1', at(24, 20))],
    [dose('never', at(23, 20))],
  ];
  const asked = [];
  const found = await dosesBetween(
    async (page) => {
      asked.push(page);
      return { content: pages[page], last: page === pages.length - 1 };
    },
    start,
    end,
  );
  assert.deepEqual(
    found.map((item) => item.intakeId),
    ['t1', 't2', 't3'],
  );
  assert.deepEqual(asked, [0, 1, 2]);
}

// An empty list or a last page ends the read.
assert.deepEqual(await dosesBetween(async () => ({ content: [], last: true }), start, end), []);
{
  let calls = 0;
  const found = await dosesBetween(
    async () => {
      calls += 1;
      return { content: [dose('t', at(25, 8))], last: true };
    },
    start,
    end,
  );
  assert.equal(found.length, 1);
  assert.equal(calls, 1);
}

// A plan so far ahead that today is never reached is an error, never a silently short day.
await assert.rejects(
  dosesBetween(async () => ({ content: [dose('f', at(30, 8))], last: false }), start, end),
);
assert.equal(MAX_PAGES, 5);

assert.deepEqual(
  [dose('b', at(25, 12)), dose('a', at(25, 7))].sort(byTime).map((item) => item.intakeId),
  ['a', 'b'],
);

// Who recorded the dose.
const names = { u1: 'Nguyễn Văn Nam' };
const by = (resolvedByUserId, resolutionSource) =>
  dose('d', at(25, 7), { resolvedByUserId, resolutionSource });
assert.equal(resolverName(by('u1', 'FAMILY_MEMBER'), names), 'Nguyễn Văn Nam');
assert.equal(resolverName(by('gone', 'FAMILY_MEMBER'), names), 'Thành viên khác');
assert.equal(resolverName(by(null, 'DEVICE'), names), 'Vòng tay');
assert.equal(resolverName(by(null, 'SYSTEM'), names), 'Hệ thống');
assert.equal(resolverName(by(null, null), names), undefined);

// The line under a dose.
const taken = dose('d', at(25, 7), {
  status: 'TAKEN',
  takenAt: at(25, 7, 12),
  resolvedByUserId: 'u1',
  resolutionSource: 'FAMILY_MEMBER',
});
assert.equal(intakeDetail(taken, names, 'Uống sau ăn'), 'Uống lúc 07:12 • Nguyễn Văn Nam');
assert.equal(
  intakeDetail({ ...taken, status: 'SKIPPED', takenAt: null, notes: 'Bà mệt' }, names),
  'Nguyễn Văn Nam • Bà mệt',
);
assert.equal(intakeDetail(dose('d', at(25, 20)), names, 'Uống sau bữa tối'), 'Uống sau bữa tối');
assert.equal(intakeDetail(dose('d', at(25, 20), { status: 'MISSED' }), names), undefined);

// The warning card.
assert.equal(missedNotice([taken, dose('d', at(25, 20))]), undefined);
assert.deepEqual(
  missedNotice([
    dose('m1', at(25, 12, 30), { status: 'MISSED', medicationName: 'Vitamin tổng hợp' }),
    taken,
  ]),
  { title: '1 liều bị lỡ hôm nay', message: 'Vitamin tổng hợp lúc 12:30 chưa được xác nhận.' },
);
assert.equal(
  missedNotice([
    dose('m1', at(25, 7), { status: 'MISSED', medicationName: 'A' }),
    dose('m2', at(25, 12), { status: 'MISSED', medicationName: 'B' }),
    dose('m3', at(25, 20), { status: 'MISSED', medicationName: 'C' }),
  ]).message,
  'A lúc 07:00, B lúc 12:00 và C lúc 20:00 chưa được xác nhận.',
);

assert.deepEqual(noteBody('  '), {});
assert.deepEqual(noteBody(' Bà mệt '), { notes: 'Bà mệt' });

console.log('intakes: all checks passed');
```

- [x] **Bước 2: Chạy, xác nhận fail.** Thêm vào `package.json` → `scripts` (sau `check:medication-form`):
```json
"check:intakes": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-intakes.mjs",
```
Chạy `npm run check:intakes` → mong đợi `ERR_MODULE_NOT_FOUND`.

- [x] **Bước 3: Viết `src/utils/intakes.ts`**

```ts
// Today's doses on the Schedule tab and the words around one dose. MedicationIntakeResponse in
// docs/design/api/openapi-2026-10-30.json.
// Pure on purpose (no React Native or `@/` imports at run time): scripts/check-intakes.mjs runs it
// in Node. The small time helper is repeated from format.ts because Node runs the file as it is
// and tsc refuses `.ts` import paths.

import type { MedicationIntake } from '@/services/api';
import type { Page } from '@/utils/pager';

const pad = (value: number) => String(value).padStart(2, '0');

function timeOf(dateTime: string) {
  const date = new Date(dateTime);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Midnight to midnight of the device's day, in epoch ms. */
export function dayBounds(now = new Date()) {
  const [year, month, day] = [now.getFullYear(), now.getMonth(), now.getDate()];
  return {
    start: new Date(year, month, day).getTime(),
    end: new Date(year, month, day + 1).getTime(),
  };
}

/** Earliest first. */
export const byTime = (a: MedicationIntake, b: MedicationIntake) =>
  Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt);

/** How many pages one medication may read to reach back to `start`. */
export const MAX_PAGES = 5;

/**
 * One medication's doses planned in [start, end), earliest first, CANCELLED left out.
 * `fetchPage` must return the doses newest first (`sort=scheduledAt,desc`): pages are read until
 * one reaches back past `start` or the list ends.
 * ponytail: up to MAX_PAGES requests per medication, because GET /medication-intakes has no date
 * filter. BE-01 (doses per elder and day) replaces the loop with one request.
 */
export async function dosesBetween(
  fetchPage: (page: number) => Promise<Page<MedicationIntake>>,
  start: number,
  end: number,
) {
  const found: MedicationIntake[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { content, last } = await fetchPage(page);
    for (const intake of content) {
      const at = Date.parse(intake.scheduledAt);
      if (at >= start && at < end && intake.status !== 'CANCELLED') found.push(intake);
    }
    const oldest = content.at(-1);
    if (last || !oldest || Date.parse(oldest.scheduledAt) < start) return found.sort(byTime);
  }
  // Better a visible error than a day that silently misses doses.
  throw new Error('Too many planned doses to reach today');
}

/** Who recorded the dose: a member's name, the wristband or the system. */
export function resolverName(intake: MedicationIntake, names: Record<string, string>) {
  if (intake.resolutionSource === 'DEVICE') return 'Vòng tay';
  if (intake.resolutionSource === 'SYSTEM') return 'Hệ thống';
  if (!intake.resolvedByUserId) return undefined;
  // A member who has since been revoked is still the one who recorded it.
  return names[intake.resolvedByUserId] ?? 'Thành viên khác';
}

/**
 * The line under a dose. Taken: "Uống lúc 07:12 • Nguyễn Văn Nam". Skipped: who, and the note.
 * Still open (PENDING, MISSED): `open`, e.g. the medication's instructions.
 */
export function intakeDetail(
  intake: MedicationIntake,
  names: Record<string, string>,
  open?: string,
) {
  const parts =
    intake.status === 'TAKEN'
      ? [
          intake.takenAt && `Uống lúc ${timeOf(intake.takenAt)}`,
          resolverName(intake, names),
          intake.notes,
        ]
      : intake.status === 'SKIPPED'
        ? [resolverName(intake, names), intake.notes]
        : intake.status === 'CANCELLED'
          ? []
          : [open];
  return parts.filter(Boolean).join(' • ') || undefined;
}

/** "a", "a và b", "a, b và c". */
function list(items: string[]) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} và ${items.at(-1)}`;
}

/** The warning card above today's doses, or undefined when nothing was missed. */
export function missedNotice(doses: MedicationIntake[]) {
  const missed = doses.filter((intake) => intake.status === 'MISSED');
  if (missed.length === 0) return undefined;
  const which = missed.map((intake) => `${intake.medicationName} lúc ${timeOf(intake.scheduledAt)}`);
  return {
    title: `${missed.length} liều bị lỡ hôm nay`,
    message: `${list(which)} chưa được xác nhận.`,
  };
}

/** The skip body: trim the note, or return {} when empty. The field limits input to 1000 chars. */
export function noteBody(text: string) {
  const notes = text.trim();
  return notes ? { notes } : {};
}
```

- [x] **Bước 4: Chạy, xác nhận pass.** `npm run check:intakes` → `intakes: all checks passed`. Sai thì sửa util theo spec, không sửa assert (assert mâu thuẫn với spec → báo lại).
- [x] **Bước 5:** `AGENTS.md` mục Commands, thêm sau dòng `check:medication-form`:
```md
  - `npm run check:intakes` — today's doses and dose wording (`scripts/check-intakes.mjs`)
```
- [x] **Bước 6: Kiểm tra.** `npm run check:intakes && npx tsc --noEmit && npx expo lint`

**Commit đề xuất:** `feat(medications): add rules for today's doses`

---

### Task 2: Component dùng chung cho ghi nhận liều

**Files:** Modify `src/components/button.tsx`, `src/components/dose-row.tsx`, `src/components/confirm-dialog.tsx`.

**Interfaces (Produces):**
- `Button` thêm `accessibilityLabel?: string` (mặc định đọc `label`).
- `ConfirmDialog` thêm `children?: ReactNode` (vẽ giữa `message` và `error`) và `confirmVariant?: 'danger' | 'primary'` (mặc định `'danger'`, mọi chỗ đang dùng giữ nguyên).
- `DoseRow` không đổi props; hai nút đọc "Đã uống Amlodipine lúc 20:00" / "Đã uống muộn …" / "Bỏ qua …".

- [x] **Bước 1: `button.tsx`.** Thêm vào `ButtonProps`:
```ts
  /** What a screen reader says instead of `label`, when the label alone is ambiguous in a list. */
  accessibilityLabel?: string;
```
nhận trong tham số và truyền `accessibilityLabel={accessibilityLabel}` cho `Pressable`.
- [x] **Bước 2: `dose-row.tsx`.** Trong khối nút:
```tsx
<Button
  label={status === 'MISSED' ? 'Đã uống muộn' : 'Đã uống'}
  accessibilityLabel={`${status === 'MISSED' ? 'Đã uống muộn' : 'Đã uống'} ${intake.medicationName} lúc ${time}`}
  onPress={onTaken}
  disabled={busy}
/>
…
<Button
  variant="outline"
  label="Bỏ qua"
  accessibilityLabel={`Bỏ qua ${intake.medicationName} lúc ${time}`}
  onPress={onSkip}
  disabled={busy}
/>
```
- [x] **Bước 3: `confirm-dialog.tsx`.** Thêm vào props:
```ts
  /** Extra content under the message, e.g. a note field. */
  children?: ReactNode;
  /** `primary` when the action is not destructive, e.g. skipping a dose. */
  confirmVariant?: 'danger' | 'primary';
```
(`import type { ReactNode } from 'react'`). Vẽ `{children}` ngay sau `ThemedText` của `message`; nút xác nhận dùng `variant={confirmVariant}`. Giới hạn dialog theo chiều cao khả dụng (`maxHeight: '100%'`), bọc nội dung và các nút trong `ScrollView` có `keyboardShouldPersistTaps="handled"`, đặt trong `KeyboardAvoidingView` (iOS `padding`, Android `height`). Tên thuốc 200 ký tự, ô ghi chú và lỗi phải cuộn được tới nút; giữ mặc định danger, skip primary và chặn hủy khi busy. Dùng `useReducedMotion()` như Skeleton để bỏ fade khi giảm chuyển động.
- [x] **Bước 4: Kiểm tra.** Typecheck/lint pass; đã mở/hủy đúng dialog Lưu trữ hồ sơ, xác minh danger mặc định ở 390 px light/dark cả sau sửa KAV/scroll. Native screen reader chưa xác minh.

**Commit đề xuất:** `feat(medications): let dialogs hold a note and label dose buttons`

---

### Task 3: Khối "Hôm nay" và thẻ cảnh báo (chỉ đọc)

**Backlog:** T-050, phần tab của T-054. **Artboard:** `Schedule.dc.html` (thẻ cam, "Hôm nay", các `DoseRow`).

**Files:** Modify `src/app/(app)/(tabs)/schedule.tsx`.

**Interfaces:**
- Consumes: `getIntakes`, `getElderMembers`, `type MedicationIntake` (`@/services/api`); `dayBounds`, `byTime`, `dosesBetween`, `intakeDetail`, `missedNotice` (Task 1); `displayName` (`@/utils/format`); `DoseRow`.
- Produces: trong `Medications`, state `today?: MedicationIntake[]`, `todayError?: string`, `names: Record<string, string>`, và map `instructions: Record<medicationId, string | null>` — Task 4 dùng.

- [x] **Bước 1: Đọc liều cùng lúc với danh sách thuốc.** Thay effect của `Medications` bằng:
```tsx
  const [rows, setRows] = useState<{ medication: Medication; line: string }[]>();
  const [today, setToday] = useState<MedicationIntake[]>();
  const [todayError, setTodayError] = useState<string>();
  const [names, setNames] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!focused) return;
    let active = true;
    const { start, end } = dayBounds();
    // ponytail: one page of 100 medications, and per medication one schedule request plus up to
    // MAX_PAGES dose pages. BE-01 turns the dose part into one request per elder and day.
    Promise.all([
      getMedications(elder.id, { status: 'ACTIVE', size: 100, sort: ['name,asc'] }),
      // Only the names of who recorded a dose depend on this; without it a row loses the name.
      getElderMembers(elder.id).catch(() => []),
    ])
      .then(([page, members]) =>
        Promise.all(
          page.content.map(async (medication) => {
            const [schedules, doses] = await Promise.all([
              // A failed summary only shortens the second line.
              getSchedules(medication.medicationId, 'ACTIVE').catch(() => []),
              dosesBetween(
                (number) =>
                  getIntakes(medication.medicationId, {
                    page: number,
                    size: 20,
                    sort: ['scheduledAt,desc'],
                  }),
                start,
                end,
              ).catch(() => undefined),
            ]);
            return { medication, line: medicationLine(medication, schedules), doses };
          }),
        ).then((found) => ({ found, members })),
      )
      .then(
        ({ found, members }) => {
          if (!active) return;
          setRows(found.map(({ medication, line }) => ({ medication, line })));
          setNames(Object.fromEntries(members.map((member) => [member.appUserId, displayName(member)])));
          // One medication's doses missing would make the day look lighter than it is.
          if (found.some((item) => !item.doses)) {
            setTodayError('Không tải được liều hôm nay.');
          } else {
            setToday(found.flatMap((item) => item.doses ?? []).sort(byTime));
            setTodayError(undefined);
          }
          setError(undefined);
        },
        (caught: unknown) => {
          if (active) setError(errorMessage(caught));
        },
      );
    return () => {
      active = false;
    };
  }, [focused, elder.id, attempt]);
```
Nếu Task 0 ghi phải tăng `size`, dùng giá trị đó.

**Sửa tích hợp 30/10:** snippet trên minh họa lần đọc; production nhận `day` từ `ScheduleScreen` và thêm `day` vào dependency của effect. Khi focus, screen kiểm tra lại `dayBounds()`; lắng nghe AppState active để đọc lại cả khi navigation focus không đổi, và đặt timer tới nửa đêm địa phương trong lúc focused/active. Cùng ngày chỉ đọc lại, giữ busy và overlay mutation đang có. Đổi ngày cập nhật header và remount `Medications` theo `day.start` trước lần fetch mới, bỏ liều/dialog/người ghi của ngày cũ; cleanup listener/timer khi mất focus. Không tạo hook dùng một lần, không suy ra MISSED theo đồng hồ. Kiểm tra foreground cùng ngày, background qua nửa đêm, qua nửa đêm khi vẫn focus và đọc/mutation ngày cũ về trễ.

- [x] **Bước 2: Vẽ.** Trong `rows && rows.length > 0`, **trước** tiêu đề "Thuốc đang dùng":
```tsx
  const instructions = Object.fromEntries(
    (rows ?? []).map(({ medication }) => [medication.medicationId, medication.instructions]),
  );
  const notice = today ? missedNotice(today) : undefined;
  …
  {notice ? <MissedCard {...notice} /> : null}
  <ThemedText type="cardTitle" accessibilityRole="header">Hôm nay</ThemedText>
  {todayError ? (
    <ErrorNotice message={todayError} onRetry={retry} />
  ) : today?.length ? (
    today.map((intake) => (
      <DoseRow
        key={intake.intakeId}
        intake={intake}
        detail={intakeDetail(intake, names, instructions[intake.medicationId] ?? undefined)}
      />
    ))
  ) : today ? (
    <ThemedText type="caption" themeColor="textSecondary">Hôm nay không có liều nào.</ThemedText>
  ) : null}
```
`ErrorNotice` của khối Hôm nay chỉ hiện khi `todayError`; `ErrorNotice` chung (khi `getMedications` lỗi) giữ như E4.

`MissedCard` (component nội bộ trong `schedule.tsx`):
```tsx
function MissedCard({ title, message }: { title: string; message: string }) {
  const theme = useTheme();

  return (
    <View
      accessible
      accessibilityLabel={`${title}. ${message}`}
      style={[styles.missed, { backgroundColor: theme.warningSoft, borderColor: theme.warning }]}>
      <Icon name="warning" size={24} color={theme.warningStrong} />
      <View style={styles.flex}>
        <ThemedText type="label" themeColor="onWarningSoft" style={styles.bold}>
          {title}
        </ThemedText>
        <ThemedText type="caption" themeColor="onWarningSoft">
          {message}
        </ThemedText>
      </View>
    </View>
  );
}
```
Thêm vào `styles`: `missed: { flexDirection: 'row', gap: Spacing.twoHalf, padding: Spacing.three, borderRadius: Radius.card, borderWidth: 1 }`, `flex: { flex: 1 }`, `bold: { fontFamily: Fonts.bold }` (import `Fonts`, `Radius` từ `@/constants/theme`).

Khoảng cách: `styles.list` (`gap: Spacing.three`) đã bao các phần tử.

- [x] **Bước 3: Kiểm tra** — code checks pass; backend thật: liều sắp giờ, cảnh báo MISSED và tên người ghi ở 390 px light/dark, tên dài không tràn ngang. Fixture browser kiểm tra skeleton, lỗi liều/Thử lại, không có liều, không có thuốc và VIEWER ẩn nút; đây không phải tài khoản VIEWER thật.
  - `npm run check:intakes && npx tsc --noEmit && npx expo lint`
  - Playwright 390 px light + dark, người thân có thuốc với liều hôm nay (dùng lại cách tạo của Task 0): thấy "Hôm nay", liều sắp theo giờ, liều đã uống có "Uống lúc … • tên"; có MISSED thì thẻ cam ở trên; chưa có liều → "Hôm nay không có liều nào."; người thân không có thuốc → `EmptyState` như E4, không có khối Hôm nay. Chụp ảnh so với artboard.

**Commit đề xuất:** `feat(medications): show today's doses on the schedule tab`

---

### Task 4: Đã uống và Bỏ qua

**Backlog:** T-051, T-052.

**Files:** Modify `src/app/(app)/(tabs)/schedule.tsx`.

**Interfaces:**
- Consumes: `markIntakeTaken`, `skipIntake` (`@/services/api`); `noteBody` (Task 1); `ConfirmDialog` với `children`, `confirmVariant` (Task 2); `TextField`; `ApiError`, `errorMessage` (`@/utils/api-request`); `timeOf`.

- [x] **Bước 1: State và hành động** trong `Medications`:
```tsx
  const [busyId, setBusyId] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  const [skipping, setSkipping] = useState<MedicationIntake>();
  const [note, setNote] = useState('');
  const [skipError, setSkipError] = useState<string>();
  const canRecord = canEdit(elder.currentUserRole);

  /** Sends one dose's answer. Returns why it failed, or undefined. */
  async function record(intake: MedicationIntake, send: () => Promise<MedicationIntake>) {
    setBusyId(intake.intakeId);
    try {
      const updated = await send();
      setToday((doses) => doses?.map((item) => (item.intakeId === updated.intakeId ? updated : item)));
      return undefined;
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === 'MEDICATION_INTAKE_NOT_PENDING') {
        setAttempt((count) => count + 1);
        return 'Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.';
      }
      return errorMessage(caught);
    } finally {
      setBusyId(undefined);
    }
  }

  async function take(intake: MedicationIntake) {
    setActionError(undefined);
    setActionError(await record(intake, () => markIntakeTaken(intake.intakeId)));
  }

  async function skip() {
    if (!skipping) return;
    setSkipError(undefined);
    const failed = await record(skipping, () => skipIntake(skipping.intakeId, noteBody(note)));
    if (failed) setSkipError(failed);
    else setSkipping(undefined);
  }
```
Giữ điều kiện theo `code` đã đo ở Task 0. HTTP 400 `MALFORMED_JSON`, lỗi quyền và các lỗi khác phải đi qua `errorMessage()`, không báo nhầm là liều đã được ghi. `markIntakeTaken(id)` tự gửi JSON `{}`, không thay helper thành request không body.

- [x] **Bước 2: Nối vào `DoseRow`** (chỉ khi `canRecord`; VIEWER không truyền hai callback nên không có nút):
```tsx
      <DoseRow
        key={intake.intakeId}
        intake={intake}
        detail={intakeDetail(intake, names, instructions[intake.medicationId] ?? undefined)}
        busy={busyId === intake.intakeId}
        onTaken={canRecord ? () => take(intake) : undefined}
        onSkip={
          canRecord
            ? () => {
                setNote('');
                setSkipError(undefined);
                setSkipping(intake);
              }
            : undefined
        }
      />
```
Ngay dưới tiêu đề "Hôm nay":
```tsx
{actionError ? (
  <ThemedText type="caption" themeColor="error" role="alert" accessibilityLiveRegion="polite">
    {actionError}
  </ThemedText>
) : null}
```

- [x] **Bước 3: Hộp thoại Bỏ qua**, đặt cuối `View` gốc của `Medications`:
```tsx
      <ConfirmDialog
        visible={!!skipping}
        title={`Bỏ qua liều ${skipping ? timeOf(skipping.scheduledAt) : ''}?`}
        message={`${skipping?.medicationName ?? ''} sẽ được ghi là bỏ qua.`}
        confirmLabel="Bỏ qua liều"
        confirmVariant="primary"
        busy={!!skipping && busyId === skipping.intakeId}
        error={skipError}
        onConfirm={skip}
        onCancel={() => setSkipping(undefined)}>
        <TextField
          label="Ghi chú (không bắt buộc)"
          value={note}
          onChangeText={setNote}
          placeholder="Ví dụ: Bà mệt, hẹn uống sau"
          multiline
          maxLength={1000}
          editable={!busyId}
        />
      </ConfirmDialog>
```

- [ ] **Bước 4: Kiểm tra** — code checks và harness concurrency/error/VIEWER đã pass ở Task 4; backend PENDING taken/skip có và không note đã pass. **Bị chặn:** MISSED → TAKEN/SKIPPED đều 409 (BE-10), không thể xác nhận thẻ cam giảm. Hai tab thật đã pass: cùng liều 20:58, tab đầu ghi thành công, tab sau nhận NOT_PENDING và đọc lại hàng TAKEN với thông báo trung tính. Browser trạng thái kiểm soát đã pass. Giữ bước này chưa hoàn tất do MISSED bị chặn BE-10.
  - `npm run check:intakes && npx tsc --noEmit && npx expo lint`
  - Playwright 390 px light + dark, backend thật: PENDING → Đã uống → liều chuyển "Đã uống", dòng "Uống lúc HH:mm • <tên bạn>", không tải lại cả trang; MISSED → Đã uống muộn → thẻ cam bớt một liều hoặc biến mất; Bỏ qua không ghi chú và có ghi chú → "Bỏ qua", dòng có ghi chú; mở cùng liều ở hai tab trình duyệt, ghi ở tab 1 rồi ghi ở tab 2 → câu "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại." và danh sách đọc lại; lỗi GET không được báo đã tải lại. VIEWER (nếu có tài khoản) không thấy nút.
  - Ghi lại kết quả trường hợp hai tab vào "Kết quả thực thi". Harness sửa cuối phải dùng đúng câu kiểm tra thông tin cho cả taken/skip NOT_PENDING và cả khi GET tiếp theo thất bại; không assert câu có tác nhân hay "đã tải lại".
  - Kiểm tra request taken có JSON `{}`; mã `MEDICATION_INTAKE_NOT_PENDING` mới hiện câu kiểm tra thông tin trung tính và đọc lại, 400 `MALFORMED_JSON` dùng lỗi thông thường. Nếu backend chưa có MISSED, ghi rõ chưa kiểm chứng hai thao tác trên MISSED; không sửa trạng thái dữ liệu của người dùng để tạo MISSED.

**Commit đề xuất:** `feat(medications): mark doses taken or skipped`

---

### Task 5: Người xác nhận trong Lịch sử uống

**Backlog:** T-053, phần chi tiết của T-054.

**Files:** Modify `src/app/(app)/elder/[id]/medications/[medicationId]/index.tsx`.

- [x] **Bước 1: Đọc tên thành viên** cùng effect đang có:
```tsx
  const [names, setNames] = useState<Record<string, string>>({});
  …
    Promise.all([
      getElderProfile(id),
      getMedication(id, medicationId),
      getSchedules(medicationId),
      // Only the names in the dose history depend on this.
      getElderMembers(id).catch(() => []),
    ]).then(
      ([elder, medication, schedules, members]) => {
        if (!active) return;
        setData({ … như cũ … });
        setNames(Object.fromEntries(members.map((member) => [member.appUserId, displayName(member)])));
        setError(undefined);
      },
```
- [x] **Bước 2: Dòng phụ dùng chung quy tắc.** Thay khối tính `subtitle` của mỗi liều bằng:
```tsx
                    const subtitle = intakeDetail(
                      intake,
                      names,
                      intake.status === 'PENDING' ? 'Chưa đến giờ' : undefined,
                    );
```
và `subtitle={subtitle}`. Import thêm `getElderMembers`, `intakeDetail`, `displayName`; `timeOf` vẫn dùng cho `title`.
- [x] **Bước 3: Kiểm tra.** Typecheck, lint và check:intakes pass. Browser backend thật 390 px light/dark: lịch sử có giờ uống/tên thành viên, tên + ghi chú bỏ qua; Xem thêm đọc qua 3 trang (ít nhất 23 liều). Không dùng GET chi tiết một liều trong production.

**Commit đề xuất:** `feat(medications): show who recorded each dose in the history`

---

### Task 6: Tài liệu và kiểm tra cuối

**Files:** Modify `docs/backlog.md`, `docs/design/README.md`, plan này.

- [x] **Bước 1:** Đồng bộ `docs/backlog.md` theo kết quả thực tế: T-050/T-053/T-054 → **Xong** (+8 SP), T-051/T-052 → **Chờ backend BE-10** vì MISSED bị từ chối; không cộng đủ 11 SP E5. Tổng 33 Xong, 28 Cần làm, 16 Chờ backend, 5 Để sau; 82/158 SP. BR-25/BR-26 → **Một phần**. Endpoint danh sách/taken/skip đã dùng trong app; endpoint chi tiết liều không dùng trong production (chỉ chẩn đoán). Ghi chú T-053 ghi kết quả browser lịch sử/phân trang đã pass. Trang chủ thuộc E9; ghi chú TAKEN tùy chọn có ở API, UI E5 một chạm.
- [x] **Bước 2:** Bảng màn hình `docs/design/README.md`, dòng `Schedule` → **Có**, bổ sung giới hạn backend BE-10.
- [x] **Bước 3: Kiểm tra toàn bộ** — 7 check scripts, typecheck, lint và regression harness cuối đều exit 0. Các luồng PENDING, history, hai tab và fixture UI đã kiểm tra; MISSED là FAIL do backend BE-10, không được ghi là pass. Dữ liệu kiểm thử đã được lưu trữ.
```bash
npm run check:api && npm run check:format && npm run check:profile-form && npm run check:elder-form && npm run check:pager && npm run check:medication-form && npm run check:intakes
npx tsc --noEmit
npx expo lint
```
Playwright một vòng: tab Lịch trình (cảnh báo, Hôm nay, Đã uống, Bỏ qua) → Chi tiết thuốc (lịch sử có tên), 390 px, light và dark. Lưu trữ thuốc kiểm thử khi xong.
- [x] **Bước 4:** Viết mục "Kết quả thực thi" cuối file này (đã chạy gì, pass/fail, chưa kiểm tra được gì) và commit message đề xuất cho từng phần.

**Commit đề xuất:** `docs(medications): record E5 implementation and backend blocker`

---

## Việc cần hỏi backend

1. BE-01: API liều theo người thân và khoảng ngày, để thay vòng lặp N thuốc × tối đa 5 trang.
2. Bổ sung Swagger mã lỗi ghi trùng: đã đo taken lại và skip trên TAKEN trả 409 `MEDICATION_INTAKE_NOT_PENDING`; không body trả 400 `MALFORMED_JSON`, JSON `{}` thành công.
3. Có hoàn tác được một lần ghi nhận không (nhấn nhầm "Đã uống" hiện không sửa được).
4. Khi nào backend sinh liều cho một lịch mới, sinh trước tối đa bao xa và khi nào chuyển MISSED: đo Task 0 thấy rỗng ngay sau tạo, có liều khoảng một phút sau, liều quá một giờ vẫn PENDING trong khoảng quan sát. Đo bổ sung thấy MISSED thật nhưng chưa chốt chu kỳ hay ngưỡng; frontend không tự suy ra MISSED.
5. **BE-10:** backend thật hiện từ chối taken và skip trên MISSED bằng cùng 409 `MEDICATION_INTAKE_NOT_PENDING`, vẫn MISSED/source SYSTEM. Cần hỗ trợ ghi Đã uống muộn/Bỏ qua hoặc thống nhất lại yêu cầu; cần mã lỗi phân biệt MISSED không được ghi với liều đã được ghi nơi khác. PENDING taken `{}` và skip có/không ghi chú đều 200.

## Tự rà soát

- T-050 → Task 3; T-051 → Task 4; T-052 → Task 2 + 4; T-053 → Task 5 (phân trang đã có từ E4); T-054 → Task 1 + 3 + 5.
- BR-25 → `intakeDetail` / `resolverName` + Task 4; BR-26 → thẻ cảnh báo (Task 3), nút Đã uống muộn (Task 4); BR-21 → `canRecord` ở Task 4.
- Code của Task 1 đã chạy thử ngoài repo ngày 25/10/2026: check pass, `tsc` sạch với type thật của `src/services/api.ts` và `src/utils/pager.ts`.

## Kết quả Task 0

**Lịch sử đo ban đầu:** số đo dưới đây giữ nguyên theo thời điểm 14:39–14:42. Kết quả MISSED đo bổ sung ở vòng Task 4/6 nằm trong mục Kết quả thực thi, không thay quan sát lịch sử.

Đo ngày 30/10/2026, 14:39–14:42 (Asia/Ho_Chi_Minh), bằng Playwright Chrome có giao diện, người dùng tự đăng nhập Keycloak. Gọi các hàm API sẵn có của app qua console, không xuất token, không sửa mã ứng dụng.

1. Tạo thuốc **Kiểm thử E5 30/10/2026**, hai lịch DAILY bắt đầu 30/10, giờ **13:39** và **14:54**, zoneId `Asia/Ho_Chi_Minh`.
2. Đọc ngay sau tạo: `content: []`, `totalElements: 0`. Đọc lại lúc **14:40:25**: có **3 liều PENDING**, hai liều hôm nay (13:39, 14:54) và một liều tương lai (31/10 13:39). `createdAt` của các liều khoảng **14:40:01**. Đọc tiếp **14:41:57**: liều hôm nay 13:39 vẫn PENDING. Đây chỉ là khoảng quan sát, chưa chứng minh lịch chạy nền, khoảng sinh liều tối đa hay ngưỡng chuyển MISSED. Giữ `size: 20`, tối đa 5 trang; chưa có bằng chứng cần tăng lên 50.
3. `POST /taken` **không body** trả **400 `MALFORMED_JSON`**. Dùng `markIntakeTaken(id)` sẵn có (gửi JSON `{}`) thành công: `status: TAKEN`, `takenAt: 2026-10-30T07:40:57.032821416Z`, `resolvedByUserId` trùng `GET /users/me.id`, `resolutionSource: FAMILY_MEMBER`. Liều dùng cho lần đo đầu là liều PENDING tương lai 31/10; đã kiểm tra thêm liều hôm nay 14:54 với `{}` cũng TAKEN, `takenAt: 2026-10-30T07:42:20.677205208Z`. Gọi taken lại và skip trên liều TAKEN đều trả **409 `MEDICATION_INTAKE_NOT_PENDING`**.
4. **Chưa kiểm tra MISSED → TAKEN/SKIPPED** vì không có liều MISSED trong khoảng quan sát; Bước 4 để trống. Kiểm tra bổ sung PENDING → skip với `{"notes":"Kiểm thử"}` thành công: SKIPPED, notes giữ nguyên, nguồn FAMILY_MEMBER.
5. Thuốc kiểm thử đã được `archiveMedication()` qua app; `getMedication()` xác minh **ARCHIVED** lúc **14:42:27**. Chỉ ghi nhận/liều và lưu trữ thuốc kiểm thử, không sửa hay lưu trữ dữ liệu sẵn có của người dùng.

**Mâu thuẫn đã được người dùng cho phép sửa ngày 30/10 (AGENTS.md, Working from a plan #5):**
- Quyết định 2/spec nói “không gửi body”, nhưng Swagger 30/10 yêu cầu requestBody, helper hiện tại gửi `{}`, và backend thật trả MALFORMED_JSON nếu thiếu body. Đề xuất giữ nguyên helper, gửi `{}` để backend lấy giờ hiện tại (không gửi `takenAt`/`notes`).
- Điều kiện mẫu của Task 4 gom mọi 400/409 thành ghi trùng, nhưng 400 MALFORMED_JSON là lỗi request. Đề xuất nhận diện **`ApiError.code === 'MEDICATION_INTAKE_NOT_PENDING'`**, các lỗi khác dùng `errorMessage()`.
- Dòng Tech stack của plan còn SDK 57 / RN 0.86; package.json hiện là Expo **58.0.19** / React Native **0.88.0**. Khi triển khai dùng docs SDK 58 theo AGENTS.md.

Các đề xuất trên đã được áp dụng vào quyết định, code mẫu Task 4 và spec theo yêu cầu người dùng. Task 0 giữ nguyên số đo; phần MISSED vẫn chưa kiểm chứng.

## Kết quả thực thi

### Lịch sử Task 0–1 (30/10, trước tích hợp UI)

30/10/2026: đã đo Task 0 và dọn dữ liệu kiểm thử, còn thiếu kiểm tra MISSED. Người dùng đã cho phép sửa plan/spec theo Swagger và kết quả đo, sau đó triển khai tiếp. **Task 1 đã hoàn thành; Task 2–6 chưa triển khai.** T-050–T-054 vẫn Cần làm vì mới có nền logic, chưa tích hợp UI.

- `npx tsc --noEmit`: pass.
- `npx expo lint`: pass.
- `npm run check:api`, `check:format`, `check:profile-form`, `check:elder-form`, `check:medication-form`, `check:pager`: cả 6 pass.
- Task 1 RED: `npm run check:intakes` exit 1 với `ERR_MODULE_NOT_FOUND` trước khi tạo util. GREEN: `intakes: all checks passed`; toàn bộ **7** script check pass, typecheck và lint exit 0. Check intakes chạy riêng ở `Asia/Ho_Chi_Minh` và `America/New_York` đều pass (gồm ngày đổi DST). Runner kiểm tra tổng có cảnh báo Node DEP0190 do gọi npm.cmd qua shell; đây là runner tạm, không nằm trong mã ứng dụng hay script check.
- Thêm `src/utils/intakes.ts`, `scripts/check-intakes.mjs`, script npm và hướng dẫn `check:intakes` trong AGENTS.md. Không thêm dependency, không đổi API hay màn hình.
- Chưa kiểm tra giao diện E5 390 px light/dark, native, VIEWER/EDITOR, nguồn DEVICE/SYSTEM trên backend hoặc ghi cùng liều ở hai tab; các phần đó thuộc Task 2–6. DEVICE/SYSTEM và MISSED đã có check thuần, chưa thay thế E2E.
- Rà backlog theo mã nguồn đã có: T-023, T-024, T-025, T-032, T-033, T-034 → Xong (+14 SP); đồng bộ tổng quan, business rule và endpoint liên quan. Đây là rà triển khai, không phải kiểm chứng lại toàn bộ UI/backend E2/E3. T-050 → Cần làm vì plan có phương án gọi theo từng thuốc trong lúc chờ BE-01.

Commit đề xuất cho phần tài liệu lần này (không commit):

```text
docs(medications): record E5 backend findings and reconcile backlog
```

Paths của phần tài liệu Task 0: `docs/backlog.md`, `docs/superpowers/plans/2026-10-25-medication-intakes.md`.

Commit đề xuất cho sửa contract và hoàn thành Task 1 (không commit):

```text
feat(medications): add rules for today's doses
```

Paths: `src/utils/intakes.ts`, `scripts/check-intakes.mjs`, `package.json`, phần thêm `check:intakes`/contract trong `AGENTS.md`, plan/spec E5 và ghi chú tiến độ E5 trong `docs/backlog.md`. Plan/spec hiện chưa được Git theo dõi. Chọn đúng phần thay đổi khi stage AGENTS.md/backlog vì các file này đã có sửa đổi trước phiên; LICENSE và các source/UI thay đổi sẵn có không thuộc Task 1.

### Task 2–6 (30/10/2026, cập nhật theo bằng chứng hiện có)

- Task 2–5 đã triển khai code: nhãn trợ năng cho Button/DoseRow; ConfirmDialog chứa ghi chú và chọn primary; liều hôm nay/cảnh báo; ghi nhận taken/skip; tên người ghi trong lịch sử. Check intakes, typecheck và lint pass ở các task theo báo cáo riêng; vòng kiểm tra cuối Task 6 đã chạy sau sửa review: 7 check scripts, typecheck, lint, regression harness đều exit 0.
- Điều chỉnh Task 4 đã duyệt: busy theo từng liều có chặn đồng bộ cùng id; overlay response mutation thành công trong đúng lần đọc đang chạy để response đọc cũ không ghi đè. Harness production component đã pass concurrency, đọc chồng mutation, ghi chú, mã lỗi và VIEWER; đây là kiểm thử điều khiển, không thay E2E/native. ElderTab đã remount theo id nên không thêm key thừa.
- Backend/web thật ở 390 px, light/dark: đã thấy liều hôm nay sắp giờ, MISSED và thẻ cam, tên thuốc dài không tràn ngang; PENDING taken trả 200 (double click chỉ một POST, body `{}`), hiện giờ uống và tên thành viên; skip với note trim và note trống `{}` đều 200. Hộp thoại skip primary, giới hạn 1000; hộp thoại Lưu trữ thuốc danger cũ mở/hủy bình thường.
- **FAIL do backend / BE-10:** MISSED taken và skip đều 409 `MEDICATION_INTAKE_NOT_PENDING`; đọc lại vẫn MISSED, source SYSTEM. Không xác nhận được MISSED → TAKEN/SKIPPED hay thẻ cam giảm. T-051/T-052 giữ Chờ backend; BR-25 Một phần. Thông báo NOT_PENDING đã sửa thành "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.", vẫn đọc lại nhưng không khẳng định tác nhân hay đọc thành công.
- **Đã chốt browser:** lịch sử có tên/giờ uống/ghi chú qua 3 trang; hai tab thật cùng ghi liều 20:58, tab sau nhận NOT_PENDING và tự đọc lại; fixture UI skeleton, lỗi một thuốc + retry, trống, VIEWER ẩn nút; dialog tên thuốc 200 ký tự + note 1000 + lỗi ở 390×300 light/dark, nút cuộn tới được. Fixture không thay kiểm chứng quyền backend hay bàn phím native. Native, screen reader, tài khoản VIEWER/EDITOR thật và vòng tay DEVICE chưa xác minh.
- Tài liệu Task 6 cập nhật backlog, thiết kế, plan/spec và AGENTS theo bằng chứng; kiểm tra số học và tính nhất quán tài liệu được ghi trong `task-6-report.md`. Task 6 Bước 3–4 đã chốt; chỉ tiêu MISSED của Task 4 giữ mở theo BE-10.

Commit đề xuất cho phần code Task 2:

```text
feat(medications): let dialogs hold a note and label dose buttons
```

Paths: `src/components/button.tsx`, `src/components/dose-row.tsx`, `src/components/confirm-dialog.tsx`.

Commit đề xuất ghép Task 3–4 (cùng một file):

```text
feat(medications): show and record today's doses on schedule
```

Path: `src/app/(app)/(tabs)/schedule.tsx`.

Commit đề xuất Task 5:

```text
feat(medications): show who recorded each dose in the history
```

Path: `src/app/(app)/elder/[id]/medications/[medicationId]/index.tsx`.

Commit đề xuất tài liệu Task 6:

```text
docs(medications): record E5 implementation and backend blocker
```

Paths: `docs/backlog.md`, `docs/design/README.md`, plan/spec E5 và phần backend facts trong `AGENTS.md`. Giữ thay đổi có trước; chọn đúng phần khi stage. Không commit/push trong phiên này.

### Chốt vòng triển khai và review cuối (30/10/2026)

- Superpowers: implementer riêng cho Task 2–6, reviewer riêng cho từng task; broad review cuối nêu 3 Important. Một fix wave sửa thông báo NOT_PENDING, foreground/đổi ngày và dialog khi chiều cao thấp; scoped re-review xác nhận cả 3 ADDRESSED, không có Important mới. Không commit/push.
- NOT_PENDING dùng nguyên câu kiểm tra thông tin đã có, không suy ra tác nhân hay nói GET đã xong. Có AppState/timer ngày địa phương, day key bỏ dữ liệu cũ trước fetch; giữ busy từng liều và overlay mutation. Dialog bounded scroll/KAV, fade tuân reduce motion; Button press transform tức thời giữ như cũ. Harness RED trên snapshot trước sửa và GREEN trên source cuối.
- Giữ ponytail 100 thuốc/N+1/max5×20 trang theo plan; vượt giới hạn trang liều báo lỗi thay vì hiện ngày thiếu. Home/báo cáo/undo/ghi chú taken ngoài phạm vi E5. Backend MISSED vẫn chờ BE-10, không giả lập thành công.
- Cleanup lúc **21:00:52 Asia/Ho_Chi_Minh**: thuốc kiểm thử đọc lại ARCHIVED; hồ sơ kiểm thử không còn ACTIVE. Chỉ lưu trữ đúng id/tên Kiểm thử E5 của phiên. Dev server do controller mở đã dừng; app.json phục hồi nguyên byte về web.output static, không thay dependency.
- Browser validation từng bị gián đoạn bởi Metro SSR unknown module và EMFILE; dùng web.output single tạm +2 workers để xác minh, đã hoàn nguyên. Các lỗi script locator/cleanup được sửa; không dùng chúng làm bằng chứng lỗi app. Mô phỏng keyboard bằng viewport thấp chỉ chứng minh scroll/layout web; cần kiểm tra bàn phím iOS/Android trên thiết bị.
- Bằng chứng scratch được giữ ở `.superpowers/sdd/2026-10-25-medication-intakes/` và ảnh `.playwright-cli/e5-*.png` vì thay đổi còn uncommitted; không xóa ledger trước khi người dùng review.
