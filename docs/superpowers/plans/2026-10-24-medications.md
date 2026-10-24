# E4 Thuốc & lịch uống: kế hoạch

> **Cho agent thực thi:** đọc `AGENTS.md` trước (lệnh, quy tắc git, kiến trúc), rồi làm **từng task theo thứ tự**, đánh dấu `- [ ]` → `- [x]` khi xong mỗi bước. Hết mỗi task: chạy phần "Kiểm tra" của task đó, **dừng lại**, báo kết quả và đề xuất commit message. Không tự `git commit` / `git push`.

**Mục tiêu:** người thân xem, thêm, sửa, tạm ngừng, lưu trữ và khôi phục thuốc của một người lớn tuổi, và đặt lịch uống (hằng ngày / hằng tuần) cho từng thuốc.

**Kiến trúc:** quy tắc form và câu chữ hiển thị nằm trong một file thuần `src/utils/medication-form.ts` (có script check bằng Node). Màn hình là route Expo Router dưới `src/app/(app)/elder/[id]/medications/`. Mọi lời gọi API đã có sẵn trong `src/services/api.ts` (T-005), task này **không thêm endpoint**.

**Tech stack:** Expo SDK 57, React Native 0.86, React 19 (React Compiler bật, không thêm `useMemo`/`useCallback`), Expo Router typed routes, TypeScript strict.

**Nguồn:**
- Backlog: `docs/backlog.md` mục **E4** (T-040 … T-048), business rule BR-21 … BR-24.
- Thiết kế: `docs/design/artboards/Schedule.dc.html`, `MedicationDetail.dc.html`, `MedicationForm.dc.html`, `ScheduleForm.dc.html`; quy ước chung và spec từng màn trong `docs/design/README.md` (mục "Chi tiết thuốc, Thêm thuốc, Thêm lịch uống" và "Trạng thái chung"). Mở `docs/design/prototype.html` để bấm thử.
- API: `docs/design/api/openapi-2026-10-23.json` (schema `MedicationCreationRequest`, `MedicationUpdateRequest`, `MedicationScheduleCreationRequest`, `MedicationScheduleUpdateRequest`).

## Ràng buộc chung (áp dụng cho mọi task)

- Màu chỉ lấy từ `useTheme()` / `themeColor`; không hex thô. Màn phải đọc được ở light và dark.
- Chữ: `ThemedText` với `type` theo bảng trong `docs/design/README.md` (`heading`, `subheading`, `cardTitle`, `label`, `body`, `caption`, `micro`, `button`).
- Đang tải = `Skeleton`, không spinner. Lỗi tải = `ErrorNotice` + "Thử lại", giữ dữ liệu cũ nếu đã có. Trống = `EmptyState` (icon teal + 1 câu + nút).
- Màu `emergency` **không** dùng ở E4 (liều lỡ, cảnh báo thuốc dùng `warning`).
- Vai trò: VIEWER **không thấy** nút Thêm / Sửa / Tạm ngừng / Lưu trữ / Khôi phục (ẩn, không hiện nút bị khóa). Dùng `canEdit(role)` từ `src/services/api.ts`. Route sửa mở bằng link bởi VIEWER thì `Redirect` về màn chi tiết (giống `src/app/(app)/elder/[id]/edit.tsx`).
- Xác nhận hành động phá hủy bằng `ConfirmDialog` (không dùng `Alert.alert`, nó không chạy trên web).
- Form: lỗi hiện dưới đúng ô, focus ô lỗi đầu tiên; nút đổi nhãn "Đang lưu…" với `loading`; lỗi 400 của backend map vào ô theo `ApiError.errors[].field`.
- Ngày hiện `dd/MM/yyyy`, giờ `HH:mm`, số thập phân dấu phẩy ("0,5"); gửi API dạng ISO (`YYYY-MM-DD`, `HH:mm`).
- Vùng chạm ≥ 44 px. Nút chỉ có icon phải có `accessibilityLabel`. Chip chọn một là `radio`, chip chọn nhiều (ngày trong tuần) là `checkbox` với `accessibilityState.checked`, kèm dấu tích.
- Không thêm dependency. Không có date/time picker: ô ngày và giờ là `TextField` có mask (giống ô ngày sinh ở `elder-form.tsx`).
- Code và comment tiếng Anh, chữ trên màn hình tiếng Việt, mật độ comment như file xung quanh.
- Sau khi thêm route mới, để dev server (`npm run web`) chạy một lần để Expo sinh lại `.expo/types/router.d.ts`, nếu không `npx tsc --noEmit` báo sai đường dẫn typed route.

## Quyết định đã chốt (đổi được trước khi bắt đầu)

1. **Không làm khối "Hôm nay" (liều trong ngày)** ở tab Lịch trình: thuộc E5 (T-050) và đang chờ BE-01. E4 chỉ làm "Thuốc đang dùng".
2. **Segment Lịch khám** có mặt ngay (đúng artboard) nhưng hiện `EmptyState` không nút cho tới E6 (T-060).
3. **Danh sách thuốc đang dùng tải một trang `size: 100`**, không phân trang; dòng tóm tắt lịch gọi `getSchedules` cho từng thuốc (N+1). Ghi chú `ponytail:` ở chỗ gọi.
4. **Thuốc tạm ngừng / đã lưu trữ:** design chưa có chỗ xem (ghi chú T-045). Thêm hàng "Thuốc tạm ngừng và đã lưu trữ" dưới danh sách ở tab, mở màn mới `elder/[id]/medications/index.tsx`. Không có hàng này thì thuốc đã tạm ngừng không còn đường nào để dùng lại.
5. **`scheduledTime`** (BE-03 chưa chốt): gửi `HH:mm`; khi đọc lấy 5 ký tự đầu (backend có thể trả `08:00` hoặc `08:00:00`). Cả hai nằm trong `timeText()` nên đổi một chỗ.
6. **Dạng thuốc:** 4 chip gợi ý (Viên nén, Viên nang, Siro, Thuốc tiêm) + chip "Khác" mở ô chữ. Lưu dạng text (chip lưu đúng nhãn của nó).
7. **Lịch sử uống** ở Chi tiết thuốc: `usePagedList`, 10 liều một trang, "Xem thêm", mới nhất trước. Chưa hiện tên người xác nhận (T-054) và dòng "7 ngày: x/y liều" (thuộc E5/E10).
8. **Route** đặt dưới người thân (API thuốc cần `elderProfileId`, màn lịch uống cần tên người thân):
   - `elder/[id]/medications/index.tsx` Thuốc tạm ngừng và đã lưu trữ
   - `elder/[id]/medications/new.tsx` Thêm thuốc
   - `elder/[id]/medications/[medicationId]/index.tsx` Chi tiết thuốc
   - `elder/[id]/medications/[medicationId]/edit.tsx` Sửa thuốc
   - `elder/[id]/medications/[medicationId]/schedules/new.tsx` Thêm lịch uống
   - `elder/[id]/medications/[medicationId]/schedules/[scheduleId].tsx` Sửa lịch uống

   Khác bảng route trong `docs/design/README.md`; Task 7 sửa bảng đó.
9. **Sửa lịch từ Hằng tuần sang Hằng ngày** gửi `recurrenceType: 'DAILY', daysOfWeek: []`. Cần kiểm tra với backend khi test (xem "Việc cần hỏi backend").
10. **Vai trò** lấy từ `getElderProfile(id).currentUserRole` ở mỗi màn stack (màn có thể mở thẳng bằng link trên web, store `useElders()` lúc đó có thể chưa có dữ liệu). Tab Lịch trình dùng `elder.currentUserRole` mà `ElderTab` đưa vào.

11. **Bổ sung đã được người dùng chốt khi test (24/10/2026):** có `strengthValue` hợp lệ thì `strengthUnit` bắt buộc. Backend trả 400 `MEDICATION_STRENGTH_UNIT_REQUIRED` (không có field error) nếu thiếu. Frontend kiểm tra trước và hiện “Nhập đơn vị khi có hàm lượng.” dưới ô Đơn vị; focus ô này. Swagger snapshot chưa mô tả ràng buộc chéo này.

## Bản đồ file

| File | Việc | Task |
|---|---|---|
| `src/utils/medication-form.ts` | **Mới.** Quy tắc form thuốc + form lịch uống, câu tóm tắt, nhãn lặp lại | 1 |
| `scripts/check-medication-form.mjs` | **Mới.** Check thuần bằng `node:assert` | 1 |
| `src/utils/format.ts` + `scripts/check-format.mjs` | Thêm `dayMonth()`, `weekdayLong()` | 1 |
| `package.json` | Script `check:medication-form` | 1 |
| `src/components/choice-chips.tsx`, `src/components/segmented-control.tsx` | Bổ sung ARIA checked/selected cho các component dùng lại trên web (phát hiện khi kiểm tra UI) | 7 |
| `src/components/icon.tsx` | Icon `add`, `schedule` | 2 |
| `src/app/(app)/_layout.tsx` | Khai báo tiêu đề các màn mới | 2, 4, 5, 6 |
| `src/app/(app)/elder/[id]/medications/[medicationId]/index.tsx` | **Mới.** Chi tiết thuốc | 2, 4, 5, 6 |
| `src/app/(app)/(tabs)/schedule.tsx` | Segment + Thuốc đang dùng | 3, 5, 6 |
| `src/components/schedule-form.tsx` | **Mới.** Form lịch uống dùng chung thêm/sửa | 4 |
| `src/app/(app)/elder/[id]/medications/[medicationId]/schedules/new.tsx`, `[scheduleId].tsx` | **Mới.** | 4 |
| `src/components/medication-form.tsx` | **Mới.** Form thuốc dùng chung thêm/sửa | 5 |
| `src/app/(app)/elder/[id]/medications/new.tsx`, `[medicationId]/edit.tsx` | **Mới.** | 5 |
| `src/app/(app)/elder/[id]/medications/index.tsx` | **Mới.** Thuốc tạm ngừng và đã lưu trữ | 6 |
| `docs/backlog.md`, `docs/design/README.md`, `AGENTS.md` | Trạng thái task, bảng route, danh sách lệnh check | 7 |

Thứ tự task tránh link tới route chưa tồn tại (typed routes làm `tsc` báo lỗi): chi tiết → tab → form lịch → form thuốc → trạng thái thuốc.

---

### Task 1: Quy tắc thuần cho thuốc và lịch uống

**Backlog:** nền cho T-041, T-042, T-046, T-047, T-048.

**Files:**
- Create: `src/utils/medication-form.ts`
- Create: `scripts/check-medication-form.mjs`
- Modify: `src/utils/format.ts`, `scripts/check-format.mjs`, `package.json`

**Interfaces (Produces):**
```ts
// src/utils/medication-form.ts
export const ZONE_ID: 'Asia/Ho_Chi_Minh';
export function parseAmount(text: string): number | undefined;
export function formatDay(iso: string): string;            // '2026-10-01' → '01/10/2026'
export function parseDay(text: string): string | undefined; // '01/10/2026' → '2026-10-01'
export function maskTime(text: string): string;             // '0800' → '08:00'
export function parseTime(text: string): string | undefined;

export type MedicationKey = 'name' | 'strengthValue' | 'strengthUnit' | 'form' | 'purpose' | 'instructions' | 'prescribedBy' | 'notes';
export type MedicationValues = Record<MedicationKey, string>;
export type MedicationErrors = Partial<Record<MedicationKey, string>>;
export const MEDICATION_FORMS: string[];
export function medicationValues(saved?: Medication): MedicationValues;
export function validateMedication(values: MedicationValues, saved?: Medication): MedicationErrors;
export function medicationBody(values: MedicationValues, saved?: Medication): Partial<MedicationBody>;
export function medicationServerErrors(errors: { field: string; message: string }[]): MedicationErrors;
export function medicationTitle(medication: Pick<Medication, 'name' | 'strengthValue' | 'strengthUnit'>): string;
export function medicationLine(medication: Pick<Medication, 'form' | 'purpose'>, schedules: ScheduleShape[]): string;

export const WEEKDAYS: { value: Weekday; short: string; long: string }[];
export type ScheduleValues = { doseAmount: string; doseUnit: string; scheduledTime: string; recurrenceType: 'DAILY' | 'WEEKLY'; daysOfWeek: Weekday[]; startDate: string; endDate: string };
export type ScheduleErrors = Partial<Record<keyof ScheduleValues, string>>;
export type ScheduleUpdate = Partial<ScheduleBody> & { clearEndDate?: boolean };
export function timeText(scheduledTime: string): string;
export function scheduleValues(saved?: MedicationSchedule, now?: Date): ScheduleValues;
export function validateSchedule(values: ScheduleValues): ScheduleErrors;
export function scheduleBody(values: ScheduleValues): ScheduleBody;
export function scheduleChanges(values: ScheduleValues, saved: MedicationSchedule): ScheduleUpdate;
export function scheduleServerErrors(errors: { field: string; message: string }[]): ScheduleErrors;
export function scheduleSentence(values: ScheduleValues): string | undefined;
export function recurrenceText(schedule: ScheduleShape): string;  // 'Hằng ngày' | 'T2, T4, T6'
export function scheduleLine(schedule: ScheduleShape): string;    // 'Hằng ngày 20:00'
export function dateRange(schedule: Pick<MedicationSchedule, 'startDate' | 'endDate'>): string;

// src/utils/format.ts
export function dayMonth(dateTime: string | Date): string;  // '22/10'
export function weekdayLong(date: Date): string;            // 'Thứ 6' | 'Chủ nhật'
```

- [x] **Bước 1: Viết check trước** — tạo `scripts/check-medication-form.mjs`:

```js
import assert from 'node:assert/strict';

import {
  dateRange,
  formatDay,
  maskTime,
  medicationBody,
  medicationLine,
  medicationServerErrors,
  medicationTitle,
  medicationValues,
  parseAmount,
  parseDay,
  parseTime,
  recurrenceText,
  scheduleBody,
  scheduleChanges,
  scheduleLine,
  scheduleSentence,
  scheduleServerErrors,
  scheduleValues,
  timeText,
  validateMedication,
  validateSchedule,
} from '../src/utils/medication-form.ts';

// Numbers take a decimal comma.
assert.equal(parseAmount('0,5'), 0.5);
assert.equal(parseAmount(' 5 '), 5);
assert.equal(parseAmount('5mg'), undefined);
assert.equal(parseAmount(''), undefined);
assert.equal(parseAmount('9'.repeat(309)), undefined);
assert.equal(parseAmount('-1'), undefined);

// Dates: real days only, and the future is fine (unlike a birth date).
assert.equal(parseDay('26/10/2030'), '2030-10-26');
assert.equal(parseDay('31/04/2026'), undefined);
assert.equal(parseDay('2026-10-26'), undefined);
assert.equal(parseDay('29/02/2028'), '2028-02-29');
assert.equal(parseDay('29/02/2026'), undefined);
assert.equal(formatDay('2026-10-01'), '01/10/2026');

// Times.
assert.equal(maskTime('8'), '8');
assert.equal(maskTime('080'), '08:0');
assert.equal(maskTime('08001'), '08:00');
assert.equal(parseTime('08:00'), '08:00');
assert.equal(parseTime('23:59'), '23:59');
assert.equal(parseTime('24:00'), undefined);
assert.equal(parseTime('8:00'), undefined);
assert.equal(timeText('08:00:00'), '08:00');
assert.equal(timeText('08:00'), '08:00');

// --- Medication form

const saved = {
  medicationId: 'm1',
  name: 'Amlodipine',
  strengthValue: 5,
  strengthUnit: 'mg',
  form: 'Viên nén',
  purpose: 'Huyết áp',
  instructions: null,
  prescribedBy: null,
  notes: 'Tránh ăn bưởi',
};

const empty = medicationValues();
assert.equal(Object.keys(empty).length, 8);
assert.deepEqual(validateMedication(empty), { name: 'Nhập tên thuốc.' });
assert.deepEqual(validateMedication({ ...empty, name: 'A', strengthValue: '0,5' }), {
  strengthUnit: 'Nhập đơn vị khi có hàm lượng.',
});
assert.deepEqual(validateMedication({ ...empty, name: 'x'.repeat(201) }), {
  name: 'Tối đa 200 ký tự.',
});
assert.deepEqual(validateMedication({ ...empty, name: 'A', strengthValue: 'năm' }), {
  strengthValue: 'Chỉ nhập số, ví dụ 5 hoặc 0,5.',
});
assert.deepEqual(validateMedication({ ...empty, name: 'A', strengthValue: '0' }), {
  strengthValue: 'Tối thiểu 0,01.',
});
assert.deepEqual(validateMedication({ ...empty, name: 'A', strengthUnit: 'x'.repeat(31) }), {
  strengthUnit: 'Tối đa 30 ký tự.',
});

// A new medication sends only what is filled in, trimmed, with the strength as a number.
assert.deepEqual(
  medicationBody({ ...empty, name: ' Amlodipine ', strengthValue: '0,5', strengthUnit: 'mg' }),
  { name: 'Amlodipine', strengthValue: 0.5, strengthUnit: 'mg' },
);

// Editing: saved values come back as text, and only changes are sent.
const values = medicationValues(saved);
assert.deepEqual(validateMedication({ ...values, strengthUnit: '' }, saved), {
  strengthUnit: 'Nhập đơn vị khi có hàm lượng.',
});
assert.equal(values.strengthValue, '5');
assert.equal(values.instructions, '');
assert.deepEqual(medicationBody(values, saved), {});
assert.deepEqual(medicationBody({ ...values, notes: '', purpose: 'Tim mạch' }, saved), {
  purpose: 'Tim mạch',
  notes: '',
});
// A saved strength can be replaced but not emptied: PATCH has no way to send "none".
assert.deepEqual(validateMedication({ ...values, strengthValue: '' }, saved), {
  strengthValue: 'Chưa xóa được hàm lượng. Nhập giá trị mới.',
});

assert.deepEqual(
  medicationServerErrors([
    { field: 'name', message: 'Bắt buộc' },
    { field: 'elderProfileId', message: 'x' },
  ]),
  { name: 'Bắt buộc' },
);

assert.equal(medicationTitle(saved), 'Amlodipine 5 mg');
assert.equal(
  medicationTitle({ name: 'Vitamin C', strengthValue: 0.5, strengthUnit: null }),
  'Vitamin C 0,5',
);
assert.equal(
  medicationTitle({ name: 'Siro ho', strengthValue: null, strengthUnit: 'ml' }),
  'Siro ho',
);

const daily = {
  recurrenceType: 'DAILY',
  daysOfWeek: null,
  scheduledTime: '20:00:00',
  status: 'ACTIVE',
};
const weekly = {
  recurrenceType: 'WEEKLY',
  daysOfWeek: ['FRIDAY', 'MONDAY', 'WEDNESDAY'],
  scheduledTime: '08:00',
  status: 'ACTIVE',
};
assert.equal(recurrenceText(daily), 'Hằng ngày');
assert.equal(recurrenceText(weekly), 'T2, T4, T6');
assert.equal(scheduleLine(daily), 'Hằng ngày 20:00');
assert.equal(
  medicationLine(saved, [daily, weekly]),
  'Viên nén • Huyết áp • Hằng ngày 20:00; T2, T4, T6 08:00',
);
assert.equal(medicationLine({ form: null, purpose: null }, []), '');
assert.equal(
  dateRange({ startDate: '2026-10-01', endDate: null }),
  'Từ 01/10/2026 • Không có ngày kết thúc',
);
assert.equal(
  dateRange({ startDate: '2026-10-01', endDate: '2026-11-30' }),
  'Từ 01/10/2026 đến 30/11/2026',
);

// --- Schedule form

const now = new Date(2026, 9, 26);
const fresh = scheduleValues(undefined, now);
assert.deepEqual(fresh, {
  doseAmount: '1',
  doseUnit: 'viên',
  scheduledTime: '08:00',
  recurrenceType: 'DAILY',
  daysOfWeek: [],
  startDate: '26/10/2026',
  endDate: '',
});
assert.deepEqual(validateSchedule(fresh), {});
assert.deepEqual(scheduleBody(fresh), {
  doseAmount: 1,
  doseUnit: 'viên',
  scheduledTime: '08:00',
  recurrenceType: 'DAILY',
  startDate: '2026-10-26',
  zoneId: 'Asia/Ho_Chi_Minh',
});
assert.equal(scheduleSentence(fresh), 'Uống 1 viên lúc 08:00 mỗi ngày, từ 26/10/2026.');

// Weekly needs a day; days go out in week order whatever order they were tapped in.
const week = { ...fresh, recurrenceType: 'WEEKLY' };
assert.deepEqual(validateSchedule(week), { daysOfWeek: 'Chọn ít nhất một ngày.' });
assert.equal(scheduleSentence(week), undefined);
const picked = { ...week, daysOfWeek: ['FRIDAY', 'MONDAY', 'WEDNESDAY'], endDate: '30/11/2026' };
assert.deepEqual(scheduleBody(picked).daysOfWeek, ['MONDAY', 'WEDNESDAY', 'FRIDAY']);
assert.equal(scheduleBody(picked).endDate, '2026-11-30');
assert.equal(
  scheduleSentence(picked),
  'Uống 1 viên lúc 08:00 vào thứ 2, thứ 4 và thứ 6, từ 26/10/2026 đến 30/11/2026.',
);
assert.equal(
  scheduleSentence({ ...fresh, doseAmount: '0.5' }),
  'Uống 0,5 viên lúc 08:00 mỗi ngày, từ 26/10/2026.',
);

assert.deepEqual(
  validateSchedule({
    ...fresh,
    doseAmount: '',
    doseUnit: ' ',
    scheduledTime: '25:00',
    startDate: '1/1/2026',
  }),
  {
    doseAmount: 'Nhập liều mỗi lần.',
    doseUnit: 'Nhập đơn vị.',
    scheduledTime: 'Giờ chưa đúng. Ví dụ: 08:00.',
    startDate: 'Ngày chưa đúng. Ví dụ: 26/10/2026.',
  },
);
assert.deepEqual(validateSchedule({ ...fresh, endDate: '25/10/2026' }), {
  endDate: 'Ngày kết thúc phải từ ngày bắt đầu trở đi.',
});
assert.deepEqual(validateSchedule({ ...fresh, endDate: '26/10/2026' }), {});

// Editing sends only what changed; an emptied end date is cleared with clearEndDate.
const savedSchedule = {
  scheduleId: 's1',
  doseAmount: 1,
  doseUnit: 'viên',
  scheduledTime: '08:00:00',
  recurrenceType: 'WEEKLY',
  daysOfWeek: ['WEDNESDAY', 'MONDAY'],
  startDate: '2026-10-01',
  endDate: '2026-12-31',
  zoneId: 'Asia/Ho_Chi_Minh',
  status: 'ACTIVE',
};
const editing = scheduleValues(savedSchedule);
assert.equal(editing.scheduledTime, '08:00');
assert.equal(editing.endDate, '31/12/2026');
assert.deepEqual(scheduleChanges(editing, savedSchedule), {});
assert.deepEqual(scheduleChanges({ ...editing, endDate: '' }, savedSchedule), {
  clearEndDate: true,
});
assert.deepEqual(
  scheduleChanges({ ...editing, scheduledTime: '09:30', doseAmount: '2' }, savedSchedule),
  {
    doseAmount: 2,
    scheduledTime: '09:30',
  },
);
assert.deepEqual(scheduleChanges({ ...editing, recurrenceType: 'DAILY' }, savedSchedule), {
  recurrenceType: 'DAILY',
  daysOfWeek: [],
});

assert.deepEqual(validateSchedule({ ...fresh, doseAmount: '0', doseUnit: 'x'.repeat(31) }), {
  doseAmount: 'Tối thiểu 0,01.',
  doseUnit: 'Tối đa 30 ký tự.',
});
assert.deepEqual(
  scheduleServerErrors([
    { field: 'daysOfWeek', message: 'Chọn ngày' },
    { field: 'medicationId', message: 'x' },
  ]),
  { daysOfWeek: 'Chọn ngày' },
);

console.log('medication-form: all checks passed');
```

- [x] **Bước 2: Chạy, xác nhận fail**

Thêm vào `package.json` → `scripts` (sau `check:elder-form`):
```json
"check:medication-form": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-medication-form.mjs",
```
Chạy: `npm run check:medication-form`
Mong đợi: lỗi `ERR_MODULE_NOT_FOUND` (file util chưa có).

- [x] **Bước 3: Viết `src/utils/medication-form.ts`**

```ts
// Rules of the medication form and the dose schedule form. They mirror MedicationCreationRequest,
// MedicationUpdateRequest, MedicationScheduleCreationRequest and MedicationScheduleUpdateRequest
// in docs/design/api/openapi-2026-10-23.json.
// Pure on purpose (no React Native or `@/` imports at run time): scripts/check-medication-form.mjs
// runs it in Node. Node runs the file as it is and tsc refuses `.ts` import paths, so the few
// number and date helpers it shares with elder-form.ts are repeated here instead of imported.

import type {
  Medication,
  MedicationBody,
  MedicationSchedule,
  ScheduleBody,
  Weekday,
} from '@/services/api';

/** Every schedule is entered in Vietnamese time. */
export const ZONE_ID = 'Asia/Ho_Chi_Minh';

const pad = (value: number) => String(value).padStart(2, '0');
const decimal = (value: number) => String(value).replace('.', ',');

/** Accepts a decimal comma, which is what a Vietnamese keyboard types. */
export function parseAmount(text: string) {
  const normal = text.trim().replace(',', '.');
  const amount = Number(normal);
  return /^\d+(\.\d+)?$/.test(normal) && Number.isFinite(amount) ? amount : undefined;
}

/** "2026-10-01" to "01/10/2026". */
export const formatDay = (iso: string) => iso.split('-').reverse().join('/');

/** "26/10/2026" to "2026-10-26". Undefined unless it is a real day. Unlike a birth date, it may be ahead. */
export function parseDay(text: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return undefined;
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  // A day that does not exist rolls over into the next month.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/** Keeps the digits and puts the colon in while the user types: "0800" gives "08:00". */
export function maskTime(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** "08:00" when it is a time of day, else undefined. */
export function parseTime(text: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(text.trim()) ? text.trim() : undefined;
}

// --- Medication form

export type MedicationKey =
  | 'name'
  | 'strengthValue'
  | 'strengthUnit'
  | 'form'
  | 'purpose'
  | 'instructions'
  | 'prescribedBy'
  | 'notes';

export type MedicationValues = Record<MedicationKey, string>;
export type MedicationErrors = Partial<Record<MedicationKey, string>>;

/** Longest text per field, from the schema. */
const MAX: Record<Exclude<MedicationKey, 'strengthValue'>, number> = {
  name: 200,
  strengthUnit: 30,
  form: 50,
  purpose: 255,
  instructions: 2000,
  prescribedBy: 200,
  notes: 2000,
};

const KEYS: MedicationKey[] = [
  'name',
  'strengthValue',
  'strengthUnit',
  'form',
  'purpose',
  'instructions',
  'prescribedBy',
  'notes',
];

/** Quick picks for "Dạng thuốc". The API stores free text, so a pick is saved as its label. */
export const MEDICATION_FORMS = ['Viên nén', 'Viên nang', 'Siro', 'Thuốc tiêm'];

/** The form's starting values: empty for a new medication, or the saved one as text. */
export function medicationValues(saved?: Medication): MedicationValues {
  const values = {} as MedicationValues;
  for (const key of KEYS) {
    const value = saved?.[key];
    values[key] = value == null ? '' : typeof value === 'number' ? decimal(value) : value;
  }
  return values;
}

export function validateMedication(values: MedicationValues, saved?: Medication) {
  const errors: MedicationErrors = {};

  for (const key of KEYS) {
    const text = values[key].trim();
    if (key === 'strengthValue') {
      if (!text) {
        // PATCH leaves a field alone unless a value is sent, so a saved number cannot be emptied.
        if (saved?.strengthValue != null) {
          errors.strengthValue = 'Chưa xóa được hàm lượng. Nhập giá trị mới.';
        }
        continue;
      }
      const value = parseAmount(text);
      if (value === undefined) errors.strengthValue = 'Chỉ nhập số, ví dụ 5 hoặc 0,5.';
      else if (value < 0.01) errors.strengthValue = 'Tối thiểu 0,01.';
    } else if (key === 'name' && !text) {
      errors.name = 'Nhập tên thuốc.';
    } else if (text.length > MAX[key]) {
      errors[key] = `Tối đa ${MAX[key]} ký tự.`;
    }
  }

  if (values.strengthValue.trim() && !errors.strengthValue && !values.strengthUnit.trim()) {
    errors.strengthUnit = 'Nhập đơn vị khi có hàm lượng.';
  }

  return errors;
}

/**
 * The request body. New: every filled-in field. Edit: only what differs from `saved`, where an
 * emptied text goes as '' to clear it. `status` is never sent from the form.
 * Call it only after validateMedication() found nothing.
 */
export function medicationBody(values: MedicationValues, saved?: Medication) {
  const body: Record<string, string | number> = {};

  for (const key of KEYS) {
    const text = values[key].trim();
    const value = key === 'strengthValue' ? (text ? parseAmount(text) : undefined) : text;
    if (value === undefined) continue;
    if (!saved) {
      if (value !== '') body[key] = value;
    } else if (value !== (saved[key] ?? '')) {
      body[key] = value;
    }
  }

  return body as Partial<MedicationBody>;
}

/** The backend's per-field errors of a 400, kept for the fields this form has. */
export function medicationServerErrors(errors: { field: string; message: string }[]) {
  const found: MedicationErrors = {};
  for (const { field, message } of errors) {
    if ((KEYS as string[]).includes(field)) found[field as MedicationKey] = message;
  }
  return found;
}

/** "Amlodipine 5 mg". */
export function medicationTitle({
  name,
  strengthValue,
  strengthUnit,
}: Pick<Medication, 'name' | 'strengthValue' | 'strengthUnit'>) {
  if (strengthValue == null) return name;
  return [name, decimal(strengthValue), strengthUnit].filter(Boolean).join(' ');
}

// --- Schedules

export const WEEKDAYS: { value: Weekday; short: string; long: string }[] = [
  { value: 'MONDAY', short: 'T2', long: 'thứ 2' },
  { value: 'TUESDAY', short: 'T3', long: 'thứ 3' },
  { value: 'WEDNESDAY', short: 'T4', long: 'thứ 4' },
  { value: 'THURSDAY', short: 'T5', long: 'thứ 5' },
  { value: 'FRIDAY', short: 'T6', long: 'thứ 6' },
  { value: 'SATURDAY', short: 'T7', long: 'thứ 7' },
  { value: 'SUNDAY', short: 'CN', long: 'chủ nhật' },
];

/** In week order, Monday first, however they were picked. */
const inWeekOrder = (days: Weekday[] | null) => WEEKDAYS.filter((day) => days?.includes(day.value));

/** The first five characters: the backend may answer "08:00" or "08:00:00" (BE-03). */
export const timeText = (scheduledTime: string) => scheduledTime.slice(0, 5);

type ScheduleShape = Pick<MedicationSchedule, 'recurrenceType' | 'daysOfWeek' | 'scheduledTime'>;

/** "Hằng ngày", or the picked days: "T2, T4, T6". */
export function recurrenceText({ recurrenceType, daysOfWeek }: ScheduleShape) {
  if (recurrenceType === 'DAILY') return 'Hằng ngày';
  return inWeekOrder(daysOfWeek)
    .map((day) => day.short)
    .join(', ');
}

/** "Hằng ngày 20:00". */
export const scheduleLine = (schedule: ScheduleShape) =>
  `${recurrenceText(schedule)} ${timeText(schedule.scheduledTime)}`;

/** The second line of a row in "Thuốc đang dùng": "Viên nén • Huyết áp • Hằng ngày 20:00". */
export function medicationLine(
  { form, purpose }: Pick<Medication, 'form' | 'purpose'>,
  schedules: ScheduleShape[],
) {
  return [form, purpose, schedules.map(scheduleLine).join('; ')].filter(Boolean).join(' • ');
}

/** "Từ 01/10/2026 • Không có ngày kết thúc" or "Từ 01/10/2026 đến 30/11/2026". */
export function dateRange({
  startDate,
  endDate,
}: Pick<MedicationSchedule, 'startDate' | 'endDate'>) {
  const start = `Từ ${formatDay(startDate)}`;
  return endDate ? `${start} đến ${formatDay(endDate)}` : `${start} • Không có ngày kết thúc`;
}

/** What the schedule form holds. Dates are dd/MM/yyyy and the time HH:mm, as typed. */
export type ScheduleValues = {
  doseAmount: string;
  doseUnit: string;
  scheduledTime: string;
  recurrenceType: 'DAILY' | 'WEEKLY';
  daysOfWeek: Weekday[];
  startDate: string;
  endDate: string;
};

export type ScheduleErrors = Partial<Record<keyof ScheduleValues, string>>;

/** MedicationScheduleUpdateRequest. */
export type ScheduleUpdate = Partial<ScheduleBody> & { clearEndDate?: boolean };

/** One dose a day at 08:00 from today for a new schedule, or the saved one as text. */
export function scheduleValues(saved?: MedicationSchedule, now = new Date()): ScheduleValues {
  if (!saved) {
    return {
      doseAmount: '1',
      doseUnit: 'viên',
      scheduledTime: '08:00',
      recurrenceType: 'DAILY',
      daysOfWeek: [],
      startDate: `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`,
      endDate: '',
    };
  }
  return {
    doseAmount: decimal(saved.doseAmount),
    doseUnit: saved.doseUnit,
    scheduledTime: timeText(saved.scheduledTime),
    recurrenceType: saved.recurrenceType,
    daysOfWeek: inWeekOrder(saved.daysOfWeek).map((day) => day.value),
    startDate: formatDay(saved.startDate),
    endDate: saved.endDate ? formatDay(saved.endDate) : '',
  };
}

export function validateSchedule(values: ScheduleValues) {
  const errors: ScheduleErrors = {};

  const amount = parseAmount(values.doseAmount);
  if (amount === undefined) {
    errors.doseAmount = values.doseAmount.trim()
      ? 'Chỉ nhập số, ví dụ 1 hoặc 0,5.'
      : 'Nhập liều mỗi lần.';
  } else if (amount < 0.01) {
    errors.doseAmount = 'Tối thiểu 0,01.';
  }

  const unit = values.doseUnit.trim();
  if (!unit) errors.doseUnit = 'Nhập đơn vị.';
  else if (unit.length > 30) errors.doseUnit = 'Tối đa 30 ký tự.';

  if (!parseTime(values.scheduledTime)) errors.scheduledTime = 'Giờ chưa đúng. Ví dụ: 08:00.';
  if (values.recurrenceType === 'WEEKLY' && values.daysOfWeek.length === 0) {
    errors.daysOfWeek = 'Chọn ít nhất một ngày.';
  }

  const start = parseDay(values.startDate);
  if (!start) errors.startDate = 'Ngày chưa đúng. Ví dụ: 26/10/2026.';
  if (values.endDate.trim()) {
    const end = parseDay(values.endDate);
    if (!end) errors.endDate = 'Ngày chưa đúng. Ví dụ: 30/11/2026.';
    // ISO dates compare as text.
    else if (start && end < start) errors.endDate = 'Ngày kết thúc phải từ ngày bắt đầu trở đi.';
  }

  return errors;
}

/** The creation body. Call it only after validateSchedule() found nothing. */
export function scheduleBody(values: ScheduleValues): ScheduleBody {
  const days =
    values.recurrenceType === 'WEEKLY'
      ? inWeekOrder(values.daysOfWeek).map((day) => day.value)
      : [];
  const endDate = parseDay(values.endDate);
  return {
    doseAmount: parseAmount(values.doseAmount)!,
    doseUnit: values.doseUnit.trim(),
    scheduledTime: parseTime(values.scheduledTime)!,
    recurrenceType: values.recurrenceType,
    ...(days.length > 0 ? { daysOfWeek: days } : {}),
    startDate: parseDay(values.startDate)!,
    ...(endDate ? { endDate } : {}),
    zoneId: ZONE_ID,
  };
}

/**
 * The PATCH body: only what differs from `saved`. `{}` means nothing changed. An emptied end
 * date goes as `clearEndDate`, and leaving WEEKLY sends no days. Call after validateSchedule().
 */
export function scheduleChanges(values: ScheduleValues, saved: MedicationSchedule): ScheduleUpdate {
  const next = scheduleBody(values);
  const changes: ScheduleUpdate = {};
  const savedDays = inWeekOrder(saved.daysOfWeek).map((day) => day.value);
  const nextDays = next.daysOfWeek ?? [];

  if (next.doseAmount !== saved.doseAmount) changes.doseAmount = next.doseAmount;
  if (next.doseUnit !== saved.doseUnit) changes.doseUnit = next.doseUnit;
  if (next.scheduledTime !== timeText(saved.scheduledTime))
    changes.scheduledTime = next.scheduledTime;
  if (next.recurrenceType !== saved.recurrenceType) changes.recurrenceType = next.recurrenceType;
  if (nextDays.join() !== savedDays.join()) changes.daysOfWeek = nextDays;
  if (next.startDate !== saved.startDate) changes.startDate = next.startDate;
  if (next.endDate !== (saved.endDate ?? undefined)) {
    if (next.endDate) changes.endDate = next.endDate;
    else changes.clearEndDate = true;
  }

  return changes;
}

/** The backend's per-field errors of a 400, kept for the fields this form has. */
export function scheduleServerErrors(errors: { field: string; message: string }[]) {
  const keys = [
    'doseAmount',
    'doseUnit',
    'scheduledTime',
    'recurrenceType',
    'daysOfWeek',
    'startDate',
    'endDate',
  ];
  const found: ScheduleErrors = {};
  for (const { field, message } of errors) {
    if (keys.includes(field)) found[field as keyof ScheduleValues] = message;
  }
  return found;
}

/** "thứ 2, thứ 4 và thứ 6". */
function list(items: string[]) {
  return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} và ${items.at(-1)}`;
}

/** The sentence at the foot of the form that reads the choice back, or undefined while it is invalid. */
export function scheduleSentence(values: ScheduleValues) {
  if (Object.keys(validateSchedule(values)).length > 0) return undefined;
  const dose = `${decimal(parseAmount(values.doseAmount)!)} ${values.doseUnit.trim()}`;
  const when =
    values.recurrenceType === 'DAILY'
      ? 'mỗi ngày'
      : `vào ${list(inWeekOrder(values.daysOfWeek).map((day) => day.long))}`;
  const until = values.endDate.trim() ? ` đến ${values.endDate.trim()}` : '';
  return `Uống ${dose} lúc ${values.scheduledTime.trim()} ${when}, từ ${values.startDate.trim()}${until}.`;
}
```

- [x] **Bước 4: Chạy, xác nhận pass**

Chạy: `npm run check:medication-form`
Mong đợi: `medication-form: all checks passed`. Nếu một assert sai, sửa **util** cho khớp spec ở trên, không sửa assert (trừ khi assert mâu thuẫn với `docs/design/README.md`; khi đó báo lại).

- [x] **Bước 5: `dayMonth` và `weekdayLong` trong `src/utils/format.ts`**

Thêm check vào cuối `scripts/check-format.mjs` (thêm `dayMonth, weekdayLong` vào dòng import):
```js
assert.equal(dayMonth(new Date(2026, 9, 2, 20, 0)), '02/10');
assert.equal(weekdayLong(new Date(2026, 9, 23)), 'Thứ 6');
assert.equal(weekdayLong(new Date(2026, 9, 25)), 'Chủ nhật');
```
Chạy `npm run check:format` → fail. Rồi thêm vào `src/utils/format.ts` (sau `timeOf`):
```ts
/** dd/MM of a date-time, in the device's time zone: the day column of a dose history. */
export function dayMonth(dateTime: string | Date) {
  const date = new Date(dateTime);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}
```
và sau `weekdayShort`:
```ts
/** "Thứ 2" … "Thứ 7", "Chủ nhật". */
export function weekdayLong(date: Date) {
  const day = date.getDay();
  return day === 0 ? 'Chủ nhật' : `Thứ ${day + 1}`;
}
```
Chạy lại `npm run check:format` → pass.

- [x] **Bước 6: Kiểm tra**

`npm run check:medication-form && npm run check:format && npx tsc --noEmit && npx expo lint`

**Commit đề xuất:** `feat(medications): add medication and schedule form rules`

---

### Task 2: Màn Chi tiết thuốc (chỉ đọc)

**Backlog:** T-043, T-046 (danh sách lịch), phần lịch sử của T-053.
**Artboard:** `MedicationDetail.dc.html`.

**Files:**
- Create: `src/app/(app)/elder/[id]/medications/[medicationId]/index.tsx`
- Modify: `src/app/(app)/_layout.tsx`, `src/components/icon.tsx`

**Interfaces:**
- Consumes: `getElderProfile`, `getMedication`, `getSchedules`, `getIntakes`, `canEdit` (`src/services/api.ts`); `usePagedList` (`src/hooks/use-paged-list.ts`); `medicationTitle`, `timeText`, `recurrenceText`, `dateRange` (Task 1); `dayMonth`, `timeOf`, `decimal` (`src/utils/format.ts`).
- Produces: route `/elder/[id]/medications/[medicationId]`, params `{ id, medicationId }`. Task 4, 5, 6 thêm nút vào màn này.

- [x] **Bước 1: Icon.** Thêm vào `symbols` trong `src/components/icon.tsx`:
```ts
  add: { ios: 'plus', android: 'add', web: 'add' },
  schedule: { ios: 'clock', android: 'schedule', web: 'schedule' },
```

- [x] **Bước 2: Tiêu đề.** Trong `src/app/(app)/_layout.tsx` thêm (trong `<Stack>`, sau `elder/[id]/invite`):
```tsx
      <Stack.Screen
        name="elder/[id]/medications/[medicationId]/index"
        options={{ ...formHeader, title: 'Chi tiết thuốc' }}
      />
```

- [x] **Bước 3: Màn hình.** Theo khuôn của `src/app/(app)/elder/[id]/index.tsx` (đọc lại khi focus, giữ dữ liệu cũ khi đang tải lại, `ErrorNotice` + `retry`, `Skeleton` khi chưa có gì). Bố cục từ trên xuống, theo artboard:

  1. **Thẻ tên** (card surface, viền `border`, `boxShadow: cardShadow(theme.shadow)`): `ThemedText type="subheading"` = `medicationTitle(medication)`; dòng `caption textSecondary` = `[strength, form, purpose]` nối bằng ` • ` (strength = `${decimal(strengthValue)} ${strengthUnit}` khi có); `StatusPill` theo status: ACTIVE `{ label: 'Đang dùng', tone: 'success' }`, INACTIVE `{ label: 'Tạm ngừng', tone: 'neutral' }`, ARCHIVED `{ label: 'Đã lưu trữ', tone: 'neutral' }`.
  2. **Thông tin** (một card, các `Fact` label caption + value label): "Cách dùng" (`instructions`), "Bác sĩ kê đơn" (`prescribedBy`), "Ghi chú" (`notes`). Dòng rỗng thì ẩn; cả card rỗng thì ẩn.
  3. **Lịch uống**: tiêu đề `cardTitle` "Lịch uống". Lịch lấy `getSchedules(medicationId)`, bỏ `ARCHIVED`. Mỗi lịch là `ListRow` trong `ListCard`: `leading` = giờ `timeText(scheduledTime)` (`label`, `themeColor="primary"`, rộng cố định 52), `title` = `${decimal(doseAmount)} ${doseUnit} • ${recurrenceText(schedule)}`, `subtitle` = `dateRange(schedule)`, `trailing` = `StatusPill 'Tạm ngừng' neutral` khi INACTIVE. Không có lịch: `caption textSecondary` "Chưa có lịch uống. Thuốc chỉ được nhắc sau khi có lịch uống."
  4. **Lịch sử uống**: tiêu đề `cardTitle` "Lịch sử uống".
     ```ts
     const history = usePagedList(medicationId, (page) =>
       getIntakes(medicationId, { page, size: 10, sort: ['scheduledAt,desc'] }),
     );
     ```
     Mỗi liều một `ListRow`: `title` = `${day} • ${timeOf(scheduledAt)}` với `day` = "Hôm nay" khi `dayMonth(scheduledAt) === dayMonth(new Date())`, ngược lại `dayMonth(scheduledAt)`; `subtitle`: TAKEN → `Uống lúc ${timeOf(takenAt)}`, PENDING → "Chưa đến giờ", có `notes` → notes; `trailing` = `StatusPill` theo bảng:
     ```ts
     const INTAKE_PILLS: Record<IntakeStatus, { label: string; tone: PillTone }> = {
       PENDING: { label: 'Sắp tới', tone: 'primary' },
       TAKEN: { label: 'Đã uống', tone: 'success' },
       MISSED: { label: 'Bị lỡ', tone: 'warning' },
       SKIPPED: { label: 'Bỏ qua', tone: 'neutral' },
       CANCELLED: { label: 'Đã hủy', tone: 'neutral' },
     };
     ```
     Trang đầu đang tải: 3 `Skeleton` cao 56. `history.error` → `ErrorNotice message={history.error} onRetry={history.more}`. Còn trang (`!history.done && !history.loading`) → `Button variant="outline" label="Xem thêm" onPress={history.more}`. Rỗng và `done` → caption "Chưa có liều nào."
     Nếu backend trả 400 vì `sort`, bỏ tham số `sort` và ghi vào "Việc cần hỏi backend".
  5. Màn chưa có nút hành động ở task này (Task 4–6 thêm).

  Helper `Block` (tiêu đề + children) và `Fact` copy từ `src/app/(app)/elder/[id]/index.tsx` (hai file, chưa đáng tách component chung). `fallback` của `leave()` ở các màn thuốc là `'/schedule'`.

  State khởi đầu:
  ```ts
  const { id, medicationId } = useLocalSearchParams<{ id: string; medicationId: string }>();
  const focused = useIsFocused();
  const [data, setData] = useState<{
    elder: ElderProfileDetail;
    medication: Medication;
    schedules: MedicationSchedule[];
  }>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  // Read again whenever the screen comes back into view, e.g. after editing a schedule.
  useEffect(() => {
    if (!focused) return;
    Promise.all([getElderProfile(id), getMedication(id, medicationId), getSchedules(medicationId)]).then(
      ([elder, medication, schedules]) => {
        setData({ elder, medication, schedules: schedules.filter((item) => item.status !== 'ARCHIVED') });
        setError(undefined);
      },
      (caught: unknown) => setError(errorMessage(caught)),
    );
  }, [focused, id, medicationId, attempt]);
  ```

- [x] **Bước 4: Kiểm tra**
  - `npx tsc --noEmit && npx expo lint`
  - Playwright (xem `AGENTS.md` mục "Visual verification"): mở thẳng `http://localhost:8081/elder/<id>/medications/<medicationId>` với một thuốc có thật (lấy id qua Swagger hoặc network tab), 390 px, light và dark. Thuốc không có `instructions`/`prescribedBy`/`notes` thì card Thông tin biến mất.

**Commit đề xuất:** `feat(medications): add medication detail screen`

---

### Task 3: Tab Lịch trình — Thuốc đang dùng

**Backlog:** T-040. **Artboard:** `Schedule.dc.html` (bỏ khối "Hôm nay" và thẻ cảnh báo liều lỡ, xem Quyết định 1).

**Files:** Modify `src/app/(app)/(tabs)/schedule.tsx`.

**Interfaces:**
- Consumes: `ElderTab` (đưa vào `elder: ElderProfile` có `currentUserRole`), `SegmentedControl`, `ListCard`/`ListRow`, `EmptyState`, `ErrorNotice`, `Skeleton`; `getMedications`, `getSchedules`; `medicationTitle`, `medicationLine` (Task 1); `weekdayLong`, `dayMonth` (Task 1).
- Produces: component nội bộ `Medications({ elder })` — Task 5 và 6 thêm nút/hàng vào đây.

- [x] **Bước 1: Khung tab.**
```tsx
type Pane = 'medications' | 'appointments';

export default function ScheduleScreen() {
  const [view, setView] = useState<Pane>('medications');

  return (
    <ElderTab>
      {(elder) => (
        <ScrollView contentContainerStyle={[styles.content, { paddingBottom: BottomTabInset + Spacing.four }]}>
          <View>
            <ThemedText type="heading">Lịch trình</ThemedText>
            <ThemedText type="caption" themeColor="textSecondary">
              {`${weekdayLong(new Date())}, ${dayMonth(new Date())}`}
            </ThemedText>
          </View>
          <SegmentedControl<Pane>
            label="Loại lịch"
            options={[
              { value: 'medications', label: 'Thuốc' },
              { value: 'appointments', label: 'Lịch khám' },
            ]}
            value={view}
            onChange={setView}
          />
          {view === 'medications' ? (
            <Medications elder={elder} />
          ) : (
            // E6 (T-060) puts the appointment list here.
            <EmptyState
              icon="calendar-month"
              title="Chưa có lịch khám"
              message={`Lịch khám của ${elder.fullName} sẽ hiện ở đây.`}
            />
          )}
        </ScrollView>
      )}
    </ElderTab>
  );
}
```
`styles.content`: `{ flexGrow: 1, padding: Spacing.three, gap: Spacing.four }`. Đổi người thân ở header thì `ElderTab` remount nội dung, nên `view` nằm ngoài `ElderTab` để giữ segment đang chọn.

- [x] **Bước 2: Danh sách.**
```tsx
function Medications({ elder }: { elder: ElderProfile }) {
  const focused = useIsFocused();
  const [rows, setRows] = useState<{ medication: Medication; line: string }[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  // Read again on focus: a medication may have been added, paused or archived on another screen.
  useEffect(() => {
    if (!focused) return;
    // ponytail: one page of 100 and one schedule request per medication. Move to usePagedList
    // and a schedule summary from the backend if an elder ever takes that many.
    getMedications(elder.id, { status: 'ACTIVE', size: 100, sort: ['name,asc'] })
      .then((page) =>
        Promise.all(
          page.content.map(async (medication) => ({
            medication,
            // A failed summary only shortens the second line.
            line: medicationLine(
              medication,
              await getSchedules(medication.medicationId, 'ACTIVE').catch(() => []),
            ),
          })),
        ),
      )
      .then(
        (found) => {
          setRows(found);
          setError(undefined);
        },
        (caught: unknown) => setError(errorMessage(caught)),
      );
  }, [focused, elder.id, attempt]);
  ...
}
```
Hiển thị:
- `!rows && error` → `ErrorNotice` (retry: `setError(undefined); setAttempt(n + 1)`); `!rows && !error` → 3 `Skeleton` cao 72 trong `View accessible accessibilityLabel="Đang tải thuốc"`.
- `rows.length === 0` → `EmptyState icon="medication" title="Chưa có thuốc" message={`Thêm thuốc ${elder.fullName} đang dùng để được nhắc đúng giờ.`}` (nút action thêm ở Task 5).
- Có thuốc → `ThemedText type="cardTitle" accessibilityRole="header"` "Thuốc đang dùng (n)" + `ListCard` với mỗi thuốc một `ListRow`: `title={medicationTitle(medication)}`, `subtitle={line || undefined}`, `leading` = ô icon 40×40 bo 12 nền `backgroundSelected` với `Icon name="medication" color={theme.primary}`, `trailing` = `Icon name="chevron-right" color={theme.textSecondary}`, `divided={index > 0}`, `onPress` → `router.push({ pathname: '/elder/[id]/medications/[medicationId]', params: { id: elder.id, medicationId: medication.medicationId } })`.

- [x] **Bước 3: Kiểm tra**
  - `npx tsc --noEmit && npx expo lint`
  - Playwright 390 px, light + dark: tab Lịch trình hiện segment, danh sách (hoặc EmptyState khi người thân chưa có thuốc), bấm một hàng mở Chi tiết thuốc; bấm Lịch khám hiện EmptyState; đổi người thân ở header thì danh sách tải lại.

**Commit đề xuất:** `feat(medications): list active medications on the schedule tab`

---

### Task 4: Form lịch uống (thêm, sửa, lưu trữ)

**Backlog:** T-047, T-048, nốt T-046 (bấm lịch để sửa). **Artboard:** `ScheduleForm.dc.html`.

**Files:**
- Create: `src/components/schedule-form.tsx`
- Create: `src/app/(app)/elder/[id]/medications/[medicationId]/schedules/new.tsx`
- Create: `src/app/(app)/elder/[id]/medications/[medicationId]/schedules/[scheduleId].tsx`
- Modify: `src/app/(app)/_layout.tsx`, `src/app/(app)/elder/[id]/medications/[medicationId]/index.tsx`

**Interfaces:**
- Consumes: `scheduleValues`, `validateSchedule`, `scheduleBody`, `scheduleChanges`, `scheduleServerErrors`, `scheduleSentence`, `maskTime`, `WEEKDAYS`, `medicationTitle` (Task 1); `maskDate` (`src/utils/elder-form.ts`, cùng mask dd/MM/yyyy); `createSchedule`, `updateSchedule`, `archiveSchedule`, `getSchedule`, `getMedication`, `getElderProfile`, `canEdit`.
- Produces:
  ```ts
  type ScheduleFormProps = {
    /** Shown in the card at the top: "Vitamin D3 1000 IU", "Viên nang • Lê Thị Lan". */
    title: string;
    subtitle: string;
    /** The schedule being edited. Leave out for a new one. */
    saved?: MedicationSchedule;
    /** Sends the values. Rejecting keeps the form open and shows the reason. */
    onSubmit: (values: ScheduleValues) => Promise<unknown>;
    /** Edit only: shows "Lưu trữ lịch uống" under the save button. */
    onArchive?: () => Promise<unknown>;
  };
  export function ScheduleForm(props: ScheduleFormProps): JSX.Element;
  ```
  Routes `/elder/[id]/medications/[medicationId]/schedules/new` và `/…/schedules/[scheduleId]`.

- [x] **Bước 1: Tiêu đề** trong `src/app/(app)/_layout.tsx`:
```tsx
      <Stack.Screen
        name="elder/[id]/medications/[medicationId]/schedules/new"
        options={{ ...formHeader, title: 'Thêm lịch uống' }}
      />
      <Stack.Screen
        name="elder/[id]/medications/[medicationId]/schedules/[scheduleId]"
        options={{ ...formHeader, title: 'Sửa lịch uống' }}
      />
```

- [x] **Bước 2: `src/components/schedule-form.tsx`** — theo khuôn `src/components/elder-form.tsx` (state `values`/`errors`/`formError`/`saving`, `ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"`, `inputs` ref để focus ô lỗi đầu tiên, `leave()` sau khi lưu). Thứ tự trên màn, theo artboard:
  1. Card đầu: `title` (`cardTitle`) + `subtitle` (`caption textSecondary`).
  2. Hàng 2 ô: "Liều mỗi lần" (`keyboardType="decimal-pad"`, flex 1) + "Đơn vị" (flex 1).
  3. "Giờ uống": `TextField` `keyboardType="number-pad"`, `onChangeText={(text) => change('scheduledTime', maskTime(text))}`, `helper="Theo giờ Việt Nam."`, `icon="schedule"`.
  4. "Lặp lại": `ChoiceChips` với `options={[{ value: 'DAILY', label: 'Hằng ngày' }, { value: 'WEEKLY', label: 'Hằng tuần' }]}`.
  5. Chỉ khi WEEKLY: "Vào các ngày" — `WeekdayPicker` (component nội bộ trong file này): hàng 7 ô bằng nhau (`flexDirection: 'row'`, mỗi ô `flex: 1`, `minHeight: 44`, `gap: Spacing.one`), mỗi ô `Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={day.long}`, chọn → nền `backgroundSelected`, viền `primary`, chữ `primary`, có dấu `Icon name="check" size={14}` trên chữ; chưa chọn → nền `surface`, viền `outline`. Bấm đảo trạng thái ngày. Lỗi `errors.daysOfWeek` hiện bằng `ThemedText type="caption" themeColor="error"` dưới hàng.
  6. Hàng 2 ô: "Bắt đầu" + "Kết thúc" (`placeholder="Không bắt buộc"`), cả hai `keyboardType="number-pad"`, `onChangeText` qua `maskDate`.
  7. Câu tóm tắt: `scheduleSentence(values)` khi không `undefined`, trong khối nền `backgroundSelected` bo `Radius.card`, `ThemedText type="body"`, `accessibilityLiveRegion="polite"`.
  8. `formError` (caption error, `role="alert"`) + `Button label={saving ? 'Đang lưu…' : 'Lưu lịch uống'} loading={saving}`.
  9. Khi có `onArchive`: khối viền trên `border` + `Button variant="danger" label="Lưu trữ lịch uống"` mở `ConfirmDialog` (`title="Lưu trữ lịch uống này?"`, `message="Thuốc sẽ không còn được nhắc theo lịch này."`, `confirmLabel="Lưu trữ"`). Xác nhận → `await onArchive()` → `leave('/schedule')`; lỗi → `error` của dialog = `errorMessage(caught)`.

  `save()`:
  ```ts
  async function save() {
    const found = validateSchedule(values);
    if (Object.keys(found).length > 0) {
      reveal(found);
      return;
    }
    if (saved && Object.keys(scheduleChanges(values, saved)).length === 0) {
      leave('/schedule');
      return;
    }
    setSaving(true);
    setFormError(undefined);
    try {
      await onSubmit(values);
      // The medication detail reads its schedules again when it regains focus.
      leave('/schedule');
    } catch (caught) {
      const rejected = caught instanceof ApiError ? scheduleServerErrors(caught.errors) : {};
      reveal(rejected);
      if (Object.keys(rejected).length === 0) setFormError(errorMessage(caught));
      setSaving(false);
    }
  }
  ```
  `reveal(found)` = `setErrors(found)` + focus ô đầu tiên có lỗi theo thứ tự doseAmount, doseUnit, scheduledTime, startDate, endDate (ngày trong tuần không có ô để focus).

- [x] **Bước 3: `schedules/new.tsx`.** Đọc `getElderProfile(id)` + `getMedication(id, medicationId)` (skeleton + `ErrorNotice` như `edit.tsx`). VIEWER hoặc thuốc ARCHIVED → `<Redirect href={{ pathname: '/elder/[id]/medications/[medicationId]', params: { id, medicationId } }} />`. Rồi:
  ```tsx
  <ScheduleForm
    title={medicationTitle(medication)}
    subtitle={[medication.form, elder.fullName].filter(Boolean).join(' • ')}
    onSubmit={(values) => createSchedule(medicationId, scheduleBody(values))}
  />
  ```

- [x] **Bước 4: `schedules/[scheduleId].tsx`.** Như bước 3, đọc thêm `getSchedule(medicationId, scheduleId)`. Lịch ARCHIVED cũng redirect về chi tiết.
  ```tsx
  <ScheduleForm
    title={medicationTitle(medication)}
    subtitle={[medication.form, elder.fullName].filter(Boolean).join(' • ')}
    saved={schedule}
    onSubmit={(values) => updateSchedule(medicationId, scheduleId, scheduleChanges(values, schedule))}
    onArchive={() => archiveSchedule(medicationId, scheduleId)}
  />
  ```

- [x] **Bước 5: Nối vào Chi tiết thuốc.** Khi `canEdit(elder.currentUserRole) && medication.status !== 'ARCHIVED'`:
  - Bên phải tiêu đề "Lịch uống": `Pressable` (`accessibilityRole="button"`, `hitSlop={8}`, min 44×44) gồm `Icon name="add"` + `ThemedText type="label" themeColor="primary"` "Thêm lịch" → `router.push({ pathname: '/elder/[id]/medications/[medicationId]/schedules/new', params: { id, medicationId } })`.
  - Mỗi `ListRow` lịch có `onPress` → `/…/schedules/[scheduleId]` và `trailing` chevron.
  - Không có quyền: hàng không bấm được, không có "Thêm lịch".

- [x] **Bước 6: Kiểm tra**
  - `npm run check:medication-form && npx tsc --noEmit && npx expo lint`
  - Playwright 390 px light + dark: thêm lịch hằng ngày → quay về chi tiết thấy lịch mới; thêm lịch hằng tuần không chọn ngày → lỗi "Chọn ít nhất một ngày."; ngày kết thúc trước ngày bắt đầu → lỗi dưới ô; sửa xóa ngày kết thúc → chi tiết ghi "Không có ngày kết thúc"; lưu trữ lịch → lịch biến khỏi chi tiết.
  - Ghi lại backend trả `scheduledTime` dạng gì (để chốt BE-03).

**Commit đề xuất:** `feat(medications): add, edit and archive dose schedules`

---

### Task 5: Form thuốc (thêm, sửa)

**Backlog:** T-041, T-042. **Artboard:** `MedicationForm.dc.html`.

**Files:**
- Create: `src/components/medication-form.tsx`
- Create: `src/app/(app)/elder/[id]/medications/new.tsx`
- Create: `src/app/(app)/elder/[id]/medications/[medicationId]/edit.tsx`
- Modify: `src/app/(app)/_layout.tsx`, `src/app/(app)/(tabs)/schedule.tsx`, `src/app/(app)/elder/[id]/medications/[medicationId]/index.tsx`

**Interfaces:**
- Consumes: `medicationValues`, `validateMedication`, `medicationBody`, `medicationServerErrors`, `MEDICATION_FORMS` (Task 1); `createMedication`, `updateMedication`, `getMedication`, `getElderProfile`, `canEdit`; `Avatar`, `TextField`, `ChoiceChips`, `Button`.
- Produces:
  ```ts
  type MedicationFormProps = {
    /** Whose medication it is: the "Cho Lê Thị Lan" card at the top. */
    elderName: string;
    /** The medication being edited. Leave out for a new one. */
    saved?: Medication;
    /** Sends the body and returns the saved medication. Rejecting keeps the form open. */
    onSubmit: (body: Partial<MedicationBody>) => Promise<Medication>;
    /** Runs after a successful save instead of going back, e.g. to open the schedule form. */
    onSaved?: (medication: Medication) => void;
  };
  export function MedicationForm(props: MedicationFormProps): JSX.Element;
  ```
  Route `/elder/[id]/medications/new`, `/elder/[id]/medications/[medicationId]/edit`.

- [x] **Bước 1: Tiêu đề** trong `_layout.tsx`:
```tsx
      <Stack.Screen name="elder/[id]/medications/new" options={{ ...formHeader, title: 'Thêm thuốc' }} />
      <Stack.Screen
        name="elder/[id]/medications/[medicationId]/edit"
        options={{ ...formHeader, title: 'Sửa thuốc' }}
      />
```

- [x] **Bước 2: `src/components/medication-form.tsx`** — khuôn `elder-form.tsx`. Thứ tự theo artboard:
  1. Card "Cho {elderName}": `Avatar name={elderName} size={40}` + `caption textSecondary` "Cho" + `label` tên.
  2. "Tên thuốc (bắt buộc)" `placeholder="Ví dụ: Amlodipine"`, `autoCapitalize="words"`.
  3. Hàng 2 ô: "Hàm lượng" (`placeholder="5"`, `keyboardType="decimal-pad"`) + "Đơn vị" (`placeholder="mg"`, `autoCapitalize="none"`).
  4. "Dạng thuốc": `ChoiceChips` `options` = `MEDICATION_FORMS` + `{ value: 'other', label: 'Khác' }`, `allowClear`. Giá trị chip tính từ `values.form`: rỗng → `''`; nằm trong `MEDICATION_FORMS` → chính nó; khác → `'other'`. State `other` (boolean, khởi đầu `values.form !== '' && !MEDICATION_FORMS.includes(values.form)`). Chọn chip thường → `form = label`, `other = false`; chọn "Khác" → `form = ''`, `other = true`; bỏ chọn → `form = ''`, `other = false`. Khi `other`: `TextField label="Dạng thuốc khác"` sửa `values.form` (tối đa 50).
     `allowClear` luôn bật, cả khi sửa: `form` là text, và `medicationBody` gửi `''` để xóa (khác chip của `elder-form.tsx`).
  5. "Công dụng" `placeholder="Ví dụ: Huyết áp"`.
  6. "Cách dùng" `multiline`, `placeholder="Ví dụ: Uống sau bữa tối"`.
  7. "Bác sĩ kê đơn", 8. "Ghi chú" `multiline`.
  9. `formError` + nút chính: mới → `"Lưu và đặt lịch uống"` kèm caption `micro textSecondary` căn giữa "Thuốc chỉ được nhắc sau khi có lịch uống."; sửa → `"Lưu thay đổi"`. Đang gửi → "Đang lưu…".

  `save()`: `validateMedication(values, saved)` → lỗi thì `reveal`; `medicationBody(values, saved)`; sửa mà body rỗng → `leave('/schedule')`; gửi `onSubmit(body)`; thành công → `onSaved ? onSaved(medication) : leave('/schedule')`; lỗi → map `medicationServerErrors(caught.errors)`, không có field nào thì `formError = errorMessage(caught)`.

- [x] **Bước 3: `medications/new.tsx`.** Đọc `getElderProfile(id)` (skeleton/`ErrorNotice`), VIEWER → `Redirect` về `/schedule`. Rồi:
  ```tsx
  <MedicationForm
    elderName={elder.fullName}
    onSubmit={(body) => createMedication(id, body as MedicationBody)}
    // "Lưu và đặt lịch uống": the form for the first schedule replaces this one, so back goes
    // to where the user started rather than to an empty medication form.
    onSaved={(medication) =>
      router.replace({
        pathname: '/elder/[id]/medications/[medicationId]/schedules/new',
        params: { id, medicationId: medication.medicationId },
      })
    }
  />
  ```

- [x] **Bước 4: `[medicationId]/edit.tsx`.** Đọc `getElderProfile(id)` + `getMedication(id, medicationId)`. VIEWER hoặc ARCHIVED → `Redirect` về chi tiết thuốc. Rồi:
  ```tsx
  <MedicationForm
    elderName={elder.fullName}
    saved={medication}
    onSubmit={(body) => updateMedication(id, medicationId, body)}
  />
  ```

- [x] **Bước 5: Nối nút.**
  - Tab Lịch trình (`Medications`): khi `canEdit(elder.currentUserRole)`, dưới `ListCard` thêm `Button label="Thêm thuốc"` → `router.push({ pathname: '/elder/[id]/medications/new', params: { id: elder.id } })`; `EmptyState` nhận `action={{ label: 'Thêm thuốc', onPress: … }}` cùng điều kiện (VIEWER: không có `action`).
  - Chi tiết thuốc: `Stack.Screen options={{ headerRight }}` với nút "Sửa" giống `src/app/(app)/elder/[id]/index.tsx` (dòng `headerRight`), khi `canEdit && medication.status !== 'ARCHIVED'`, tới `/elder/[id]/medications/[medicationId]/edit`.

- [x] **Bước 6: Kiểm tra**
  - `npm run check:medication-form && npx tsc --noEmit && npx expo lint`
  - Playwright 390 px light + dark: thêm thuốc chỉ có tên → mở thẳng form lịch uống; bấm back từ form lịch về tab (không về form thuốc); tên rỗng → lỗi + focus; hàm lượng "0" → "Tối thiểu 0,01."; chọn "Khác" hiện ô chữ; sửa thuốc đổi công dụng → chi tiết cập nhật; đăng nhập tài khoản VIEWER (nếu có) không thấy "Thêm thuốc"/"Sửa".

**Commit đề xuất:** `feat(medications): add and edit medications`

---

### Task 6: Tạm ngừng, dùng lại, lưu trữ, khôi phục

**Backlog:** T-044, T-045.

**Files:**
- Create: `src/app/(app)/elder/[id]/medications/index.tsx`
- Modify: `src/app/(app)/elder/[id]/medications/[medicationId]/index.tsx`, `src/app/(app)/(tabs)/schedule.tsx`, `src/app/(app)/_layout.tsx`

**Interfaces:**
- Consumes: `updateMedication(id, medicationId, { status })`, `archiveMedication`, `restoreMedication`, `getMedications`; `ConfirmDialog`, `Button`.
- Produces: route `/elder/[id]/medications`.

- [x] **Bước 1: Hành động ở Chi tiết thuốc** (chỉ khi `canEdit`), cuối màn, trong khối viền trên `border` như phần "Lưu trữ hồ sơ" ở `elder/[id]/index.tsx`:

  | `status` | Nút |
  |---|---|
  | ACTIVE | `Button variant="outline" label="Tạm ngừng thuốc"` → `updateMedication(id, medicationId, { status: 'INACTIVE' })`; `Button variant="danger" label="Lưu trữ thuốc"` → `ConfirmDialog` |
  | INACTIVE | `Button label="Dùng lại thuốc"` → `{ status: 'ACTIVE' }`; `Button variant="danger" label="Lưu trữ thuốc"` → `ConfirmDialog` |
  | ARCHIVED | `Button label="Khôi phục thuốc"` → `restoreMedication(id, medicationId)`; caption `micro textSecondary` "Thuốc khôi phục ở trạng thái tạm ngừng; lịch uống cũ không tự chạy lại." |

  - Đổi trạng thái / khôi phục: state `busy`, nút đang bấm đổi nhãn "Đang lưu…" (`loading`), nút còn lại `disabled`. Thành công → `setData({ ...data, medication: updated })` (pill và nút đổi ngay). Lỗi → caption error `role="alert"` trên các nút.
  - `ConfirmDialog`: `title={`Lưu trữ ${medication.name}?`}`, `message="Thuốc sẽ không còn được nhắc. Bạn có thể khôi phục trong mục Thuốc tạm ngừng và đã lưu trữ."`, `confirmLabel="Lưu trữ"`. Xác nhận → `archiveMedication` → đóng dialog → `leave('/schedule')`; lỗi → `error` của dialog.

- [x] **Bước 2: Màn "Thuốc tạm ngừng và đã lưu trữ"** `src/app/(app)/elder/[id]/medications/index.tsx`. Tiêu đề trong `_layout.tsx`:
  ```tsx
      <Stack.Screen
        name="elder/[id]/medications/index"
        options={{ ...formHeader, title: 'Thuốc tạm ngừng và lưu trữ' }}
      />
  ```
  Đọc khi focus: `getMedications(id, { size: 100, sort: ['name,asc'] })` (không lọc status; `ponytail:` một trang như Task 3), tách `INACTIVE` và `ARCHIVED`. Hai nhóm, mỗi nhóm có tiêu đề `cardTitle` ("Tạm ngừng", "Đã lưu trữ") + `ListCard`; nhóm rỗng thì ẩn. Mỗi hàng: `title={medicationTitle(m)}`, `subtitle` = `[form, purpose]` nối ` • `, chevron, bấm → chi tiết thuốc. Cả hai rỗng → `EmptyState icon="medication" title="Không có thuốc nào" message="Thuốc tạm ngừng hoặc đã lưu trữ sẽ hiện ở đây."`. Tải/lỗi như Task 3.

- [x] **Bước 3: Lối vào ở tab.** Trong `Medications` (`schedule.tsx`), khi đã có `rows` (kể cả rỗng), đặt ở cuối — dưới nút "Thêm thuốc", hoặc dưới `EmptyState` khi chưa có thuốc đang dùng (người thân chỉ có thuốc tạm ngừng vẫn phải vào được): một `ListCard` chứa `ListRow title="Thuốc tạm ngừng và đã lưu trữ" trailing={chevron}` → `router.push({ pathname: '/elder/[id]/medications', params: { id: elder.id } })`. Hiện cho mọi vai trò (VIEWER vẫn xem được).

- [x] **Bước 4: Kiểm tra**
  - `npx tsc --noEmit && npx expo lint`
  - Playwright 390 px light + dark: tạm ngừng → pill "Tạm ngừng", quay về tab thuốc biến khỏi "Thuốc đang dùng" và có trong màn mới; dùng lại → quay về danh sách; lưu trữ (xác nhận) → về tab; mở màn mới → nhóm "Đã lưu trữ" → khôi phục → pill "Tạm ngừng".

**Commit đề xuất:** `feat(medications): pause, resume, archive and restore medications`

---

### Task 7: Tài liệu và kiểm tra cuối

**Files:** Modify `docs/backlog.md`, `docs/design/README.md`, `AGENTS.md`.

- [x] **Bước 1:** `docs/backlog.md`: T-040 … T-048 → **Xong**; cập nhật bảng Tổng quan (Xong / Cần làm, story point đã xong +18); BR-21 … BR-24 cột "Trạng thái trong app" → "Đã đáp ứng" (BR-24 ghi "Một phần" nếu BE-03 chưa chốt); bảng "Endpoint và task" các endpoint thuốc và lịch uống → "Đã dùng trong app". Ghi chú T-045: "Xem ở màn Thuốc tạm ngừng và đã lưu trữ".
- [x] **Bước 2:** `docs/design/README.md` bảng "Danh sách màn hình": sửa route `MedicationDetail`, `MedicationForm`, `ScheduleForm` theo Quyết định 8, thêm dòng màn "Thuốc tạm ngừng và đã lưu trữ" (không có artboard), cột trạng thái → "Có".
- [x] **Bước 3:** `AGENTS.md` mục Commands: thêm `npm run check:medication-form` vào danh sách check.
- [x] **Bước 4: Kiểm tra toàn bộ**
  ```bash
  npm run check:api && npm run check:format && npm run check:profile-form && npm run check:elder-form && npm run check:pager && npm run check:medication-form
  npx tsc --noEmit
  npx expo lint
  ```
  Playwright: đi một vòng đủ luồng (tab → thêm thuốc → lịch uống → chi tiết → sửa → tạm ngừng → lưu trữ → khôi phục), 390 px, light và dark, chụp ảnh từng màn so với artboard.

**Commit đề xuất:** `docs(medications): mark E4 done and update screen routes`

---

## Việc cần hỏi backend (ghi lại kết quả khi test)

1. `scheduledTime` trả về `HH:mm` hay `HH:mm:ss`; gửi `HH:mm` có được không (BE-03).
2. PATCH lịch đổi WEEKLY → DAILY kèm `daysOfWeek: []` có xóa ngày cũ không.
3. PATCH thuốc gửi `''` có xóa được `form`, `purpose`, `instructions`, `prescribedBy`, `notes`, `strengthUnit` không.
4. `GET /medication-intakes?sort=scheduledAt,desc` có nhận không.
5. Liều của lịch vừa tạo được sinh khi nào (để biết vì sao lịch sử uống trống ngay sau khi tạo).

## Tự rà soát

- T-040 → Task 3; T-041 → Task 5; T-042 → Task 5; T-043 → Task 2; T-044 → Task 6; T-045 → Task 6; T-046 → Task 2 + 4; T-047 → Task 4; T-048 → Task 4.
- BR-21 (VIEWER chỉ xem) → ràng buộc chung + Task 4/5/6; BR-22 (PATCH không gửi ARCHIVED) → `medicationBody` không bao giờ gửi `status`, lưu trữ dùng `archiveMedication`; BR-23 → Task 6 caption + `restoreMedication`; BR-24 → Task 1 + 4.
- Ngoài phạm vi: khối "Hôm nay" + Đã uống/Bỏ qua (E5, BE-01), tên người xác nhận (T-054), dòng "7 ngày: x/y" (E10), lịch khám (E6).

## Kết quả thực thi (24/10/2026)

- Đã triển khai Task 1–7, đánh dấu các bước đã thực hiện. Các giới hạn kiểm tra được ghi riêng bên dưới.
- Task 1: check medication fail với ERR_MODULE_NOT_FOUND trước khi có util rồi pass; check format fail trước khi có export rồi pass. Check bổ sung đơn vị bắt buộc fail với AssertionError trước khi sửa rồi pass.
- Kiểm tra cuối: check:api → api-request: ok; check:format → format: ok; check:profile-form → profile-form: ok; check:elder-form → elder-form: ok; check:pager → pager: ok; check:medication-form → medication-form: all checks passed. npx tsc --noEmit và npx expo lint đều exit 0.
- Khi theo dõi file mới trên Windows, Expo từng sinh typed routes sai (có thêm /index hoặc ../components); khởi động lại dev server sinh lại đúng. Không sửa tay file type sinh tự động.
- Tái sử dụng API, usePagedList, maskDate, leave, các component form/danh sách/trạng thái/dialog và theme. Không thêm dependency vào dự án. Giữ giới hạn 100 thuốc và N+1 theo quyết định đã chốt, có comment ponytail:.
- Điều chỉnh đã thực hiện: parseAmount từ chối Infinity; “Hôm nay” so sánh cả năm; thêm aria-checked/aria-selected cho picker, ChoiceChips và SegmentedControl vì react-native-web không chuyển accessibilityState thành các thuộc tính ARIA này. Đã xác nhận Playwright nhận checkbox/radio/tab đã chọn.
- Playwright trên backend thật, 390×844, tài khoản OWNER: tạo thuốc chỉ có tên; lỗi tên rỗng và focus; hàm lượng 0 bị chặn; chip Khác hiện/ẩn; Back từ form lịch đầu tiên về tab; cập nhật công dụng; xóa các trường text; lỗi đơn vị bắt buộc và focus (theo Quyết định 11).
- Lịch uống: tạo DAILY và WEEKLY (kể cả thuốc INACTIVE); liều 0,5; mask 2000 → 20:00; WEEKLY thiếu ngày và ngày kết thúc trước ngày bắt đầu có lỗi; sửa thành WEEKLY rồi DAILY; clearEndDate xóa ngày kết thúc; lưu trữ có xác nhận và lịch biến khỏi chi tiết.
- Trạng thái thuốc: tạm ngừng → biến khỏi tab, có trong nhóm Tạm ngừng; dùng lại → trở về tab; lưu trữ có xác nhận → nhóm Đã lưu trữ; thuốc ARCHIVED không có Sửa/Thêm lịch; khôi phục → INACTIVE. Đã lưu trữ lại thuốc Kiểm thử E4 24-10 sau khi kết thúc. Lịch kiểm thử bắt đầu 01/01/2030, không có liều hiện tại.
- Ảnh đã xem và so bố cục với artboard: .playwright-cli/medication-form-{light,dark}.png, schedule-form-{light,dark}.png, medication-detail-{light,dark}.png, schedule-tab-{light,dark}.png, inactive-medications-{light,dark}.png, archived-medications-{light,dark}.png. Thư mục này bị gitignore.
- Giới hạn: chưa kiểm tra native; phiên chỉ có một hồ sơ OWNER nên chưa kiểm tra VIEWER, EDITOR hoặc đổi người thân; chưa có intake để thử lịch sử có dữ liệu/Xem thêm. Trạng thái lịch sử rỗng và GET có sort đã kiểm tra.
- Console có cảnh báo COOP của popup Keycloak và các 401 đã được luồng refresh hiện có xử lý thành công; 400 thiếu đơn vị là lỗi chủ động tái hiện trước khi thêm validation. Không thay đổi auth trong task này.
- Giữ nguyên các thay đổi AGENTS.md/CLAUDE.md đã có trước lượt làm này; chỉ bổ sung lệnh check medication vào AGENTS.md. Không commit/push.

### Kết quả các câu hỏi backend

1. POST/GET/PATCH lịch đều nhận/trả HH:mm (08:00 và 20:00), đã quan sát 201/200. BE-03 vẫn mở vì Swagger chưa ghi format và còn phần mã lỗi thành viên.
2. PATCH WEEKLY → DAILY gửi daysOfWeek: [] trả 200; đọc lại daysOfWeek là [].
3. PATCH chuỗi rỗng xóa form, purpose, instructions, prescribedBy, notes: trả 200, đọc lại null. strengthUnit không được xóa nếu đang có strengthValue: 400 MEDICATION_STRENGTH_UNIT_REQUIRED, errors rỗng. Người dùng đã đồng ý bổ sung validation theo Quyết định 11; cần backend bổ sung ràng buộc vào Swagger. Chưa kiểm tra xóa riêng strengthUnit khi không có strengthValue.
4. GET /medication-intakes?medicationId=…&page=0&size=10&sort=scheduledAt,desc trả 200, không cần bỏ sort.
5. Lịch bắt đầu năm 2030 chưa có intake khi đọc ngay sau tạo. Chưa đủ dữ liệu để kết luận thời điểm backend sinh liều.

### Commit đề xuất

- Code, scripts và package.json (các đường dẫn trong Bản đồ file): feat(medications): add medication and dose schedule management
- docs/backlog.md, docs/design/README.md, plan này và riêng dòng check mới trong AGENTS.md: docs(medications): record E4 delivery and backend verification
