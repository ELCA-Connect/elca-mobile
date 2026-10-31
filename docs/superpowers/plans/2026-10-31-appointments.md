# E6 Lịch khám: kế hoạch

> **Cho agent thực thi:** đọc `AGENTS.md` (mục "Working from a plan"), plan này và mọi file trong "Bản đồ file" trước khi sửa. Làm **từng task theo thứ tự**, đánh dấu `- [ ]` → `- [x]`. Hết mỗi task: chạy phần "Kiểm tra", **dừng** và báo (đã đổi gì, kết quả lệnh, chưa kiểm tra được gì, commit message đề xuất). Không tự `git commit` / `git push`. Nói chuyện với người dùng bằng tiếng Việt.
>
> REQUIRED SUB-SKILL: superpowers:subagent-driven-development (khuyên dùng) hoặc superpowers:executing-plans.

**Mục tiêu:** segment "Lịch khám" của tab Lịch trình liệt kê lịch khám của người thân theo trạng thái; có màn Chi tiết lịch khám (nhắc lịch, Đánh dấu đã khám, Hủy lịch khám) và form Thêm / Sửa lịch khám kèm chọn mốc nhắc trước.

**Kiến trúc:** mọi hàm API đã có trong `src/services/api.ts` (`getAppointments`, `getAppointment`, `createAppointment`, `updateAppointment`, `completeAppointment`, `cancelAppointment`, `getReminders`, `replaceReminders`, `cancelReminders`), **không thêm hàm API**. Quy tắc thuần (chữ trên thẻ, dòng nhắc lịch, kiểm tra form, dựng body, quyết định PUT/DELETE nhắc lịch) nằm trong file mới `src/utils/appointments.ts` có check Node. Danh sách là component `AppointmentPane` gắn vào `schedule.tsx`; chi tiết và form là route mới dưới `src/app/(app)/elder/[id]/appointments/`.

**Tech stack:** Expo SDK 58 (`expo ~58.0.21`), React Native 0.88.1, React 19.3 (React Compiler bật), Expo Router typed routes, TypeScript strict. Đối chiếu docs SDK 58 trước khi dùng API Expo / React Native.

**Spec (nguồn yêu cầu):**
- `docs/ELCA_Frontend_Medication_Appointment_Notification_Guide.docx`: mục 9 (Medical Appointment API), 10 (Appointment Reminder API), 13 (refresh dữ liệu), 14 (thời gian, múi giờ), 15 (kịch bản Appointment, Reminder).
- `docs/design/README.md`: "Lịch trình: Lịch khám (`Appointments`)", "Chi tiết lịch khám, Thêm lịch khám", "Trạng thái chung", "Trợ năng".
- Artboard: `docs/design/artboards/Appointments.dc.html`, `AppointmentDetail.dc.html`, `AppointmentForm.dc.html`.
- Swagger: `docs/design/api/openapi-2026-10-30.json` (`MedicalAppointmentCreationRequest`, `MedicalAppointmentUpdateRequest`, `MedicalAppointmentCancelRequest`, `AppointmentReminderReplaceRequest`).

## Ràng buộc chung

- Màu, cỡ, bo góc chỉ lấy từ `useTheme()` và `src/constants/theme.ts`; không hex, không số lẻ mới. Mọi màn chạy được cả light và dark.
- Đang tải là `Skeleton`, không spinner. Lỗi tải là `ErrorNotice` + "Thử lại". Trống là `EmptyState`.
- VIEWER không thấy nút Thêm, Sửa, Đổi, Đánh dấu đã khám, Hủy lịch khám (ẩn, không khóa). Dùng `canEdit(role)`; route sửa mà VIEWER mở thì chuyển về Chi tiết.
- Hỏi trước bằng `ConfirmDialog` (không `Alert.alert`). Vùng chạm ≥ 44 px. Chip chọn một là `radio`, chip chọn nhiều là `checkbox`, có `accessibilityState.checked` và dấu tích.
- Màu `emergency` không dùng ở đây. Lịch đã qua giờ mà chưa đánh dấu dùng `warning`.
- Lexend, chữ trên màn tiếng Việt có dấu; code và comment tiếng Anh.
- Không thêm dependency. Ngày nhập bằng ô chữ có mặt nạ như form lịch uống (`maskDate`, `maskTime`), không thêm date picker.
- File thuần `src/utils/appointments.ts` không import React Native, không import `@/` lúc chạy (chỉ `import type`), không import file `.ts` khác.
- Sau khi thêm route, chạy dev server một lần để Expo sinh lại `.expo/types/router.d.ts` trước `tsc`.

## Quyết định đã chốt (đổi được trước khi bắt đầu)

1. **Route lồng dưới người thân:** `elder/[id]/appointments/new`, `elder/[id]/appointments/[appointmentId]/index`, `elder/[id]/appointments/[appointmentId]/edit`. README gợi ý `appointments/[appointmentId].tsx` ở gốc, nhưng màn cần `currentUserRole` của người thân (`getElderProfile(id)`) và Thuốc đã lồng như vậy. Task 5 sửa bảng route trong README.
2. **Giờ khám:** nhập và hiện theo **đồng hồ thiết bị**, giống liều thuốc (`timeOf`, `DateBlock`). `appointmentAt` gửi là instant ISO từ `new Date(năm, tháng, ngày, giờ, phút)`, `zoneId` luôn `Asia/Ho_Chi_Minh`. ponytail: người dùng ở nước ngoài thấy giờ máy chứ không phải giờ theo `zoneId`; đổi sang `Intl` với `timeZone` khi cần.
3. **Loại khám** lưu mã: `FIRST_VISIT` Khám mới, `FOLLOW_UP` Tái khám, `LAB_TEST` Xét nghiệm, `OTHER` Khác (tài liệu backend nói frontend tự quản option, ví dụ `FOLLOW_UP`). Chuỗi khác mã thì hiện nguyên văn và vẫn chọn lại được trong form. Không có ô nhập "Khác" vì artboard không có.
4. **Mặc định form mới:** ngày trống, giờ `08:00`, thời gian dự kiến 1 giờ (60), nhắc trước 1 ngày + 1 giờ (`[1440, 60]`), đúng các chip đang chọn trong artboard.
5. **"Sắp tới"** = mọi lịch `SCHEDULED`, `sort=appointmentAt,asc`, **không** gửi `from`/`to` (Task 0 xác nhận). Lịch đã qua giờ mà chưa đánh dấu vẫn ở trên cùng, có pill cam "Chưa đánh dấu đã khám", để người nhà còn bấm "Đánh dấu đã khám". Thẻ đầy đủ (nơi khám, ghi chú, nhắc trước) chỉ cho lịch đầu tiên **chưa tới giờ**; chỉ lịch đó đọc `getReminders` (thêm đúng một request). "Đã khám" / "Đã hủy" = `COMPLETED` / `CANCELLED`, `appointmentAt,desc`. Trang 20, nút "Xem thêm".
6. **Lưu nhắc lịch** sau khi `POST` / `PATCH` lịch khám thành công: `reminderPlan(chọn, đang có, đổi giờ)` → `keep` (không gọi), `replace` (`PUT` đủ danh sách), `clear` (`DELETE`, vì tài liệu backend nói danh sách PUT không được rỗng). Tạo xong mà nhắc lịch lỗi → vẫn mở Chi tiết, có dòng báo; sửa xong mà nhắc lịch lỗi → ở lại form, báo lỗi, bấm Lưu lần nữa thử lại (PATCH lặp lại cùng giá trị là vô hại).
7. **Đánh dấu đã khám** hỏi trước bằng `ConfirmDialog` nút `primary` (không hoàn tác được trong app). **Hủy lịch khám** hỏi trước, nút `danger`, có ô "Lý do hủy" (không bắt buộc, tối đa 500). `ConfirmDialog` thêm prop `cancelLabel` để hộp thoại hủy lịch không có hai nút "Hủy" và "Hủy lịch"; nút đóng đọc "Giữ lịch".
8. **Chỉ sửa được lịch `SCHEDULED`** (tài liệu backend mục 9.2). Route sửa mở cho lịch khác hoặc cho VIEWER thì `Redirect` về Chi tiết.
9. **Segment trong URL:** `schedule.tsx` đọc `view` từ `useLocalSearchParams`, đổi segment bằng `router.setParams`. Nhờ vậy nút tắt "Lịch khám" ở Chi tiết hồ sơ mở đúng segment.
10. **Ngoài phạm vi E6:** số đếm "Lịch khám (2)" trên segment (cần đọc thêm khi đang ở Thuốc), khối "Lịch khám sắp tới" ở Trang chủ (E9), mở Chi tiết lịch khám từ thông báo (epic Thông báo; payload có `appointmentId` và `elderProfileId` nên route lồng vẫn mở được).
11. API lịch khám không có `version`. 409 khi lưu form → câu "Lịch khám vừa được cập nhật. Quay lại rồi mở lại để sửa trên bản mới nhất."

## Bản đồ file

| File | Việc | Task |
|---|---|---|
| `src/utils/appointments.ts` | **Mới.** Chữ trên thẻ, dòng nhắc lịch, quy tắc form, `reminderPlan` | 1 |
| `scripts/check-appointments.mjs` | **Mới.** Check thuần | 1 |
| `package.json`, `AGENTS.md` | Script và dòng lệnh `check:appointments` | 1 |
| `src/components/choice-chips.tsx` | Prop `labelHidden` cho `ChoiceChips`; component `CheckChips` (chọn nhiều) | 2, 4 |
| `src/components/icon.tsx` | Icon `notifications`, `notes` | 2 |
| `src/components/appointment-pane.tsx` | **Mới.** Segment Lịch khám: chip trạng thái, thẻ, phân trang | 2, 3, 4 |
| `src/app/(app)/(tabs)/schedule.tsx` | Gắn `AppointmentPane`, segment đọc từ URL | 2 |
| `src/app/(app)/elder/[id]/index.tsx` | Nút tắt Thuốc / Lịch khám mở đúng segment | 2 |
| `src/components/confirm-dialog.tsx` | Prop `cancelLabel` | 3 |
| `src/app/(app)/elder/[id]/appointments/[appointmentId]/index.tsx` | **Mới.** Chi tiết lịch khám | 3, 4 |
| `src/app/(app)/_layout.tsx` | Tiêu đề 3 route mới | 3, 4 |
| `src/components/appointment-form.tsx` | **Mới.** Form thêm / sửa | 4 |
| `src/app/(app)/elder/[id]/appointments/new.tsx` | **Mới.** Thêm lịch khám | 4 |
| `src/app/(app)/elder/[id]/appointments/[appointmentId]/edit.tsx` | **Mới.** Sửa lịch khám | 4 |
| `docs/design/README.md`, `AGENTS.md`, plan này | Trạng thái màn, hành vi backend đo được, kết quả | 5 |

---

### Task 0: Đo backend (không viết code)

**Mục đích:** trả lời những gì Swagger và tài liệu chưa nói, trước khi code. Cần phiên đăng nhập thật: `npm run web`, `playwright-cli open http://localhost:8081 --headed`, **nhờ người dùng tự đăng nhập Keycloak**. Gọi API như Task 0 của E5 (hàm API của app hoặc `fetch` trong console với access token của phiên; không in token ra báo cáo). Ghi HTTP status, `code` và `errors[]` của mỗi lần gọi.

- [x] **Bước 1:** Trong app, tạo người thân **"Test lịch khám"**. Mọi lịch khám kiểm thử chỉ tạo trên hồ sơ này (API không có xóa lịch khám, chỉ hủy).
- [x] **Bước 2:** `POST /appointments?elderProfileId=` với đủ field (giờ = ngày mai 09:00 giờ máy, `zoneId: "Asia/Ho_Chi_Minh"`, `estimatedDurationMinutes: 60`, `facilityPhone: "0901234567"`). Ghi response: `appointmentAt` có giữ giây không, `zoneId`, `status`.
- [x] **Bước 3:** Các lần tạo bị từ chối: `appointmentAt` đã qua (1 giờ trước); `facilityPhone: "12ab"`; `title: "   "`. Ghi status, `code`, có `errors[].field` không (field nào).
- [x] **Bước 4:** Nhắc lịch trên lịch ở Bước 2: `PUT …/reminders` `{"offsetMinutes":[1440,60]}` → ghi `status`, `remindAt`. `PUT` với `[10080]` (mốc đã qua vì lịch còn chưa tới 1 tuần) → 400 hay trả về `CANCELLED`? `PUT` với `[]` → 200 (xóa hết) hay 400? `DELETE …/reminders` → status, rồi `GET …/reminders` xem trạng thái.
- [ ] **Bước 5:** Đặt lại `[1440, 60]`, rồi `PATCH` lịch đổi `appointmentAt` sang ngày kia 09:00. `GET …/reminders`: `remindAt` của PENDING có tự dời theo không, hay vẫn mốc cũ? (Quyết định 6 đang gửi lại PUT khi đổi giờ; nếu backend tự dời thì vẫn giữ, ghi lại.)
- [ ] **Bước 6:** `PATCH` xóa field: `{"notes": ""}` và `{"facilityPhone": ""}` → 200 và field thành rỗng/null, hay 400? `{"clearEstimatedDuration": true}` → `estimatedDurationMinutes: null`?
- [x] **Bước 7:** `GET /appointments?elderProfileId=&status=SCHEDULED&sort=appointmentAt,asc&size=20` **không** `from`/`to` → 200? Thứ tự đúng? Thêm `status=COMPLETED` và `sort=appointmentAt,desc`.
- [ ] **Bước 8:** Tạo lịch thứ hai (sau 7 ngày, 14:30). `PATCH …/complete` không body → status (có `MALFORMED_JSON` như `taken` không?). Gọi `complete` lần nữa, `cancel` trên lịch đã COMPLETED, `PATCH` sửa title trên lịch COMPLETED, `PUT …/reminders` trên lịch COMPLETED → ghi status và `code` từng cái.
- [ ] **Bước 9:** Tạo lịch thứ ba, `PATCH …/cancel` với `{}` và (lịch thứ tư) với `{"cancellationReason":"Kiểm thử"}` → 200? `GET …/reminders` sau khi hủy: PENDING thành CANCELLED?
- [ ] **Bước 10:** Để lại trên hồ sơ kiểm thử bộ dữ liệu cho Task 2–4: lịch A (Bước 2, đặt lại `[1440, 60]`), lịch B sau 7 ngày (chỉ `title`, `facilityName`, `specialty`), C COMPLETED, D CANCELLED có lý do, E tên 150 ký tự + ghi chú dài. Không tạo được lịch SCHEDULED đã qua giờ qua API; trạng thái đó chỉ kiểm bằng fixture.
- [x] **Bước 11:** Ghi mục **"Kết quả Task 0"** cuối file: đủ 10 bước, và các quyết định kéo theo:
  - Mã lỗi "lịch không còn SCHEDULED" (Bước 8) → Task 3 dùng làm `NOT_SCHEDULED`. Nếu không có mã riêng, ghi rõ để Task 3 bỏ nhánh đó.
  - Mã/field lỗi giờ đã qua (Bước 3) → Task 4 đưa lỗi đó về ô Ngày.
  - `facilityPhone: ""` bị từ chối (Bước 6) → Task 1 làm theo ghi chú ở Bước 3 của Task 1.
  - `PUT []` (Bước 4) chỉ ghi lại; vẫn dùng `DELETE` cho tập rỗng như Quyết định 6.

**Kiểm tra:** mục "Kết quả Task 0" có đủ các bước. Không đổi code. **Dừng và báo.**

---

### Task 1: Quy tắc thuần cho lịch khám

**Files:**
- Create: `src/utils/appointments.ts`, `scripts/check-appointments.mjs`
- Modify: `package.json`, `AGENTS.md`

**Interfaces (Produces):**
```ts
export const ZONE_ID: 'Asia/Ho_Chi_Minh';
export const APPOINTMENT_TYPES: { value: string; label: string }[]; // 4 quick picks
export const DURATIONS: { value: string; label: string }[];        // '30' '60' '120' '240'
export const REMINDER_OFFSETS: number[];                           // [10080, 1440, 180, 60, 30]
export const DEFAULT_REMINDERS: number[];                          // [1440, 60]
export function typeLabel(type: string | null): string | undefined;
export function dayText(dateTime: string, now?: Date): string;      // 'Hôm nay' | 'Ngày mai' | 'Hôm qua' | 'Sau n ngày' | 'dd/MM/yyyy'
export function timeRange(a: Pick<Appointment, 'appointmentAt' | 'estimatedDurationMinutes'>): string;
export function whenText(a: Pick<Appointment, 'appointmentAt' | 'estimatedDurationMinutes'>, now?: Date): string;
export function doctorLine(a: Pick<Appointment, 'doctorName' | 'specialty'>): string | undefined;
export function placeLine(a: Pick<Appointment, 'facilityName' | 'doctorName' | 'specialty'>): string | undefined;
export function addressLine(a: Pick<Appointment, 'facilityName' | 'facilityAddress'>): string | undefined;
export function statusPill(a: Pick<Appointment, 'status' | 'appointmentAt'>, now?: Date): { label: string; tone: PillTone };
export function offsetText(minutes: number): string;
export function configuredOffsets(reminders: AppointmentReminder[]): number[]; // longest first, CANCELLED left out
export function reminderRow(r: AppointmentReminder, now?: Date): { title: string; detail: string } | undefined;
export function reminderPlan(next: number[], current: number[], moved: boolean): 'keep' | 'replace' | 'clear';
export type AppointmentKey = 'title' | 'appointmentType' | 'date' | 'time' | 'duration' | 'doctorName'
  | 'specialty' | 'facilityName' | 'facilityAddress' | 'facilityPhone' | 'reason' | 'notes';
export type AppointmentValues = Record<AppointmentKey, string> & { reminders: number[] };
export type AppointmentErrors = Partial<Record<AppointmentKey, string>>;
export type AppointmentUpdate = Partial<AppointmentBody> & { clearEstimatedDuration?: boolean };
export function appointmentValues(saved?: Appointment, offsets?: number[]): AppointmentValues;
export function appointmentInstant(v: Pick<AppointmentValues, 'date' | 'time'>): string | undefined;
export function isMoved(v: Pick<AppointmentValues, 'date' | 'time'>, saved: Pick<Appointment, 'appointmentAt'>): boolean;
export function validateAppointment(v: AppointmentValues, saved?: Appointment, now?: Date): AppointmentErrors;
export function appointmentBody(v: AppointmentValues): AppointmentBody;
export function appointmentChanges(v: AppointmentValues, saved: Appointment): AppointmentUpdate;
export function appointmentServerErrors(errors: { field: string; message: string }[]): AppointmentErrors;
```

- [x] **Bước 1: Viết check trước** — tạo `scripts/check-appointments.mjs`:

```js
import assert from 'node:assert/strict';

import {
  addressLine,
  APPOINTMENT_TYPES,
  appointmentBody,
  appointmentChanges,
  appointmentInstant,
  appointmentServerErrors,
  appointmentValues,
  configuredOffsets,
  dayText,
  DEFAULT_REMINDERS,
  doctorLine,
  isMoved,
  offsetText,
  placeLine,
  REMINDER_OFFSETS,
  reminderPlan,
  reminderRow,
  statusPill,
  timeRange,
  typeLabel,
  validateAppointment,
  whenText,
} from '../src/utils/appointments.ts';

// Local times, so the checks pass in any time zone. Friday 23/10/2026, 10:00.
const now = new Date(2026, 9, 23, 10, 0);
const at = (day, hours, minutes = 0, month = 9) =>
  new Date(2026, month, day, hours, minutes).toISOString();
const appointment = (extra = {}) => ({
  appointmentId: 'a1',
  elderProfileId: 'e1',
  createdByUserId: 'u1',
  title: 'Khám tim mạch định kỳ',
  appointmentType: 'FOLLOW_UP',
  reason: null,
  doctorName: 'BS. Lê Hoàng Mai',
  specialty: 'Tim mạch',
  facilityName: 'BV Đại học Y Dược TP.HCM',
  facilityAddress: '215 Hồng Bàng, Q.5',
  facilityPhone: null,
  appointmentAt: at(24, 9),
  zoneId: 'Asia/Ho_Chi_Minh',
  estimatedDurationMinutes: 60,
  notes: null,
  status: 'SCHEDULED',
  completedAt: null,
  cancelledAt: null,
  cancellationReason: null,
  createdAt: at(20, 8),
  updatedAt: at(20, 8),
  ...extra,
});

// The day in words.
assert.equal(dayText(at(23, 18), now), 'Hôm nay');
assert.equal(dayText(at(24, 0, 30), now), 'Ngày mai');
assert.equal(dayText(at(22, 23), now), 'Hôm qua');
assert.equal(dayText(at(30, 14, 30), now), 'Sau 7 ngày');
assert.equal(dayText(at(22, 9, 0, 10), now), 'Sau 30 ngày');
assert.equal(dayText(at(23, 9, 0, 10), now), '23/11/2026');
assert.equal(dayText(at(20, 9), now), '20/10/2026');

// The time line of a card.
assert.equal(timeRange(appointment()), '09:00 - 10:00');
assert.equal(timeRange(appointment({ estimatedDurationMinutes: null })), '09:00');
assert.equal(timeRange(appointment({ appointmentAt: at(24, 23, 30) })), '23:30 - 00:30');
assert.equal(whenText(appointment(), now), 'Ngày mai • 09:00 - 10:00');
assert.equal(whenText(appointment({ appointmentAt: at(30, 14, 30), estimatedDurationMinutes: null }), now), 'Sau 7 ngày • 14:30');

// Who and where.
assert.equal(doctorLine(appointment()), 'BS. Lê Hoàng Mai • Tim mạch');
assert.equal(doctorLine(appointment({ doctorName: null, specialty: null })), undefined);
assert.equal(placeLine(appointment()), 'BV Đại học Y Dược TP.HCM • Tim mạch');
assert.equal(placeLine(appointment({ facilityName: null })), 'BS. Lê Hoàng Mai • Tim mạch');
assert.equal(addressLine(appointment()), 'BV Đại học Y Dược TP.HCM, 215 Hồng Bàng, Q.5');
assert.equal(addressLine(appointment({ facilityName: null, facilityAddress: null })), undefined);

assert.equal(APPOINTMENT_TYPES.length, 4);
assert.equal(typeLabel('FOLLOW_UP'), 'Tái khám');
assert.equal(typeLabel('Khám sức khỏe'), 'Khám sức khỏe');
assert.equal(typeLabel(null), undefined);

// The status pill.
assert.deepEqual(statusPill(appointment(), now), { label: 'Sắp tới • Ngày mai', tone: 'primary' });
assert.deepEqual(statusPill(appointment({ appointmentAt: at(22, 9) }), now), {
  label: 'Chưa đánh dấu đã khám',
  tone: 'warning',
});
assert.deepEqual(statusPill(appointment({ status: 'COMPLETED' }), now), { label: 'Đã khám', tone: 'success' });
assert.deepEqual(statusPill(appointment({ status: 'CANCELLED' }), now), { label: 'Đã hủy', tone: 'neutral' });

// Reminders.
assert.deepEqual(REMINDER_OFFSETS.map(offsetText), ['1 tuần', '1 ngày', '3 giờ', '1 giờ', '30 phút']);
assert.equal(offsetText(45), '45 phút');
assert.equal(offsetText(2880), '2 ngày');

const reminder = (offsetMinutes, status, remindAt, triggeredAt = null) => ({
  reminderId: `r-${offsetMinutes}-${status}`,
  appointmentId: 'a1',
  offsetMinutes,
  remindAt,
  status,
  triggeredAt,
  cancelledAt: null,
  createdAt: at(20, 8),
  updatedAt: at(20, 8),
});
const reminders = [
  reminder(60, 'PENDING', at(24, 8)),
  reminder(1440, 'TRIGGERED', at(23, 9), at(23, 9)),
  reminder(30, 'CANCELLED', at(24, 8, 30)),
  reminder(1440, 'CANCELLED', at(22, 9)),
];
assert.deepEqual(configuredOffsets(reminders), [1440, 60]);
assert.deepEqual(configuredOffsets([]), []);
assert.deepEqual(reminderRow(reminders[0], now), { title: 'Trước 1 giờ', detail: 'Sẽ gửi lúc 08:00 ngày mai' });
assert.deepEqual(reminderRow(reminders[1], now), { title: 'Trước 1 ngày', detail: 'Đã gửi lúc 09:00 hôm nay' });
assert.equal(reminderRow(reminders[2], now), undefined);
assert.equal(reminderRow(reminder(10080, 'PENDING', at(2, 9, 0, 10)), now).detail, 'Sẽ gửi lúc 09:00 ngày 02/11');

// What to do with the reminders after saving.
assert.equal(reminderPlan([1440, 60], [60, 1440], false), 'keep');
assert.equal(reminderPlan([1440, 60], [60, 1440], true), 'replace');
assert.equal(reminderPlan([60], [60, 1440], false), 'replace');
assert.equal(reminderPlan([30], [], false), 'replace');
assert.equal(reminderPlan([], [60], false), 'clear');
assert.equal(reminderPlan([], [], true), 'keep');

// Form values.
const fresh = appointmentValues();
assert.equal(fresh.date, '');
assert.equal(fresh.time, '08:00');
assert.equal(fresh.duration, '60');
assert.deepEqual(fresh.reminders, DEFAULT_REMINDERS);
const savedValues = appointmentValues(appointment(), [1440, 60]);
assert.equal(savedValues.date, '24/10/2026');
assert.equal(savedValues.time, '09:00');
assert.equal(savedValues.duration, '60');
assert.equal(savedValues.appointmentType, 'FOLLOW_UP');
assert.equal(savedValues.reason, '');
assert.equal(appointmentValues(appointment({ estimatedDurationMinutes: null }), []).duration, '');

// Date and time to an instant.
assert.equal(appointmentInstant({ date: '24/10/2026', time: '09:00' }), at(24, 9));
assert.equal(appointmentInstant({ date: '31/02/2026', time: '09:00' }), undefined);
assert.equal(appointmentInstant({ date: '24/10/2026', time: '24:00' }), undefined);
assert.equal(appointmentInstant({ date: '24/10/26', time: '09:00' }), undefined);

// Validation.
const filled = { ...fresh, title: ' Khám mắt ', date: '24/10/2026', time: '09:00' };
assert.deepEqual(validateAppointment(filled, undefined, now), {});
assert.deepEqual(validateAppointment({ ...fresh, title: '  ' }, undefined, now), {
  title: 'Nhập tên lịch khám.',
  date: 'Nhập ngày khám.',
});
assert.equal(validateAppointment({ ...filled, date: '31/02/2026' }, undefined, now).date, 'Ngày chưa đúng. Ví dụ: 24/10/2026.');
assert.equal(validateAppointment({ ...filled, time: '9h' }, undefined, now).time, 'Giờ chưa đúng. Ví dụ: 09:00.');
assert.equal(
  validateAppointment({ ...filled, date: '23/10/2026', time: '09:30' }, undefined, now).date,
  'Chọn ngày giờ sau thời điểm hiện tại.',
);
// A past appointment can still be edited while its time is left alone.
const past = appointment({ appointmentAt: at(22, 9) });
assert.deepEqual(validateAppointment(appointmentValues(past, []), past, now), {});
assert.equal(validateAppointment({ ...filled, title: 'x'.repeat(151) }, undefined, now).title, 'Tối đa 150 ký tự.');
assert.equal(validateAppointment({ ...filled, notes: 'x'.repeat(2001) }, undefined, now).notes, 'Tối đa 2000 ký tự.');
assert.equal(
  validateAppointment({ ...filled, facilityPhone: '0901 234' }, undefined, now).facilityPhone,
  'Số điện thoại gồm 8 đến 15 chữ số.',
);
assert.deepEqual(validateAppointment({ ...filled, facilityPhone: '090 123 4567' }, undefined, now), {});

// The creation body.
assert.deepEqual(appointmentBody({ ...filled, appointmentType: 'FOLLOW_UP', facilityPhone: '090 123 4567' }), {
  title: 'Khám mắt',
  appointmentType: 'FOLLOW_UP',
  facilityPhone: '0901234567',
  appointmentAt: at(24, 9),
  zoneId: 'Asia/Ho_Chi_Minh',
  estimatedDurationMinutes: 60,
});
assert.equal(appointmentBody({ ...filled, duration: '' }).estimatedDurationMinutes, undefined);

// The PATCH body: only what changed.
const saved = appointment();
assert.deepEqual(appointmentChanges(appointmentValues(saved, []), saved), {});
assert.deepEqual(
  appointmentChanges(
    { ...appointmentValues(saved, []), time: '10:00', duration: '', notes: 'Mang sổ khám', specialty: '' },
    saved,
  ),
  { appointmentAt: at(24, 10), clearEstimatedDuration: true, notes: 'Mang sổ khám', specialty: '' },
);
assert.equal(appointmentChanges({ ...appointmentValues(saved, []), duration: '120' }, saved).estimatedDurationMinutes, 120);
// Seconds kept by the backend are not a move.
const withSeconds = appointment({ appointmentAt: new Date(2026, 9, 24, 9, 0, 30).toISOString() });
assert.deepEqual(appointmentChanges(appointmentValues(withSeconds, []), withSeconds), {});
assert.equal(isMoved(appointmentValues(withSeconds, []), withSeconds), false);
assert.equal(isMoved({ date: '25/10/2026', time: '09:00' }, saved), true);
assert.equal(isMoved({ date: '', time: '09:00' }, saved), false);

// The backend's field errors.
assert.deepEqual(
  appointmentServerErrors([
    { field: 'appointmentAt', message: 'must be a future date' },
    { field: 'estimatedDurationMinutes', message: 'must be at least 5' },
    { field: 'facilityPhone', message: 'invalid' },
    { field: 'zoneId', message: 'not on the form' },
  ]),
  { date: 'must be a future date', duration: 'must be at least 5', facilityPhone: 'invalid' },
);

console.log('appointments: all checks passed');
```

- [x] **Bước 2: Chạy, xác nhận fail.** Thêm vào `package.json` → `scripts`, sau `check:avatar`:
```json
"check:appointments": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-appointments.mjs"
```
(nhớ dấu phẩy sau dòng `check:avatar`). Chạy `npm run check:appointments` → mong đợi `ERR_MODULE_NOT_FOUND`.

- [x] **Bước 3: Viết `src/utils/appointments.ts`**

```ts
// Rules of the appointment screens: the words on a card, the reminder rows and the form.
// MedicalAppointmentCreationRequest, MedicalAppointmentUpdateRequest and
// AppointmentReminderReplaceRequest in docs/design/api/openapi-2026-10-30.json.
// Pure on purpose (no React Native or `@/` imports at run time): scripts/check-appointments.mjs
// runs it in Node. Node runs the file as it is and tsc refuses `.ts` import paths, so the small
// date, time and phone helpers it shares with medication-form.ts and elder-form.ts are repeated.

import type { PillTone } from '@/components/status-pill';
import type { Appointment, AppointmentBody, AppointmentReminder } from '@/services/api';

/** Every appointment is saved with Vietnamese time as its zone. */
export const ZONE_ID = 'Asia/Ho_Chi_Minh';

const MINUTE = 60_000;
const DAY = 86_400_000;
const pad = (value: number) => String(value).padStart(2, '0');

/** HH:mm of a date-time, in the device's time zone. */
function timeOf(dateTime: string | number) {
  const date = new Date(dateTime);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Calendar days from `now` to `at`, on the device's calendar. Rounding absorbs a DST hour. */
function daysFrom(now: Date, at: Date) {
  const midnight = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((midnight(at) - midnight(now)) / DAY);
}

// --- Cards and the detail screen

/** Quick picks for "Loại khám". The API stores free text, so a pick is saved as its code. */
export const APPOINTMENT_TYPES = [
  { value: 'FIRST_VISIT', label: 'Khám mới' },
  { value: 'FOLLOW_UP', label: 'Tái khám' },
  { value: 'LAB_TEST', label: 'Xét nghiệm' },
  { value: 'OTHER', label: 'Khác' },
];

/** The label of a known code, or the saved text itself. */
export function typeLabel(type: string | null) {
  if (!type) return undefined;
  return APPOINTMENT_TYPES.find((option) => option.value === type)?.label ?? type;
}

/** "Hôm nay", "Ngày mai", "Hôm qua", "Sau 7 ngày" up to 30 days ahead, else "dd/MM/yyyy". */
export function dayText(dateTime: string, now = new Date()) {
  const at = new Date(dateTime);
  const days = daysFrom(now, at);
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Ngày mai';
  if (days === -1) return 'Hôm qua';
  if (days > 1 && days <= 30) return `Sau ${days} ngày`;
  return `${pad(at.getDate())}/${pad(at.getMonth() + 1)}/${at.getFullYear()}`;
}

type When = Pick<Appointment, 'appointmentAt' | 'estimatedDurationMinutes'>;

/** "09:00 - 10:00", or "09:00" without a duration. */
export function timeRange({ appointmentAt, estimatedDurationMinutes }: When) {
  const start = timeOf(appointmentAt);
  if (!estimatedDurationMinutes) return start;
  return `${start} - ${timeOf(Date.parse(appointmentAt) + estimatedDurationMinutes * MINUTE)}`;
}

/** "Ngày mai • 09:00 - 10:00". */
export const whenText = (appointment: When, now = new Date()) =>
  `${dayText(appointment.appointmentAt, now)} • ${timeRange(appointment)}`;

/** "BS. Lê Hoàng Mai • Tim mạch": the next appointment's card and the detail screen. */
export function doctorLine({ doctorName, specialty }: Pick<Appointment, 'doctorName' | 'specialty'>) {
  return [doctorName, specialty].filter(Boolean).join(' • ') || undefined;
}

/** "PK Đa khoa Tâm Anh • Nội tiết": a short card, the doctor when no place is set. */
export function placeLine({
  facilityName,
  doctorName,
  specialty,
}: Pick<Appointment, 'facilityName' | 'doctorName' | 'specialty'>) {
  return [facilityName || doctorName, specialty].filter(Boolean).join(' • ') || undefined;
}

/** "BV Đại học Y Dược TP.HCM, 215 Hồng Bàng, Q.5". */
export function addressLine({
  facilityName,
  facilityAddress,
}: Pick<Appointment, 'facilityName' | 'facilityAddress'>) {
  return [facilityName, facilityAddress].filter(Boolean).join(', ') || undefined;
}

/** The pill of the detail screen. A SCHEDULED one past its time waits to be marked. */
export function statusPill(
  { status, appointmentAt }: Pick<Appointment, 'status' | 'appointmentAt'>,
  now = new Date(),
): { label: string; tone: PillTone } {
  if (status === 'COMPLETED') return { label: 'Đã khám', tone: 'success' };
  if (status === 'CANCELLED') return { label: 'Đã hủy', tone: 'neutral' };
  if (Date.parse(appointmentAt) < now.getTime()) {
    return { label: 'Chưa đánh dấu đã khám', tone: 'warning' };
  }
  return { label: `Sắp tới • ${dayText(appointmentAt, now)}`, tone: 'primary' };
}

// --- Reminders

/** The reminder chips of the form, in minutes before the appointment. */
export const REMINDER_OFFSETS = [10080, 1440, 180, 60, 30];

/** What a new appointment starts with: a day and an hour before. */
export const DEFAULT_REMINDERS = [1440, 60];

/** "1 tuần", "1 ngày", "3 giờ", "30 phút". */
export function offsetText(minutes: number) {
  if (minutes % 10080 === 0) return `${minutes / 10080} tuần`;
  if (minutes % 1440 === 0) return `${minutes / 1440} ngày`;
  if (minutes % 60 === 0) return `${minutes / 60} giờ`;
  return `${minutes} phút`;
}

/** The offsets set on an appointment, longest first: sent or still waiting, not cancelled. */
export function configuredOffsets(reminders: AppointmentReminder[]) {
  const set = reminders
    .filter((reminder) => reminder.status !== 'CANCELLED')
    .map((reminder) => reminder.offsetMinutes);
  return [...new Set(set)].sort((a, b) => b - a);
}

/** "hôm nay", "ngày mai", "hôm qua" or "ngày 02/11". */
function onDay(dateTime: string, now: Date) {
  const date = new Date(dateTime);
  const days = daysFrom(now, date);
  if (days === 0) return 'hôm nay';
  if (days === 1) return 'ngày mai';
  if (days === -1) return 'hôm qua';
  return `ngày ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** One row of "Nhắc lịch": "Trước 1 ngày" / "Đã gửi lúc 09:00 hôm nay". Cancelled ones are hidden. */
export function reminderRow(reminder: AppointmentReminder, now = new Date()) {
  if (reminder.status === 'CANCELLED') return undefined;
  const sent = reminder.status === 'TRIGGERED';
  const at = (sent && reminder.triggeredAt) || reminder.remindAt;
  return {
    title: `Trước ${offsetText(reminder.offsetMinutes)}`,
    detail: `${sent ? 'Đã gửi' : 'Sẽ gửi'} lúc ${timeOf(at)} ${onDay(at, now)}`,
  };
}

/**
 * What to do with the reminders once the appointment is saved: nothing, PUT the whole new set,
 * or DELETE the waiting ones (the handoff document says a PUT list must not be empty).
 * `moved`: the time changed, so the same offsets fall at new moments.
 */
export function reminderPlan(next: number[], current: number[], moved: boolean) {
  const same = next.length === current.length && next.every((minutes) => current.includes(minutes));
  if (same && !moved) return 'keep';
  if (next.length === 0) return current.length ? 'clear' : 'keep';
  return 'replace';
}

// --- Form

/** "Thời gian dự kiến" chips. The value is minutes as text, '' when none. */
export const DURATIONS = [
  { value: '30', label: '30 phút' },
  { value: '60', label: '1 giờ' },
  { value: '120', label: '2 giờ' },
  { value: '240', label: 'Nửa ngày' },
];

export type AppointmentKey =
  | 'title'
  | 'appointmentType'
  | 'date'
  | 'time'
  | 'duration'
  | 'doctorName'
  | 'specialty'
  | 'facilityName'
  | 'facilityAddress'
  | 'facilityPhone'
  | 'reason'
  | 'notes';

/** What the form holds. The date is dd/MM/yyyy and the time HH:mm, as typed. */
export type AppointmentValues = Record<AppointmentKey, string> & { reminders: number[] };
export type AppointmentErrors = Partial<Record<AppointmentKey, string>>;

/** MedicalAppointmentUpdateRequest. */
export type AppointmentUpdate = Partial<AppointmentBody> & { clearEstimatedDuration?: boolean };

/** Longest text per field, from the schema. */
const TEXT_MAX = {
  title: 150,
  appointmentType: 100,
  doctorName: 150,
  specialty: 150,
  facilityName: 200,
  facilityAddress: 500,
  reason: 500,
  notes: 2000,
} as const;

type TextKey = keyof typeof TEXT_MAX;
const TEXT_KEYS = Object.keys(TEXT_MAX) as TextKey[];
const KEYS: AppointmentKey[] = [...TEXT_KEYS, 'date', 'time', 'duration', 'facilityPhone'];

// The backend's pattern for facilityPhone.
const PHONE = /^\+?[0-9]{8,15}$/;
const cleanPhone = (value: string) => value.replace(/[\s.\-()]/g, '');

/** [year, month, day] of a real dd/MM/yyyy day, else undefined. */
function parseDay(text: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text.trim());
  if (!match) return undefined;
  const [day, month, year] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  // A day that does not exist rolls over into the next month.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return undefined;
  }
  return [year, month, day];
}

/** [hours, minutes] of an HH:mm time of day, else undefined. */
function parseClock(text: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text.trim());
  return match ? [Number(match[1]), Number(match[2])] : undefined;
}

/** The form's starting values: the defaults for a new appointment, or the saved one as text. */
export function appointmentValues(saved?: Appointment, offsets = DEFAULT_REMINDERS): AppointmentValues {
  const values = { reminders: [...offsets] } as AppointmentValues;
  for (const key of [...TEXT_KEYS, 'facilityPhone'] as const) values[key] = saved?.[key] ?? '';
  if (!saved) {
    values.date = '';
    values.time = '08:00';
    values.duration = '60';
    return values;
  }
  const at = new Date(saved.appointmentAt);
  values.date = `${pad(at.getDate())}/${pad(at.getMonth() + 1)}/${at.getFullYear()}`;
  values.time = timeOf(saved.appointmentAt);
  values.duration = saved.estimatedDurationMinutes == null ? '' : String(saved.estimatedDurationMinutes);
  return values;
}

/** The ISO instant the date and time name on the device's clock, or undefined while invalid. */
export function appointmentInstant({ date, time }: Pick<AppointmentValues, 'date' | 'time'>) {
  const day = parseDay(date);
  const clock = parseClock(time);
  if (!day || !clock) return undefined;
  return new Date(day[0], day[1] - 1, day[2], clock[0], clock[1]).toISOString();
}

const minuteOf = (dateTime: string) => Math.floor(Date.parse(dateTime) / MINUTE);

/** True when the form names another minute than the saved appointment. */
export function isMoved(
  values: Pick<AppointmentValues, 'date' | 'time'>,
  saved: Pick<Appointment, 'appointmentAt'>,
) {
  const at = appointmentInstant(values);
  return at !== undefined && minuteOf(at) !== minuteOf(saved.appointmentAt);
}

export function validateAppointment(values: AppointmentValues, saved?: Appointment, now = new Date()) {
  const errors: AppointmentErrors = {};

  for (const key of TEXT_KEYS) {
    const text = values[key].trim();
    if (key === 'title' && !text) errors.title = 'Nhập tên lịch khám.';
    else if (text.length > TEXT_MAX[key]) errors[key] = `Tối đa ${TEXT_MAX[key]} ký tự.`;
  }

  if (!parseDay(values.date)) {
    errors.date = values.date.trim() ? 'Ngày chưa đúng. Ví dụ: 24/10/2026.' : 'Nhập ngày khám.';
  }
  if (!parseClock(values.time)) errors.time = 'Giờ chưa đúng. Ví dụ: 09:00.';

  const at = appointmentInstant(values);
  // The backend takes only a time ahead of now when an appointment is created or moved.
  if (at && (!saved || isMoved(values, saved)) && Date.parse(at) <= now.getTime()) {
    errors.date = 'Chọn ngày giờ sau thời điểm hiện tại.';
  }

  const phone = cleanPhone(values.facilityPhone);
  if (phone && !PHONE.test(phone)) errors.facilityPhone = 'Số điện thoại gồm 8 đến 15 chữ số.';

  return errors;
}

/** The creation body: every filled-in field. Call it only after validateAppointment() found nothing. */
export function appointmentBody(values: AppointmentValues): AppointmentBody {
  const body: Record<string, string | number> = {};
  for (const key of TEXT_KEYS) {
    const text = values[key].trim();
    if (text) body[key] = text;
  }
  const phone = cleanPhone(values.facilityPhone);
  if (phone) body.facilityPhone = phone;
  body.appointmentAt = appointmentInstant(values)!;
  body.zoneId = ZONE_ID;
  if (values.duration) body.estimatedDurationMinutes = Number(values.duration);
  return body as AppointmentBody;
}

/**
 * The PATCH body: only what differs from `saved`, where an emptied text goes as '' to clear it
 * and an emptied duration as `clearEstimatedDuration`. `{}` means nothing changed.
 * Call it only after validateAppointment() found nothing.
 */
export function appointmentChanges(values: AppointmentValues, saved: Appointment): AppointmentUpdate {
  const changes: Record<string, string | number | boolean> = {};
  for (const key of TEXT_KEYS) {
    const text = values[key].trim();
    if (text !== (saved[key] ?? '')) changes[key] = text;
  }
  const phone = cleanPhone(values.facilityPhone);
  if (phone !== (saved.facilityPhone ?? '')) changes.facilityPhone = phone;
  if (isMoved(values, saved)) changes.appointmentAt = appointmentInstant(values)!;
  const duration = values.duration ? Number(values.duration) : null;
  if (duration !== saved.estimatedDurationMinutes) {
    if (duration) changes.estimatedDurationMinutes = duration;
    else changes.clearEstimatedDuration = true;
  }
  return changes as AppointmentUpdate;
}

/** The backend's per-field errors of a 400, moved onto the inputs that hold them. */
export function appointmentServerErrors(errors: { field: string; message: string }[]) {
  const found: AppointmentErrors = {};
  for (const { field, message } of errors) {
    const key =
      field === 'appointmentAt' ? 'date' : field === 'estimatedDurationMinutes' ? 'duration' : field;
    if ((KEYS as string[]).includes(key)) found[key as AppointmentKey] = message;
  }
  return found;
}
```

**Nếu Task 0 Bước 6 thấy `facilityPhone: ""` bị từ chối:** trong `validateAppointment`, thêm `if (!phone && saved?.facilityPhone) errors.facilityPhone = 'Chưa xóa được số điện thoại. Nhập số mới.';` (cùng cách `medication-form.ts` làm với hàm lượng), và thêm vào check: `assert.equal(validateAppointment({ ...appointmentValues(appointment({ facilityPhone: '0901234567' }), []), facilityPhone: '' }, appointment({ facilityPhone: '0901234567' }), now).facilityPhone, 'Chưa xóa được số điện thoại. Nhập số mới.');`. Text khác bị từ chối khi gửi `''` thì báo lại, không tự đoán.

- [x] **Bước 4: Chạy, xác nhận pass.** `npm run check:appointments` → `appointments: all checks passed`. Sai thì sửa util theo plan, không sửa assert (assert mâu thuẫn với spec → báo lại). Chạy thêm một lần với múi giờ khác: PowerShell `$env:TZ='America/New_York'; npm run check:appointments; Remove-Item Env:TZ`.
- [x] **Bước 5:** `AGENTS.md` mục Commands, thêm sau dòng `check:avatar`:
```md
  - `npm run check:appointments` — appointment cards, reminder rows and the appointment form (`scripts/check-appointments.mjs`)
```
- [x] **Bước 6: Kiểm tra.** `npm run check:appointments; if ($?) { npx tsc --noEmit }; if ($?) { npx expo lint }`

**Commit đề xuất:** `feat(appointments): add rules for appointment cards and form`

---

### Task 2: Segment "Lịch khám" (chỉ đọc)

**Artboard:** `Appointments.dc.html`. **README:** "Lịch trình: Lịch khám".

**Files:**
- Create: `src/components/appointment-pane.tsx`
- Modify: `src/components/choice-chips.tsx`, `src/components/icon.tsx`, `src/app/(app)/(tabs)/schedule.tsx`, `src/app/(app)/elder/[id]/index.tsx`

**Interfaces:**
- Consumes: `getAppointments`, `getReminders`, `type Appointment`, `type AppointmentStatus`, `type ElderProfile` (`@/services/api`); `addressLine`, `configuredOffsets`, `doctorLine`, `offsetText`, `placeLine`, `statusPill`, `whenText` (Task 1); `usePagedList`; `DateBlock`, `StatusPill`, `ChoiceChips`, `EmptyState`, `ErrorNotice`, `Skeleton`, `Button`.
- Produces: `export function AppointmentPane({ elder }: { elder: ElderProfile })`; `AppointmentCard` (nội bộ) nhận `onPress?: () => void` để Task 3 nối; `ChoiceChips` prop `labelHidden?: boolean`; icon `notifications`, `notes`.

- [x] **Bước 1: `ChoiceChips` thêm `labelHidden`.** Trong `ChoiceChipsProps`:
```ts
  /** The chips sit under a heading that already names them; the label is still read out. */
  labelHidden?: boolean;
```
nhận `labelHidden = false` trong tham số, và thay dòng nhãn bằng:
```tsx
      {labelHidden ? null : <ThemedText type="label">{label}</ThemedText>}
```
`radiogroup` vẫn giữ `accessibilityLabel={label}`.

- [x] **Bước 2: Icon.** Trong `symbols` của `src/components/icon.tsx`, thêm:
```ts
  notifications: { ios: 'bell', android: 'notifications', web: 'notifications' },
  notes: { ios: 'note.text', android: 'notes', web: 'notes' },
```
`satisfies` sẽ báo lỗi `tsc` nếu tên không có trong bộ symbol; khi đó chọn tên gần nhất có thật và ghi lại.

- [x] **Bước 3: Tạo `src/components/appointment-pane.tsx`**

```tsx
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { DateBlock } from '@/components/date-block';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon, type IconName } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { StatusPill } from '@/components/status-pill';
import { ThemedText } from '@/components/themed-text';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { usePagedList } from '@/hooks/use-paged-list';
import { useTheme } from '@/hooks/use-theme';
import {
  getAppointments,
  getReminders,
  type Appointment,
  type AppointmentStatus,
  type ElderProfile,
} from '@/services/api';
import {
  addressLine,
  configuredOffsets,
  doctorLine,
  offsetText,
  placeLine,
  statusPill,
  whenText,
} from '@/utils/appointments';

const FILTERS: { value: AppointmentStatus; label: string }[] = [
  { value: 'SCHEDULED', label: 'Sắp tới' },
  { value: 'COMPLETED', label: 'Đã khám' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

const EMPTY: Record<AppointmentStatus, string> = {
  SCHEDULED: 'Chưa có lịch khám sắp tới',
  COMPLETED: 'Chưa có lịch đã khám',
  CANCELLED: 'Chưa có lịch đã hủy',
};

/** The "Lịch khám" pane of the Schedule tab: one elder's appointments, by status. */
export function AppointmentPane({ elder }: { elder: ElderProfile }) {
  const focused = useIsFocused();
  const [status, setStatus] = useState<AppointmentStatus>('SCHEDULED');
  // Counts each return to the tab, so the list reads again after an add, edit, complete or cancel.
  const [seen, setSeen] = useState({ focused, visit: 0 });
  if (seen.focused !== focused) setSeen({ focused, visit: seen.visit + (focused ? 1 : 0) });
  // ponytail: a new key starts the list over, so it shows its skeleton again on each return.
  // Give usePagedList a refresh that keeps the old items if that ever bothers anyone.
  const list = usePagedList(`${elder.id}:${status}:${seen.visit}`, (page) =>
    getAppointments(elder.id, {
      status,
      page,
      size: 20,
      sort: [status === 'SCHEDULED' ? 'appointmentAt,asc' : 'appointmentAt,desc'],
    }),
  );
  const now = new Date();
  // The first one still ahead gets the full card. SCHEDULED ones already past sit above it,
  // waiting for "Đánh dấu đã khám".
  const next =
    status === 'SCHEDULED'
      ? list.items.find((item) => Date.parse(item.appointmentAt) >= now.getTime())
      : undefined;
  const nextId = next?.appointmentId;
  const [offsets, setOffsets] = useState<{ id: string; minutes: number[] }>();

  useEffect(() => {
    if (!nextId) return;
    let active = true;
    // Only the "Nhắc trước" line depends on this; without it the card leaves the line out.
    getReminders(nextId).then(
      (reminders) => {
        if (active) setOffsets({ id: nextId, minutes: configuredOffsets(reminders) });
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [nextId, seen.visit]);

  // Before the first page arrives the pager is neither loading nor done.
  const waiting = list.loading || (!list.done && !list.items.length && !list.error);

  return (
    <View style={styles.list}>
      <ChoiceChips
        label="Trạng thái lịch khám"
        labelHidden
        options={FILTERS}
        value={status}
        onChange={(value) => setStatus(value as AppointmentStatus)}
      />
      {list.items.map((appointment) => (
        <AppointmentCard
          key={appointment.appointmentId}
          appointment={appointment}
          now={now}
          expanded={appointment.appointmentId === nextId}
          offsets={offsets?.id === appointment.appointmentId ? offsets.minutes : undefined}
        />
      ))}
      {waiting ? (
        <View accessible accessibilityLabel="Đang tải lịch khám" style={styles.list}>
          {[0, 1].map((key) => (
            <Skeleton key={key} width="100%" height={112} radius={Radius.card} />
          ))}
        </View>
      ) : null}
      {list.error ? <ErrorNotice message={list.error} onRetry={list.more} /> : null}
      {list.items.length && !list.done && !list.loading && !list.error ? (
        <Button variant="outline" label="Xem thêm" onPress={list.more} />
      ) : null}
      {list.done && !list.items.length ? (
        <EmptyState
          icon="calendar-month"
          title={EMPTY[status]}
          message={`Lịch khám của ${elder.fullName} sẽ hiện ở đây.`}
        />
      ) : null}
    </View>
  );
}

type AppointmentCardProps = {
  appointment: Appointment;
  now: Date;
  /** The next appointment: place, notes and reminders shown, teal day tile. */
  expanded: boolean;
  offsets?: number[];
  onPress?: () => void;
};

function AppointmentCard({ appointment, now, expanded, offsets, onPress }: AppointmentCardProps) {
  const theme = useTheme();
  const pill = statusPill(appointment, now);
  const second = expanded ? doctorLine(appointment) : placeLine(appointment);
  const address = expanded ? addressLine(appointment) : undefined;
  const notes = expanded ? appointment.notes : null;

  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          boxShadow: cardShadow(theme.shadow),
        },
        pressed && styles.pressed,
      ]}>
      <View style={styles.row}>
        <DateBlock
          date={new Date(appointment.appointmentAt)}
          tone={expanded ? 'primary' : 'secondary'}
        />
        <View style={styles.flex}>
          <ThemedText type="micro" themeColor={expanded ? 'primary' : 'secondary'}>
            {whenText(appointment, now)}
          </ThemedText>
          <ThemedText type="cardTitle">{appointment.title}</ThemedText>
          {second ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {second}
            </ThemedText>
          ) : null}
          {pill.tone === 'warning' ? (
            <View style={styles.pill}>
              <StatusPill {...pill} />
            </View>
          ) : null}
        </View>
        {onPress && !expanded ? <Icon name="chevron-right" color={theme.textSecondary} /> : null}
      </View>
      {address || notes ? (
        <View style={[styles.facts, { backgroundColor: theme.background }]}>
          {address ? <Line icon="location-on" text={address} /> : null}
          {notes ? <Line icon="notes" text={notes} /> : null}
        </View>
      ) : null}
      {offsets?.length ? (
        <View style={styles.reminders}>
          <Icon name="notifications" size={16} color={theme.textSecondary} />
          <ThemedText type="micro" themeColor="textSecondary">
            Nhắc trước
          </ThemedText>
          {offsets.map((minutes) => (
            <StatusPill key={minutes} label={offsetText(minutes)} tone="secondary" />
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

function Line({ icon, text }: { icon: IconName; text: string }) {
  const theme = useTheme();
  return (
    <View style={styles.line}>
      <Icon name={icon} size={18} color={theme.textSecondary} />
      {/* A card shows the start of a long note; the detail screen shows all of it. */}
      <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2} style={styles.flex}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.three },
  card: { gap: Spacing.twoHalf, padding: Spacing.three, borderWidth: 1, borderRadius: Radius.card },
  pressed: { opacity: 0.7 },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf },
  flex: { flex: 1, minWidth: 0, gap: Spacing.half },
  pill: { alignSelf: 'flex-start', marginTop: Spacing.one },
  facts: { gap: Spacing.one, padding: Spacing.twoHalf, borderRadius: Radius.button },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.two },
  reminders: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.one },
});
```
Nếu lint báo `Date`/`new Date()` trong render là không thuần, giữ `now` trong state đặt lại mỗi khi `seen.visit` đổi (ghi lại). `themeColor="secondary"` phải là key có thật của `ThemeColor` (`theme.ts` có `secondary`).

- [x] **Bước 4: Gắn vào `schedule.tsx`, segment đọc từ URL.**
  - Import: thêm `useLocalSearchParams` vào import `expo-router`; thêm `import { AppointmentPane } from '@/components/appointment-pane';`; bỏ `EmptyState` khỏi import nếu không còn dùng (Medications vẫn dùng, nên giữ).
  - Thay `const [view, setView] = useState<Pane>('medications');` bằng:
```tsx
  // In the URL, so a shortcut elsewhere (Chi tiết hồ sơ) can open the pane it means.
  const { view: asked } = useLocalSearchParams<{ view?: string }>();
  const view: Pane = asked === 'appointments' ? 'appointments' : 'medications';
```
  - `SegmentedControl`: `onChange={(next) => router.setParams({ view: next })}`.
  - Thay khối `EmptyState` của nhánh lịch khám (cả comment `E6 (T-060)`) bằng `<AppointmentPane elder={elder} />`. `ElderTab` đã remount theo id người thân nên không cần `key`.

- [x] **Bước 5: Nút tắt ở Chi tiết hồ sơ** (`src/app/(app)/elder/[id]/index.tsx`, `Shortcuts`): thay `openSchedule` bằng
```tsx
  // The Schedule tab shows whichever elder the header has picked, so pick this one first.
  const openSchedule = (view: 'medications' | 'appointments') => {
    selectElder(elder.id);
    router.navigate({ pathname: '/schedule', params: { view } });
  };
```
  và `onPress={() => openSchedule('medications')}` / `onPress={() => openSchedule('appointments')}`. Nếu typed routes không nhận `params` cho `/schedule`, ghi lỗi `tsc` và dùng `` router.navigate(`/schedule?view=${view}`) ``.

- [x] **Bước 6: Kiểm tra**
  - `npm run check:appointments; if ($?) { npx tsc --noEmit }; if ($?) { npx expo lint }`
  - Playwright 390 px light + dark, phiên người dùng tự đăng nhập, người thân "Kiểm thử E6" (dữ liệu Task 0 Bước 10): Lịch trình → Lịch khám. Thấy chip Sắp tới đang chọn; thẻ A đầy đủ (DateBlock teal, "Ngày mai • 09:00 - 10:00", bác sĩ • chuyên khoa, nơi khám, ghi chú, "Nhắc trước 1 ngày 1 giờ"); thẻ B gọn (DateBlock xanh, "Sau 7 ngày • 14:30", nơi khám • chuyên khoa). Chip Đã khám → C; Đã hủy → D. Tên 150 ký tự (E) xuống dòng, không tràn ngang. Người thân không có lịch → `EmptyState`. Chi tiết hồ sơ → nút "Lịch khám" mở đúng segment; nút "Thuốc" mở Thuốc. Chụp ảnh so với artboard.
  - Chưa kiểm được trên backend: thẻ "Chưa đánh dấu đã khám" (không tạo được lịch đã qua giờ). Kiểm bằng fixture hoặc ghi rõ chưa kiểm.

_Đã kiểm trên trình duyệt (390 px, sáng + tối): danh sách, thẻ đầu đầy đủ, thẻ gọn, tên dài, EmptyState Đã khám/Đã hủy, nút tắt ở Chi tiết hồ sơ. Chưa kiểm: so pixel với artboard (chỉ nhìn bằng mắt), thẻ C/D có dữ liệu (backend PATCH 500 nên không có lịch COMPLETED/CANCELLED), thẻ "Chưa đánh dấu đã khám"._

**Commit đề xuất:** `feat(appointments): list an elder's appointments on the schedule tab`

---

### Task 3: Chi tiết lịch khám, Đánh dấu đã khám, Hủy lịch khám

**Artboard:** `AppointmentDetail.dc.html`. **README:** "Chi tiết lịch khám, Thêm lịch khám" (gạch **Chi tiết**).

**Files:**
- Create: `src/app/(app)/elder/[id]/appointments/[appointmentId]/index.tsx`
- Modify: `src/components/confirm-dialog.tsx`, `src/app/(app)/_layout.tsx`, `src/components/appointment-pane.tsx`

**Interfaces:**
- Consumes: `getElderProfile`, `getAppointment`, `getReminders`, `completeAppointment`, `cancelAppointment`, `canEdit`, types (`@/services/api`); `statusPill`, `typeLabel`, `timeRange`, `doctorLine`, `reminderRow` (Task 1); `ApiError`, `errorMessage`.
- Produces: route `/elder/[id]/appointments/[appointmentId]` nhận param tùy chọn `notice=reminders` (Task 4 dùng); `ConfirmDialog` prop `cancelLabel?: string` (mặc định `'Hủy'`).

- [x] **Bước 1: `ConfirmDialog` thêm `cancelLabel`.** Trong props:
```ts
  /** The button that closes without acting. "Hủy" unless that would sit next to "Hủy lịch". */
  cancelLabel?: string;
```
nhận `cancelLabel = 'Hủy'` và đổi nút đóng thành `label={cancelLabel}`. Mọi chỗ đang dùng giữ nguyên.

- [x] **Bước 2: Tiêu đề route.** Trong `src/app/(app)/_layout.tsx`, sau màn `elder/[id]/medications/index`:
```tsx
      {/* "Sửa" in the header is set by the screen, which knows the user's role. */}
      <Stack.Screen
        name="elder/[id]/appointments/[appointmentId]/index"
        options={{ ...formHeader, title: 'Chi tiết lịch khám' }}
      />
```

- [x] **Bước 3: Tạo màn Chi tiết.** `src/app/(app)/elder/[id]/appointments/[appointmentId]/index.tsx`:

```tsx
import { useIsFocused, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { DateBlock } from '@/components/date-block';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { StatusPill } from '@/components/status-pill';
import { TextField } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  canEdit,
  cancelAppointment,
  completeAppointment,
  getAppointment,
  getElderProfile,
  getReminders,
  type Appointment,
  type AppointmentReminder,
  type ElderProfileDetail,
} from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import { doctorLine, reminderRow, statusPill, timeRange, typeLabel } from '@/utils/appointments';

// Measured in Task 0: what complete, cancel or edit answer once the appointment is no longer
// SCHEDULED. Replace with the code recorded there.
const NOT_SCHEDULED = 'MEDICAL_APPOINTMENT_NOT_SCHEDULED';

export default function AppointmentDetailScreen() {
  const { id, appointmentId, notice } = useLocalSearchParams<{
    id: string;
    appointmentId: string;
    notice?: string;
  }>();
  const focused = useIsFocused();
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [data, setData] = useState<{ elder: ElderProfileDetail; appointment: Appointment }>();
  const [reminders, setReminders] = useState<AppointmentReminder[]>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [asking, setAsking] = useState<'complete' | 'cancel'>();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string>();
  const [actionNotice, setActionNotice] = useState<string>();

  // Read again whenever the screen comes back into view, e.g. after "Sửa".
  useEffect(() => {
    if (!focused) return;
    let active = true;
    Promise.all([
      getElderProfile(id),
      getAppointment(appointmentId),
      // Only the "Nhắc lịch" block depends on this.
      getReminders(appointmentId).catch(() => undefined),
    ]).then(
      ([elder, appointment, found]) => {
        if (!active) return;
        setData({ elder, appointment });
        setReminders(found);
        setError(undefined);
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [focused, id, appointmentId, attempt]);

  function retry() {
    setError(undefined);
    setAttempt((count) => count + 1);
  }

  function ask(action: 'complete' | 'cancel') {
    setReason('');
    setDialogError(undefined);
    setActionNotice(undefined);
    setAsking(action);
  }

  async function act() {
    if (!asking || busy) return;
    setBusy(true);
    setDialogError(undefined);
    try {
      const updated =
        asking === 'complete'
          ? await completeAppointment(appointmentId)
          : await cancelAppointment(appointmentId, reason.trim() || undefined);
      setData((known) => known && { ...known, appointment: updated });
      setAsking(undefined);
      // The backend cancels the reminders still waiting, so read them again.
      setAttempt((count) => count + 1);
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === NOT_SCHEDULED) {
        setAsking(undefined);
        setActionNotice('Lịch khám vừa được cập nhật. Vui lòng kiểm tra lại.');
        setAttempt((count) => count + 1);
      } else {
        setDialogError(errorMessage(caught));
      }
    } finally {
      setBusy(false);
    }
  }

  const appointment = data?.appointment;
  const editable = !!data && canEdit(data.elder.currentUserRole) && appointment?.status === 'SCHEDULED';
  const rows = (reminders ?? [])
    .toSorted((a, b) => Date.parse(a.remindAt) - Date.parse(b.remindAt))
    .flatMap((reminder) => {
      const row = reminderRow(reminder);
      return row ? [{ id: reminder.reminderId, sent: reminder.status === 'TRIGGERED', ...row }] : [];
    });

  return (
    <ThemedView style={styles.screen}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        {error ? <ErrorNotice message={error} onRetry={retry} /> : null}
        {!data && !error ? (
          <View accessible accessibilityLabel="Đang tải lịch khám" style={styles.block}>
            <Skeleton width="100%" height={160} radius={Radius.card} />
            <Skeleton width="100%" height={200} radius={Radius.card} />
            <Skeleton width="100%" height={120} radius={Radius.card} />
          </View>
        ) : null}
        {notice === 'reminders' ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            Đã lưu lịch khám nhưng chưa đặt được nhắc lịch. Bấm Đổi để thử lại.
          </ThemedText>
        ) : null}
        {actionNotice ? (
          <ThemedText type="caption" themeColor="error" role="alert" accessibilityLiveRegion="polite">
            {actionNotice}
          </ThemedText>
        ) : null}
        {data && appointment ? (
          <>
            <Card style={styles.summary}>
              <View style={styles.pills}>
                <StatusPill {...statusPill(appointment)} />
                {typeLabel(appointment.appointmentType) ? (
                  <StatusPill label={typeLabel(appointment.appointmentType)!} tone="neutral" />
                ) : null}
              </View>
              <ThemedText type="subheading">{appointment.title}</ThemedText>
              <View style={styles.row}>
                <DateBlock date={new Date(appointment.appointmentAt)} />
                <View style={styles.flex}>
                  <ThemedText type="subheading">{timeRange(appointment)}</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary">
                    {[
                      appointment.estimatedDurationMinutes &&
                        `Khoảng ${appointment.estimatedDurationMinutes} phút`,
                      data.elder.fullName,
                    ]
                      .filter(Boolean)
                      .join(' • ')}
                  </ThemedText>
                </View>
              </View>
            </Card>
            <Facts appointment={appointment} />
            {editable || rows.length || reminders === undefined ? (
              <View style={styles.block}>
                <View style={styles.blockHeader}>
                  <ThemedText type="cardTitle" accessibilityRole="header">
                    Nhắc lịch
                  </ThemedText>
                  {/* Task 4 puts "Đổi" here. */}
                </View>
                {reminders === undefined ? (
                  <ThemedText type="caption" themeColor="textSecondary">
                    Không tải được nhắc lịch.
                  </ThemedText>
                ) : rows.length ? (
                  <Card>
                    {rows.map((row, index) => (
                      <View
                        key={row.id}
                        style={[styles.fact, styles.row, index > 0 && styles.divided, { borderTopColor: theme.border }]}>
                        <Icon
                          name={row.sent ? 'check-circle' : 'notifications'}
                          color={row.sent ? theme.success : theme.secondary}
                        />
                        <View style={styles.flex}>
                          <ThemedText type="label">{row.title}</ThemedText>
                          <ThemedText type="micro" themeColor="textSecondary">
                            {row.detail}
                          </ThemedText>
                        </View>
                      </View>
                    ))}
                  </Card>
                ) : (
                  <ThemedText type="caption" themeColor="textSecondary">
                    Chưa đặt nhắc lịch.
                  </ThemedText>
                )}
              </View>
            ) : null}
            {editable ? (
              <View style={styles.actions}>
                <Button label="Đánh dấu đã khám" onPress={() => ask('complete')} />
                <Button variant="danger" label="Hủy lịch khám" onPress={() => ask('cancel')} />
              </View>
            ) : null}
          </>
        ) : null}
      </ScrollView>
      <ConfirmDialog
        visible={asking === 'complete'}
        title="Đánh dấu đã khám?"
        message={`${appointment?.title ?? 'Lịch khám'} sẽ chuyển sang Đã khám. Nhắc lịch chưa gửi sẽ dừng.`}
        confirmLabel="Đã khám"
        confirmVariant="primary"
        busy={busy}
        error={dialogError}
        onConfirm={act}
        onCancel={() => setAsking(undefined)}
      />
      <ConfirmDialog
        visible={asking === 'cancel'}
        title="Hủy lịch khám?"
        message={`${appointment?.title ?? 'Lịch khám'} sẽ chuyển sang Đã hủy. Nhắc lịch chưa gửi sẽ dừng.`}
        confirmLabel="Hủy lịch"
        cancelLabel="Giữ lịch"
        busy={busy}
        error={dialogError}
        onConfirm={act}
        onCancel={() => setAsking(undefined)}>
        <TextField
          label="Lý do hủy (không bắt buộc)"
          value={reason}
          onChangeText={setReason}
          multiline
          maxLength={500}
          editable={!busy}
        />
      </ConfirmDialog>
    </ThemedView>
  );
}

function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const theme = useTheme();
  return (
    <ThemedView
      type="surface"
      style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }, style]}>
      {children}
    </ThemedView>
  );
}

/** Bác sĩ, Lý do khám, Nơi khám (with a call button), Ghi chú, Lý do hủy. Empty ones are left out. */
function Facts({ appointment }: { appointment: Appointment }) {
  const theme = useTheme();
  const doctor = doctorLine(appointment);
  const facts: { label: string; value: string; sub?: string | null; phone?: string | null }[] = [];
  if (doctor) facts.push({ label: 'Bác sĩ', value: doctor });
  if (appointment.reason) facts.push({ label: 'Lý do khám', value: appointment.reason });
  if (appointment.facilityName || appointment.facilityAddress) {
    facts.push({
      label: 'Nơi khám',
      value: (appointment.facilityName || appointment.facilityAddress)!,
      sub: appointment.facilityName ? appointment.facilityAddress : null,
      phone: appointment.facilityPhone,
    });
  }
  if (appointment.notes) facts.push({ label: 'Ghi chú', value: appointment.notes });
  if (appointment.cancellationReason) {
    facts.push({ label: 'Lý do hủy', value: appointment.cancellationReason });
  }
  if (!facts.length) return null;

  return (
    <Card style={styles.facts}>
      {facts.map((fact, index) => (
        <View
          key={fact.label}
          style={[styles.fact, styles.row, index > 0 && styles.divided, { borderTopColor: theme.border }]}>
          <View style={styles.flex}>
            <ThemedText type="caption" themeColor="textSecondary">
              {fact.label}
            </ThemedText>
            <ThemedText type="label">{fact.value}</ThemedText>
            {fact.sub ? (
              <ThemedText type="caption" themeColor="textSecondary">
                {fact.sub}
              </ThemedText>
            ) : null}
          </View>
          {fact.phone ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Gọi nơi khám"
              onPress={() => Linking.openURL(`tel:${fact.phone}`)}
              style={({ pressed }) => [
                styles.call,
                { backgroundColor: theme.backgroundSelected },
                pressed && styles.pressed,
              ]}>
              <Icon name="call" color={theme.primary} />
            </Pressable>
          ) : null}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.three },
  block: { gap: Spacing.twoHalf },
  card: { borderWidth: 1, borderRadius: Radius.card, paddingHorizontal: Spacing.three },
  summary: { gap: Spacing.three, padding: 20 },
  facts: { paddingVertical: Spacing.one },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf },
  flex: { flex: 1, minWidth: 0, gap: Spacing.half },
  fact: { paddingVertical: Spacing.twoHalf },
  divided: { borderTopWidth: 1 },
  call: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  blockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 44,
  },
  actions: { gap: Spacing.two, marginTop: Spacing.three },
});
```
Ghi chú khi viết:
- `padding: 20` lấy từ artboard (thẻ tên ở Chi tiết thuốc cũng dùng 20). Nếu lint/review đòi token, dùng `Spacing.three` và ghi lại.
- `toSorted` cần Hermes/Node đủ mới; nếu `tsc` báo thiếu lib, dùng `[...(reminders ?? [])].sort(...)`.
- Lịch COMPLETED/CANCELLED không có nhắc nào hiện thì ẩn cả khối "Nhắc lịch".
- Task 0 không có mã riêng cho "không còn SCHEDULED" → bỏ hằng `NOT_SCHEDULED` và nhánh của nó, để `errorMessage()` lo.

- [x] **Bước 4: Nối thẻ sang Chi tiết** (`appointment-pane.tsx`): import `router` từ `expo-router`, truyền cho `AppointmentCard`:
```tsx
          onPress={() =>
            router.push({
              pathname: '/elder/[id]/appointments/[appointmentId]',
              params: { id: elder.id, appointmentId: appointment.appointmentId },
            })
          }
```
- [x] **Bước 5:** chạy `npx expo start --web` một lần cho tới khi Metro bundle xong để sinh lại typed routes, rồi dừng.
- [ ] **Bước 6: Kiểm tra**
  - `npm run check:appointments; if ($?) { npx tsc --noEmit }; if ($?) { npx expo lint }`
  - Playwright 390 px light + dark, backend thật, hồ sơ kiểm thử: bấm thẻ A → Chi tiết có pill "Sắp tới • Ngày mai" + "Tái khám" (nếu Task 0 đặt `FOLLOW_UP`), giờ "09:00 - 10:00", "Khoảng 60 phút • <tên>", các dòng Bác sĩ / Nơi khám (nút gọi có nhãn "Gọi nơi khám") / Ghi chú, "Nhắc lịch" 2 dòng "Sẽ gửi lúc …". Mở D → pill "Đã hủy", dòng Lý do hủy, không có nút. Tạo thêm một lịch kiểm thử qua console rồi: "Đánh dấu đã khám" → hỏi → xác nhận → pill "Đã khám", nút biến mất, nhắc lịch PENDING thành CANCELLED (ẩn). Một lịch khác: "Hủy lịch khám" có lý do → "Đã hủy" + Lý do hủy. Quay lại danh sách: lịch chuyển đúng chip. Hai tab: hủy ở tab 1, bấm Đánh dấu đã khám ở tab 2 → câu "Lịch khám vừa được cập nhật…" và màn đọc lại.
  - Hộp thoại hủy ở 390×300: cuộn tới nút được (ConfirmDialog đã có ScrollView từ E5).
  - VIEWER (nếu có tài khoản): không có nút. Không có thì kiểm bằng fixture và ghi rõ.

_Bước 6 chưa tick. Đã qua: Chi tiết hiện đúng pill, giờ, các dòng, nhắc lịch, nút gọi; hai hộp thoại mở, xác nhận cho lỗi trong hộp thoại, không crash. Bị chặn: đánh dấu đã khám / hủy lịch chạy tới cùng, mở lịch D, kiểm hai tab, VIEWER thật (backend `PATCH` / `complete` / `cancel` trả 500)._

**Commit đề xuất:** `feat(appointments): show an appointment and let members complete or cancel it`

---

### Task 4: Form Thêm / Sửa lịch khám

**Artboard:** `AppointmentForm.dc.html`. **README:** "Chi tiết lịch khám, Thêm lịch khám" (gạch **Form**, **Nhắc trước**).

**Files:**
- Create: `src/components/appointment-form.tsx`, `src/app/(app)/elder/[id]/appointments/new.tsx`, `src/app/(app)/elder/[id]/appointments/[appointmentId]/edit.tsx`
- Modify: `src/components/choice-chips.tsx`, `src/app/(app)/_layout.tsx`, `src/app/(app)/elder/[id]/appointments/[appointmentId]/index.tsx`, `src/components/appointment-pane.tsx`

**Interfaces:**
- Consumes: Task 1 (`appointmentValues`, `validateAppointment`, `appointmentBody`, `appointmentChanges`, `appointmentServerErrors`, `isMoved`, `reminderPlan`, `configuredOffsets`, `offsetText`, `APPOINTMENT_TYPES`, `DURATIONS`, `REMINDER_OFFSETS`); `createAppointment`, `updateAppointment`, `replaceReminders`, `cancelReminders`, `getAppointment`, `getReminders`, `getElderProfile`, `canEdit`; `maskDate` (`@/utils/elder-form`), `maskTime` (`@/utils/medication-form`); `leave`.
- Produces: `export function CheckChips(props: { label: string; labelHidden?: boolean; options: Option[]; value: string[]; onChange: (value: string[]) => void; disabled?: boolean })`; `export function AppointmentForm({ elderId, saved, offsets }: { elderId: string; saved?: Appointment; offsets?: number[] })`; route `/elder/[id]/appointments/new`, `/elder/[id]/appointments/[appointmentId]/edit`.

- [x] **Bước 1: `CheckChips`** — thêm vào cuối `src/components/choice-chips.tsx` (dùng lại `styles.field`, `styles.chips`, `styles.chip`):
```tsx
type CheckChipsProps = {
  label: string;
  labelHidden?: boolean;
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
};

/** Pick any number of a few short options, e.g. when to be reminded. Each chip is a checkbox. */
export function CheckChips({
  label,
  labelHidden = false,
  options,
  value,
  onChange,
  disabled = false,
}: CheckChipsProps) {
  const theme = useTheme();

  return (
    <View style={styles.field}>
      {labelHidden ? null : <ThemedText type="label">{label}</ThemedText>}
      <View accessibilityLabel={label} style={styles.chips}>
        {options.map((option) => {
          const checked = value.includes(option.value);
          return (
            <Pressable
              key={option.value}
              accessibilityRole="checkbox"
              accessibilityState={{ checked, disabled }}
              aria-checked={checked}
              disabled={disabled}
              onPress={() =>
                onChange(
                  checked ? value.filter((item) => item !== option.value) : [...value, option.value],
                )
              }
              style={({ pressed }) => [
                styles.chip,
                {
                  backgroundColor: checked ? theme.backgroundSelected : theme.surface,
                  borderColor: checked ? theme.primary : theme.outline,
                  opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
                },
              ]}>
              {/* The check marks the choice without relying on colour alone. */}
              {checked ? <Icon name="check" size={18} color={theme.primary} /> : null}
              <ThemedText type="label" themeColor={checked ? 'primary' : 'text'}>
                {option.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
```

- [x] **Bước 2: Tạo `src/components/appointment-form.tsx`**

```tsx
import { router } from 'expo-router';
import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { CheckChips, ChoiceChips } from '@/components/choice-chips';
import { Icon, type IconName } from '@/components/icon';
import { TextField, type TextFieldProps } from '@/components/text-field';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  cancelReminders,
  createAppointment,
  replaceReminders,
  updateAppointment,
  type Appointment,
} from '@/services/api';
import { ApiError, errorMessage } from '@/utils/api-request';
import {
  APPOINTMENT_TYPES,
  appointmentBody,
  appointmentChanges,
  appointmentServerErrors,
  appointmentValues,
  DURATIONS,
  isMoved,
  offsetText,
  REMINDER_OFFSETS,
  reminderPlan,
  validateAppointment,
  type AppointmentErrors,
  type AppointmentKey,
} from '@/utils/appointments';
import { maskDate, type Option } from '@/utils/elder-form';
import { maskTime } from '@/utils/medication-form';
import { leave } from '@/utils/navigation';

type AppointmentFormProps = {
  elderId: string;
  saved?: Appointment;
  /** The offsets set on `saved`, from configuredOffsets(). A new appointment starts with the defaults. */
  offsets?: number[];
};

const INPUT_ORDER = [
  'title',
  'date',
  'time',
  'doctorName',
  'specialty',
  'facilityName',
  'facilityAddress',
  'facilityPhone',
  'reason',
  'notes',
] as const;

type InputKey = (typeof INPUT_ORDER)[number];

/** A value saved from elsewhere that is not one of the quick picks stays pickable. */
function withSaved(options: Option[], saved: string | undefined, label: (value: string) => string) {
  return !saved || options.some((option) => option.value === saved)
    ? options
    : [...options, { value: saved, label: label(saved) }];
}

export function AppointmentForm({ elderId, saved, offsets = [] }: AppointmentFormProps) {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const [values, setValues] = useState(() => appointmentValues(saved, saved ? offsets : undefined));
  const [errors, setErrors] = useState<AppointmentErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const inputs = useRef<Partial<Record<InputKey, TextInputInstance | null>>>({});

  const types = withSaved(APPOINTMENT_TYPES, saved?.appointmentType ?? undefined, (value) => value);
  const durations = withSaved(
    DURATIONS,
    saved?.estimatedDurationMinutes == null ? undefined : String(saved.estimatedDurationMinutes),
    (value) => offsetText(Number(value)),
  );
  const reminderOptions = [...new Set([...REMINDER_OFFSETS, ...offsets])]
    .sort((a, b) => b - a)
    .map((minutes) => ({ value: String(minutes), label: offsetText(minutes) }));
  const current = saved ? offsets : [];
  const detail = (appointmentId: string, notice?: 'reminders') =>
    ({
      pathname: '/elder/[id]/appointments/[appointmentId]',
      params: { id: elderId, appointmentId, ...(notice ? { notice } : {}) },
    }) as const;

  function change(key: AppointmentKey, value: string) {
    setValues({ ...values, [key]: value });
    setErrors({ ...errors, [key]: undefined });
  }

  function reveal(found: AppointmentErrors) {
    setErrors(found);
    const first = INPUT_ORDER.find((key) => found[key] && inputs.current[key]);
    if (first) inputs.current[first]?.focus();
  }

  /** Creates or updates the appointment and returns its id. */
  async function persist() {
    if (!saved) return (await createAppointment(elderId, appointmentBody(values))).appointmentId;
    const changes = appointmentChanges(values, saved);
    if (Object.keys(changes).length) await updateAppointment(saved.appointmentId, changes);
    return saved.appointmentId;
  }

  async function save() {
    const found = validateAppointment(values, saved);
    if (Object.keys(found).length) {
      reveal(found);
      return;
    }
    const plan = reminderPlan(values.reminders, current, !!saved && isMoved(values, saved));
    if (saved && plan === 'keep' && !Object.keys(appointmentChanges(values, saved)).length) {
      leave(detail(saved.appointmentId));
      return;
    }
    setSaving(true);
    setFormError(undefined);

    let appointmentId: string;
    try {
      appointmentId = await persist();
    } catch (caught) {
      const rejected = caught instanceof ApiError ? appointmentServerErrors(caught.errors) : {};
      reveal(rejected);
      if (!Object.keys(rejected).length) {
        setFormError(
          caught instanceof ApiError && caught.status === 409
            ? 'Lịch khám vừa được cập nhật. Quay lại rồi mở lại để sửa trên bản mới nhất.'
            : errorMessage(caught),
        );
      }
      setSaving(false);
      return;
    }

    try {
      if (plan === 'replace') await replaceReminders(appointmentId, values.reminders);
      if (plan === 'clear') await cancelReminders(appointmentId);
    } catch {
      if (!saved) {
        // The appointment exists now; saving the form again would create a second one.
        router.replace(detail(appointmentId, 'reminders'));
        return;
      }
      setFormError('Đã lưu lịch khám nhưng chưa lưu được nhắc lịch. Bấm lưu để thử lại.');
      setSaving(false);
      return;
    }

    if (saved) leave(detail(appointmentId));
    // Replace the form so back from the new appointment returns to the list.
    else router.replace(detail(appointmentId));
  }

  function field(key: InputKey, props: TextFieldProps) {
    return (
      <TextField
        {...props}
        value={values[key]}
        error={errors[key]}
        editable={!saving}
        ref={(input) => {
          inputs.current[key] = input;
        }}
        // The date and time fields put in their own "/" and ":" while the user types.
        onChangeText={(text) =>
          change(key, key === 'date' ? maskDate(text) : key === 'time' ? maskTime(text) : text)
        }
      />
    );
  }

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
      <Card icon="calendar-month" title="Lịch khám">
        {field('title', {
          label: 'Tên lịch khám (bắt buộc)',
          placeholder: 'Ví dụ: Khám tim mạch định kỳ',
          maxLength: 150,
        })}
        <ChoiceChips
          label="Loại khám"
          allowClear
          disabled={saving}
          options={types}
          value={values.appointmentType}
          onChange={(value) => change('appointmentType', value)}
        />
        <View style={styles.pair}>
          <View style={styles.wide}>
            {field('date', {
              label: 'Ngày (bắt buộc)',
              placeholder: 'dd/mm/yyyy',
              keyboardType: 'number-pad',
              maxLength: 10,
            })}
          </View>
          <View style={styles.narrow}>
            {field('time', {
              label: 'Giờ',
              placeholder: '09:00',
              keyboardType: 'number-pad',
              maxLength: 5,
            })}
          </View>
        </View>
        <ChoiceChips
          label="Thời gian dự kiến"
          allowClear
          disabled={saving}
          options={durations}
          value={values.duration}
          onChange={(value) => change('duration', value)}
        />
      </Card>
      <Card icon="health-and-safety" title="Bác sĩ & nơi khám" subtitle="Không bắt buộc">
        <View style={styles.pair}>
          <View style={styles.wide}>
            {field('doctorName', { label: 'Bác sĩ', autoCapitalize: 'words', maxLength: 150 })}
          </View>
          <View style={styles.narrow}>
            {field('specialty', { label: 'Chuyên khoa', placeholder: 'Tim mạch', maxLength: 150 })}
          </View>
        </View>
        {field('facilityName', { label: 'Bệnh viện / phòng khám', maxLength: 200 })}
        {field('facilityAddress', { label: 'Địa chỉ', maxLength: 500 })}
        {field('facilityPhone', {
          label: 'Số điện thoại nơi khám',
          icon: 'call',
          keyboardType: 'phone-pad',
          maxLength: 20,
        })}
      </Card>
      <Card icon="notes" title="Lý do & ghi chú" subtitle="Không bắt buộc">
        {field('reason', { label: 'Lý do khám', maxLength: 500 })}
        {field('notes', {
          label: 'Ghi chú',
          placeholder: 'Ví dụ: Nhịn ăn sáng, mang sổ khám',
          multiline: true,
          maxLength: 2000,
        })}
      </Card>
      <Card icon="notifications" title="Nhắc trước">
        <CheckChips
          label="Nhắc trước"
          labelHidden
          disabled={saving}
          options={reminderOptions}
          value={values.reminders.map(String)}
          onChange={(picked) => setValues({ ...values, reminders: picked.map(Number) })}
        />
      </Card>
      <View style={styles.spacer} />
      <View style={styles.group}>
        {formError ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            {formError}
          </ThemedText>
        ) : null}
        <Button
          label={saving ? 'Đang lưu…' : saved ? 'Lưu thay đổi' : 'Lưu lịch khám'}
          loading={saving}
          onPress={save}
        />
      </View>
    </ScrollView>
  );
}

function Card({
  icon,
  title,
  subtitle,
  children,
}: {
  icon: IconName;
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const theme = useTheme();
  return (
    <ThemedView
      type="surface"
      style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
          <Icon name={icon} color={theme.primary} />
        </View>
        <View style={styles.flex}>
          <ThemedText type="cardTitle" accessibilityRole="header">
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText type="caption" themeColor="textSecondary">
              {subtitle}
            </ThemedText>
          ) : null}
        </View>
      </View>
      <View style={[styles.cardBody, { borderTopColor: theme.border }]}>{children}</View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.three },
  card: { borderRadius: Radius.card, borderWidth: 1, overflow: 'hidden' },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 64,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
  },
  tile: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, minWidth: 0 },
  cardBody: { gap: Spacing.four, padding: Spacing.three, borderTopWidth: 1 },
  pair: { flexDirection: 'row', gap: Spacing.twoHalf },
  wide: { flex: 3, minWidth: 0 },
  narrow: { flex: 2, minWidth: 0 },
  spacer: { flexGrow: 1 },
  group: { gap: Spacing.two },
});
```
Bo `tile` 10 lấy từ artboard, cùng giá trị tile trong `elder-form.tsx`; nếu file đó dùng token thì dùng cùng token.

**Mã lỗi giờ đã qua (Task 0 Bước 3):** nếu backend trả lỗi không có `errors[].field` cho giờ đã qua, thêm trong nhánh `catch` của `persist`, trước `reveal(rejected)`:
```tsx
      if (caught instanceof ApiError && caught.code === '<mã ghi ở Task 0>') {
        rejected.date = 'Chọn ngày giờ sau thời điểm hiện tại.';
      }
```
(đổi `const rejected` thành `const rejected: AppointmentErrors = …`). Có `field` rồi thì không cần.

- [x] **Bước 3: Route Thêm.** `src/app/(app)/elder/[id]/appointments/new.tsx`:
```tsx
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppointmentForm } from '@/components/appointment-form';
import { ErrorNotice } from '@/components/error-notice';
import { Skeleton } from '@/components/skeleton';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing } from '@/constants/theme';
import { canEdit, getElderProfile, type ElderProfileDetail } from '@/services/api';
import { errorMessage } from '@/utils/api-request';

export default function NewAppointmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [elder, setElder] = useState<ElderProfileDetail>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getElderProfile(id).then(
      (found) => {
        if (active) setElder(found);
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
    return () => {
      active = false;
    };
  }, [id, attempt]);

  if (elder && !canEdit(elder.currentUserRole)) {
    return <Redirect href={{ pathname: '/schedule', params: { view: 'appointments' } }} />;
  }

  return (
    <ThemedView style={styles.screen}>
      {elder ? (
        <AppointmentForm elderId={id} />
      ) : (
        <View style={styles.content}>
          {error ? (
            <ErrorNotice
              message={error}
              onRetry={() => {
                setError(undefined);
                setAttempt((count) => count + 1);
              }}
            />
          ) : (
            <View accessible accessibilityLabel="Đang tải" style={styles.loading}>
              <Skeleton width="100%" height={280} radius={Radius.card} />
              <Skeleton width="100%" height={200} radius={Radius.card} />
            </View>
          )}
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.three },
  loading: { gap: Spacing.three },
});
```

- [x] **Bước 4: Route Sửa.** `src/app/(app)/elder/[id]/appointments/[appointmentId]/edit.tsx`: giống Bước 3, khác ở chỗ đọc
```tsx
  const { id, appointmentId } = useLocalSearchParams<{ id: string; appointmentId: string }>();
  const [data, setData] = useState<{
    elder: ElderProfileDetail;
    appointment: Appointment;
    reminders: AppointmentReminder[];
  }>();
  …
    // The form needs the current reminders to know what changed, so they are not optional here.
    Promise.all([getElderProfile(id), getAppointment(appointmentId), getReminders(appointmentId)]).then(
      ([elder, appointment, reminders]) => {
        if (active) setData({ elder, appointment, reminders });
      },
      (caught: unknown) => {
        if (active) setError(errorMessage(caught));
      },
    );
  }, [id, appointmentId, attempt]);

  if (data && (!canEdit(data.elder.currentUserRole) || data.appointment.status !== 'SCHEDULED')) {
    return (
      <Redirect
        href={{ pathname: '/elder/[id]/appointments/[appointmentId]', params: { id, appointmentId } }}
      />
    );
  }
  …
      {data ? (
        <AppointmentForm
          elderId={id}
          saved={data.appointment}
          offsets={configuredOffsets(data.reminders)}
        />
      ) : ( …loading / error như Bước 3… )}
```
Import thêm `getAppointment`, `getReminders`, `type Appointment`, `type AppointmentReminder` từ `@/services/api` và `configuredOffsets` từ `@/utils/appointments`.

- [x] **Bước 5: Tiêu đề.** `src/app/(app)/_layout.tsx`, cạnh màn Chi tiết của Task 3:
```tsx
      <Stack.Screen
        name="elder/[id]/appointments/new"
        options={{ ...formHeader, title: 'Thêm lịch khám' }}
      />
      <Stack.Screen
        name="elder/[id]/appointments/[appointmentId]/edit"
        options={{ ...formHeader, title: 'Sửa lịch khám' }}
      />
```

- [x] **Bước 6: Nối các nút** (chạy dev server một lần để sinh typed routes trước):
  - **Chi tiết** (`[appointmentId]/index.tsx`): import `router`, `Stack` từ `expo-router`. Thêm ngay đầu `ThemedView`:
```tsx
      <Stack.Screen
        options={{
          headerRight: editable
            ? () => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sửa lịch khám"
                  hitSlop={8}
                  style={styles.headerButton}
                  onPress={edit}>
                  <ThemedText type="label" themeColor="primary">
                    Sửa
                  </ThemedText>
                </Pressable>
              )
            : undefined,
        }}
      />
```
  với `const edit = () => router.push({ pathname: '/elder/[id]/appointments/[appointmentId]/edit', params: { id, appointmentId } });` và style `headerButton: { minWidth: 44, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }`. Thay comment `{/* Task 4 puts "Đổi" here. */}` bằng:
```tsx
                  {editable ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Đổi nhắc lịch"
                      hitSlop={8}
                      style={styles.headerButton}
                      onPress={edit}>
                      <ThemedText type="label" themeColor="primary">
                        Đổi
                      </ThemedText>
                    </Pressable>
                  ) : null}
```
  - **Danh sách** (`appointment-pane.tsx`): import `canEdit`; `const add = () => router.push({ pathname: '/elder/[id]/appointments/new', params: { id: elder.id } });`. `EmptyState` nhận `action={status === 'SCHEDULED' && canEdit(elder.currentUserRole) ? { label: 'Thêm lịch khám', onPress: add } : undefined}`. Cuối danh sách, khi `status === 'SCHEDULED' && canEdit(elder.currentUserRole) && list.items.length > 0`: `<Button variant="outline" label="Thêm lịch khám" onPress={add} />`.

- [ ] **Bước 7: Kiểm tra**
  - `npm run check:appointments; if ($?) { npx tsc --noEmit }; if ($?) { npx expo lint }`
  - Playwright 390 px light + dark, backend thật, hồ sơ kiểm thử:
    - Thêm: bấm Lưu khi trống → lỗi dưới "Tên lịch khám" và "Ngày", focus ô tên. Gõ `24102026` → `24/10/2026`, `0930` → `09:30`. Ngày giờ đã qua → "Chọn ngày giờ sau thời điểm hiện tại." Số điện thoại `12ab` → lỗi. Điền "Kiểm thử E6 form", ngày mai 09:30, Tái khám, 2 giờ, nhắc 1 ngày + 30 phút → "Đang lưu…" → mở Chi tiết (Back về danh sách, không về form), "09:30 - 11:30", 2 dòng nhắc.
    - Sửa: "Sửa" → form điền sẵn, nhắc đúng chip. Không đổi gì, Lưu → quay lại, không request (xem network). Đổi giờ → network có `PATCH` chỉ `appointmentAt` và `PUT …/reminders`; Chi tiết có mốc mới. Bỏ hết chip nhắc → `DELETE …/reminders`, Chi tiết "Chưa đặt nhắc lịch." Xóa thời gian dự kiến → `clearEstimatedDuration: true`, giờ còn "09:30".
    - "Đổi" ở Nhắc lịch mở form sửa. Lịch COMPLETED/CANCELLED không có "Sửa"/"Đổi"; mở thẳng route sửa của lịch đó (bấm từ app không được, kiểm bằng `router.push` trong console nếu được) → về Chi tiết.
    - Danh sách: "Thêm lịch khám" ở chip Sắp tới, ẩn ở Đã khám/Đã hủy; quay lại tab thấy lịch mới.
    - Nhắc lịch lỗi sau khi tạo: chặn `PUT …/reminders` bằng `playwright-cli` route/offline nếu làm được → Chi tiết có câu "Đã lưu lịch khám nhưng chưa đặt được nhắc lịch…". Không làm được thì ghi chưa kiểm.
    - Bàn phím số, `automaticallyAdjustKeyboardInsets` chỉ kiểm được trên thiết bị: ghi chưa kiểm.

_Bước 7 chưa tick. Đã qua: lỗi form Thêm, mặt nạ ngày/giờ, ngày đã qua, số điện thoại sai, chú thích mốc đã qua, tạo lịch "Kiểm thử E6 form" và mở Chi tiết, Sửa điền sẵn, lưu không đổi không request, bỏ hết chip nhắc gọi `DELETE …/reminders`. Bị chặn do `PATCH` 500: sửa giờ + `PUT` nhắc, `clearEstimatedDuration`, sửa lịch COMPLETED/CANCELLED. Chưa kiểm: lỗi `PUT` nhắc sau khi tạo, bàn phím số và `automaticallyAdjustKeyboardInsets` (thiết bị)._

**Commit đề xuất:** `feat(appointments): add and edit appointments with reminders`

---

### Task 5: Tài liệu và kiểm tra cuối

**Files:** Modify `docs/design/README.md`, `AGENTS.md`, plan này.

- [x] **Bước 1: `docs/design/README.md`.** Bảng "Danh sách màn hình": dòng `Appointments` → **Có**; `AppointmentDetail` route `elder/[id]/appointments/[appointmentId]/index.tsx`, **Có**; `AppointmentForm` route `elder/[id]/appointments/new.tsx`, `elder/[id]/appointments/[appointmentId]/edit.tsx`, **Có**. Mục "Lịch trình: Lịch khám" thêm một dòng: "Sắp tới gồm cả lịch SCHEDULED đã qua giờ (pill cam "Chưa đánh dấu đã khám"); chỉ thẻ đầu tiên chưa tới giờ hiện đủ nơi khám, ghi chú, nhắc trước." Mục "Chi tiết lịch khám, Thêm lịch khám" ghi mã loại khám (Quyết định 3) và cách lưu nhắc lịch (Quyết định 6).
- [x] **Bước 2: `AGENTS.md`**, mục "Backend behavior found while building": thêm từng điều Task 0 đo được mà Swagger/tài liệu chưa nói (ví dụ mã "không còn SCHEDULED", `PUT []`, nhắc lịch có tự dời khi đổi giờ không, `complete` không body). Chỉ ghi điều đã đo, kèm ngày.
- [x] **Bước 3: Kiểm tra toàn bộ**
```powershell
npm run check:api; npm run check:format; npm run check:profile-form; npm run check:elder-form; npm run check:medication-form; npm run check:intakes; npm run check:pager; npm run check:avatar; npm run check:appointments
npx tsc --noEmit
npx expo lint
```
  Mỗi lệnh phải exit 0 (PowerShell 5.1 không có `&&`; xem exit code từng lệnh). Playwright một vòng 390 px light + dark: Lịch trình → Lịch khám → Thêm → Chi tiết → Sửa → Đánh dấu đã khám → chip Đã khám; Chi tiết hồ sơ → nút Lịch khám.
- [x] **Bước 4: Dọn dữ liệu.** _(31/10: đã lưu trữ hồ sơ "Kiểm thử E6 31/10" (ff16bfbc…); lịch khám kiểm thử không hủy được do PATCH 500, nằm theo hồ sơ đã lưu trữ.)_ Lưu trữ hồ sơ "Kiểm thử E6 …" (Chi tiết hồ sơ → Lưu trữ hồ sơ). Lịch khám kiểm thử không xóa được qua API; hủy hết lịch còn SCHEDULED của hồ sơ đó trước khi lưu trữ. Không đụng dữ liệu của người dùng.
- [x] **Bước 5:** Viết mục "Kết quả thực thi" cuối file (đã chạy gì, pass/fail, chưa kiểm được gì: native, bàn phím, screen reader, VIEWER thật, lịch đã qua giờ trên backend) và commit message cho từng phần.

**Commit đề xuất:** `docs(appointments): record E6 screens and backend findings`

---

## Việc cần hỏi backend

1. API không có xóa lịch khám: nhập nhầm chỉ hủy được, và lịch hủy vẫn nằm trong "Đã hủy". Có định thêm `DELETE /appointments/{id}` không?
2. `AppointmentReminderReplaceRequest`: Swagger cho `minItems: 0`, `minimum: 0`; tài liệu nói danh sách không rỗng và mỗi số > 0. Đâu đúng? (Task 0 Bước 4 ghi kết quả thật.)
3. Đổi `appointmentAt` có tự tính lại `remindAt` của nhắc lịch PENDING không? (Task 0 Bước 5.) App đang gửi lại `PUT` khi đổi giờ.
4. Mã lỗi khi complete / cancel / sửa / đặt nhắc lịch cho lịch không còn SCHEDULED, và khi `appointmentAt` đã qua, chưa có trong Swagger.
5. Lịch SCHEDULED đã qua giờ không tự chuyển trạng thái. Có định tự đánh dấu (ví dụ sau 1 ngày) không? App đang để người nhà tự bấm "Đánh dấu đã khám".
6. Tài liệu mục 14 nói hiện giờ theo `zoneId`; app hiện theo giờ máy (Quyết định 2). Có cần hỗ trợ người nhà ở múi giờ khác không?
7. Mọi `PATCH /appointments/{id}`, `/complete`, `/cancel` trả 500 `INTERNAL_SERVER_ERROR` ngày 31/10/2026 (kể cả body `{}` hợp lệ và id không tồn tại, trong khi `GET` id đó trả 404; traceId ví dụ `c58d3da5-39f8-413d-a64e-e9e2c99ac982`). Sửa, đánh dấu đã khám, hủy chưa kiểm được đầu cuối; cần sửa rồi đo lại mã "không còn SCHEDULED" và việc đổi giờ có dời nhắc PENDING không.
8. `PUT …/reminders` có mốc đã qua giờ nhắc bị từ chối cả lần (400 `APPOINTMENT_REMINDER_TIME_MUST_BE_FUTURE`); app bỏ các mốc đó trước khi gửi. `facilityPhone: ""` bị 400 `Pattern` nên không xóa được số đã lưu. Có định đổi hai hành vi này không?

## Tự rà soát

- Tài liệu backend mục 9 (CRUD, complete, cancel, list có lọc, PATCH giữ field không gửi, `clearEstimatedDuration`, giờ phải ở tương lai, `facilityPhone` pattern) → Task 1 (`validateAppointment`, `appointmentBody`, `appointmentChanges`) + Task 3 + Task 4. Mục 9.2 (chỉ SCHEDULED được sửa, đặt nhắc, complete/cancel) → `editable` ở Task 3, `Redirect` ở Task 4.
- Mục 10 (PUT thay toàn bộ, chỉ SCHEDULED, trạng thái PENDING/TRIGGERED/CANCELLED, không polling) → `reminderPlan`, `reminderRow`, `configuredOffsets` (Task 1), Chi tiết (Task 3), form (Task 4).
- Mục 13 (refresh sau tạo/sửa/complete/cancel/PUT/DELETE) → danh sách đọc lại khi focus (Task 2), Chi tiết đọc lại khi focus và sau thao tác (Task 3).
- Mục 14 (ISO UTC, hiện rõ múi giờ) → Quyết định 2 (ponytail), câu hỏi backend 6.
- README "Lịch trình: Lịch khám" (chip lọc, card, "Nhắc trước") → Task 2. "Chi tiết lịch khám, Thêm lịch khám" (form, chip thời lượng, chip nhắc trước, TRIGGERED/PENDING, complete, cancel có lý do, chỉ hiện khi SCHEDULED) → Task 3, 4.
- Tên khớp giữa các task: `AppointmentPane`, `AppointmentCard.onPress`, `configuredOffsets`, `reminderPlan`, `isMoved`, `CheckChips`, `labelHidden`, `cancelLabel`, `notice=reminders`.
- Code Task 1 đã chạy thử ngoài repo ngày 31/10/2026 (Node 24.18): check pass ở múi giờ máy, `America/New_York` và `Asia/Ho_Chi_Minh`; `tsc --noEmit` sạch với type thật của `src/services/api.ts` và `src/components/status-pill.tsx` (file chép tạm vào repo rồi xóa). Code Task 2–4 chưa chạy; các bước "Kiểm tra" của từng task là chỗ xác nhận.

## Kết quả Task 0

Đo ngày 31/10/2026, 14:02–14:08 (Asia/Ho_Chi_Minh), bằng Playwright Chrome có giao diện, người dùng đã đăng nhập sẵn. Gọi hàm API của app (tạo hồ sơ) và `fetch` với access token của phiên qua console (token không in ra). Không sửa mã ứng dụng. Mọi lịch khám nằm trên hồ sơ kiểm thử, không đụng dữ liệu của người dùng.

**Kết luận chính (đọc trước):**
- **Mọi `PATCH` trên lịch khám đều trả 500 `INTERNAL_SERVER_ERROR`** (`PATCH /appointments/{id}`, `/complete`, `/cancel`), kể cả body hợp lệ tối thiểu `{}`, và kể cả id không tồn tại (trong khi `GET` id đó trả 404 `MEDICAL_APPOINTMENT_NOT_FOUND`). Validation chạy trước nên body sai vẫn trả 400 đúng. `PATCH` của thuốc, liều (`/taken`) và `PUT …/reminders` với id lạ trả 404 đúng mã, nên lỗi riêng ở ba endpoint này. Lặp lại lúc 14:07 vẫn 500. Đây là lỗi backend (xem "Việc cần hỏi backend"). Hệ quả: **không đo được** Bước 5, phần lớn Bước 6, Bước 8 (mã "không còn SCHEDULED"), Bước 9; không tạo được lịch COMPLETED/CANCELLED nên fixture C, D chưa đúng trạng thái.
- Lịch khám hiện chỉ tạo và xem được; sửa, hoàn thành, hủy chưa dùng được với backend hiện tại.

**Hồ sơ kiểm thử:** "Kiểm thử E6 31/10", `elderProfileId` = `ff16bfbc-b8b7-44e4-bdb2-7a384beecdd8` (không lưu trữ). Tên khác "Test lịch khám" trong brief theo yêu cầu của người điều phối.

**Bước 1:** Tạo qua `createElderProfile` của app (fullName, dateOfBirth 1950-01-01, gender Nam, creatorRelationshipType): thành công.

**Bước 2:** `POST /appointments?elderProfileId=` đủ field, `appointmentAt` `2026-11-01T09:00:00+07:00` → **201** `SUCCESS`, `status: "SCHEDULED"`, `zoneId: "Asia/Ho_Chi_Minh"`. Response trả `appointmentAt` đã đổi sang **UTC** `2026-11-01T02:00:00Z` (không giữ offset +07:00; app phải đổi lại bằng `zoneId`). **Giây được giữ**: gửi `…T09:00:30+07:00` nhận `2026-11-25T02:00:30Z`. `completedAt`, `cancelledAt`, `cancellationReason` là `null`.

**Bước 3** (cả ba: HTTP **400**, `code: "VALIDATION_FAILED"`, có `errors[]`):
- `appointmentAt` 1 giờ trước → `errors[0].field = "appointmentAt"`, `code: "Future"`, `message: "MEDICAL_APPOINTMENT_AT_MUST_BE_FUTURE"`.
- `facilityPhone: "12ab"` → `field: "facilityPhone"`, `code: "Pattern"`, `message: "MEDICAL_APPOINTMENT_FACILITY_PHONE_INVALID"`.
- `title: "   "` → `field: "title"`, `code: "NotBlank"`, `message: "MEDICAL_APPOINTMENT_TITLE_REQUIRED"`.
- Thêm: `title` 151 ký tự → 400, `field: "title"`, `code: "Size"`, `message: "MEDICAL_APPOINTMENT_TITLE_TOO_LONG"`. `estimatedDurationMinutes: 1` (qua PATCH) → 400, `field: "estimatedDurationMinutes"`, `code: "Min"`, `message: "MEDICAL_APPOINTMENT_DURATION_INVALID"`.
- Tạo với chuỗi rỗng: `facilityPhone: ""` → **400** (Pattern, như trên). `notes: ""`, `reason: ""`, `doctorName: ""` → **201**, lưu thành `null`.

**Bước 4** (đo trên lịch A lúc 31/10 14:03; lịch ở 01/11 09:00 nên mốc 1440 phút đã qua):
- `PUT {"offsetMinutes":[1440,60]}` → **400** `APPOINTMENT_REMINDER_TIME_MUST_BE_FUTURE` ("Appointment reminder time must be in the future."), `errors: []`. Cả lần PUT bị từ chối, không tạo nhắc nào (không trả `CANCELLED`).
- `PUT [10080]` → cùng 400 `APPOINTMENT_REMINDER_TIME_MUST_BE_FUTURE`.
- `PUT []` → **400** `VALIDATION_FAILED`, `errors[0].field = "offsetMinutes"`, `code: "NotEmpty"`, `message: "APPOINTMENT_REMINDER_OFFSETS_REQUIRED"`. Không xóa hết; vẫn dùng `DELETE` cho tập rỗng.
- `PUT [30,60]` → **200** `SUCCESS`; response sắp theo `offsetMinutes` giảm dần (60 trước 30), `remindAt` = `appointmentAt − offset` (UTC), `status: PENDING`.
- `DELETE …/reminders` → **200** ("Pending appointment reminders cancelled successfully"), `data: null`. `GET …/reminders` sau đó: cả hai bản ghi còn lại với `status: CANCELLED` (không bị xóa).
- Lịch A2 (02/11 09:00) với `PUT [1440,60]`: 200, `remindAt` `2026-11-01T02:00:00Z` (1440) và `2026-11-02T01:00:00Z` (60), cùng `PENDING`.

**Bước 5: KHÔNG ĐO ĐƯỢC.** `PATCH appointmentAt` (có/không `zoneId`, dạng `+07:00` hoặc `Z`) → 500 `INTERNAL_SERVER_ERROR`. Lịch và nhắc không đổi (GET xác nhận `appointmentAt` cũ, nhắc PENDING giữ `remindAt` cũ). Chưa biết backend có tự dời nhắc PENDING hay không; giữ Quyết định 6 (app gửi lại `PUT`) và đo lại khi backend sửa.

**Bước 6: phần đo được.**
- `PATCH {"facilityPhone":""}` → **400** `VALIDATION_FAILED`, `field: "facilityPhone"`, `code: "Pattern"` (validation chạy trước lỗi 500). Chuỗi rỗng bị từ chối ở cả tạo lẫn sửa.
- `PATCH {"notes":""}` và `PATCH {"clearEstimatedDuration":true}` → 500 (không đo được kết quả). Ở tạo mới `notes: ""` thành `null`.

**Bước 7:** `GET /appointments?elderProfileId=&status=SCHEDULED&sort=appointmentAt,asc&size=20` **không** `from`/`to` → **200**, thứ tự đúng tăng dần theo `appointmentAt`; `sort=appointmentAt,desc` → 200, đúng giảm dần. Không `status` → 200, trả mọi lịch. `status=COMPLETED&sort=appointmentAt,desc` → 200, `totalElements: 0` (chưa có lịch COMPLETED vì không hoàn thành được). Gửi `from` thiếu `to` → 400 (khớp AGENTS.md).

**Bước 8:** Lịch thứ hai "Kiểm thử C đã khám" (07/11 14:30) tạo 201. `PATCH …/complete` không body → **500** `INTERNAL_SERVER_ERROR` (không phải `MALFORMED_JSON`); gọi lần hai, `cancel {}`, `PATCH title`: cùng 500, nên **không đo được mã "không còn SCHEDULED"**. `PUT …/reminders` và `DELETE …/reminders` trên lịch còn SCHEDULED: 200. Lịch C vẫn SCHEDULED, nên `PUT` trên lịch COMPLETED chưa đo được.

**Bước 9: KHÔNG ĐO ĐƯỢC.** Lịch D (12/11) với `cancel {"cancellationReason":"Kiểm thử"}` và lịch F (13/11) với `cancel {}` → cùng 500. Nhắc PENDING của D vẫn `PENDING`.

**Bước 10: một phần.** Fixture trên hồ sơ kiểm thử (tất cả hiện SCHEDULED):

| Vai trò | Tiêu đề | appointmentId | Giờ (UTC) |
|---|---|---|---|
| A (đủ field, nhắc `[1440,60]` PENDING) | Kiểm thử A2 tái khám tim mạch | `6e4bc488-45a0-4327-81e3-9fe25fb54315` | 2026-11-02T02:00:00Z |
| B (chỉ title, facilityName, specialty) | Kiểm thử B khám tổng quát | `1013da75-98da-424b-9d85-29d4e23db259` | 2026-11-08T02:00:00Z |
| C (chưa COMPLETED được) | Kiểm thử C đã khám | `91d15b5c-08e5-4d53-b510-d528a541322e` | 2026-11-07T07:30:00Z |
| D (chưa CANCELLED được) | Kiểm thử D đã hủy | `438d02cb-9980-48d3-88bd-0684dcd36fd0` | 2026-11-12T03:00:00Z |
| E (title đúng 150 ký tự, notes 1559 ký tự, tên cơ sở và địa chỉ dài) | Kiểm thử E tên rất dài … | `506cbf62-5528-4fdf-a8cb-88d1efdced3a` | 2026-11-15T01:15:00Z |

Lịch thừa trên cùng hồ sơ (không dọn được vì không hủy được): "Kiểm thử A tái khám tim mạch" `51dae5b5-4b77-48ff-845f-424ec0dbd8f8` (01/11 09:00, nhắc đã CANCELLED), "Kiểm thử F hủy không lý do" `25170b19-bcb2-4377-81f3-f9e224f5fe5f`, "Kiểm thử tạm notes rỗng" `55c780c5-71e6-42ca-a1a8-096ca3debf34`, "Kiểm thử tạm giây" `15f4e1f4-9b16-4dca-8d49-889826d4bd85`. Trạng thái COMPLETED, CANCELLED có lý do và SCHEDULED đã qua giờ chỉ kiểm bằng dữ liệu giả cho tới khi backend sửa `PATCH`.

**Bước 11: hệ quả cho các task sau**
1. **`NOT_SCHEDULED`:** chưa có mã. `complete`, `cancel`, `PATCH` đều 500 nên chưa quan sát được mã "lịch không còn SCHEDULED". Task 3 chưa có chuỗi để so; ghi mã khi backend sửa, tạm dùng thông báo chung của `errorMessage()`.
2. **Giờ đã qua khi tạo:** HTTP 400 `VALIDATION_FAILED`, `errors[0].field = "appointmentAt"`, `code: "Future"`, `message: "MEDICAL_APPOINTMENT_AT_MUST_BE_FUTURE"`. Task 4 đưa lỗi này về ô Ngày. Ngoài ra nhắc có mốc đã qua: 400 `APPOINTMENT_REMINDER_TIME_MUST_BE_FUTURE` (không có `errors[]`), cả lần PUT bị từ chối, nên không gửi các mốc đã qua (hoặc hiện lỗi này dưới chip nhắc).
3. **`facilityPhone: ""` bị từ chối:** có, 400 `Pattern` ở cả tạo và PATCH. Task 1 (Bước 3) bỏ field trống khỏi body tạo; ở sửa, xóa số điện thoại chưa làm được (`""` bị Pattern chặn, các PATCH khác 500), ghi là giới hạn đã biết.
4. **`PUT []`:** 400 `VALIDATION_FAILED`, `field: "offsetMinutes"`, `code: "NotEmpty"`, `message: "APPOINTMENT_REMINDER_OFFSETS_REQUIRED"`. Vẫn dùng `DELETE` cho tập rỗng (200, các nhắc PENDING chuyển `CANCELLED`, không bị xóa).

**Việc cần hỏi backend:** `PATCH /api/v1/appointments/{id}`, `/complete`, `/cancel` luôn trả 500 `INTERNAL_SERVER_ERROR` (kể cả id không tồn tại; traceId ví dụ `c58d3da5-39f8-413d-a64e-e9e2c99ac982`). Cần sửa trước khi làm phần sửa, hoàn thành, hủy của Task 3 và 4; sau đó đo lại Bước 5, 6, 8, 9 và hoàn thiện fixture C, D. Hỏi thêm: `PATCH` có tự dời nhắc PENDING khi đổi giờ không; `appointmentAt` trong response luôn ở UTC (`Z`).

## Kết quả thực thi

**Task 0 (đo backend).** Không đổi code. Bước 1-4, 7, 11 xong; Bước 5, 6, 8, 9, 10 bị chặn vì mọi `PATCH /appointments/{id}`, `/complete`, `/cancel` trả 500 (kể cả id không tồn tại). Kết quả ở mục "Kết quả Task 0".

**Task 1 (quy tắc thuần).** `src/utils/appointments.ts`, `scripts/check-appointments.mjs`, `package.json` (script `check:appointments`), `AGENTS.md` (dòng lệnh). Check chạy RED rồi GREEN, thêm một lần với `TZ=America/New_York` và giờ HCM: đều pass.

**Task 2 (segment Lịch khám).** `src/components/appointment-pane.tsx` (mới), `src/components/choice-chips.tsx` (`labelHidden`), `src/components/icon.tsx`, `src/app/(app)/(tabs)/schedule.tsx` (segment đọc từ URL), `src/app/(app)/elder/[id]/index.tsx` (nút tắt Thuốc / Lịch khám).

**Task 3 (Chi tiết).** `src/app/(app)/elder/[id]/appointments/[appointmentId]/index.tsx` (mới), `src/components/confirm-dialog.tsx` (`cancelLabel`), `src/app/(app)/_layout.tsx` (tiêu đề route).

**Task 4 (form Thêm / Sửa).** `src/components/appointment-form.tsx` (mới), `src/components/choice-chips.tsx` (`CheckChips`), routes `appointments/new.tsx` và `[appointmentId]/edit.tsx`, tiêu đề trong `_layout.tsx`, nút "Sửa" / "Đổi" / "Thêm lịch khám".

**Task 5 (tài liệu).** `docs/design/README.md` (ba dòng màn hình, quy tắc), `AGENTS.md` (mục "Backend behavior found while building").

**Quyết định sau Task 0 (từ ledger).**
- Giữ code sửa / hoàn thành / hủy theo Swagger; `PATCH` 500 là lỗi backend, báo backend.
- Bỏ hằng `NOT_SCHEDULED` và nhánh của nó trong Chi tiết; `errorMessage()` lo.
- `facilityPhone: ""` bị backend chặn (Pattern): báo "Chưa xóa được số điện thoại. Nhập số mới." khi xóa số đã lưu, có assert.
- Backend từ chối cả `PUT` nhắc nếu có mốc đã qua: form bỏ các mốc đã qua trước khi gửi và ghi chú dưới chip.
- `appointmentAt` đã qua đã được `appointmentServerErrors` đưa về ô Ngày; `PUT []` là 400 nên dùng `DELETE` cho tập rỗng.
- Sau review cuối: dùng đường dẫn trần `/elder/[id]/appointments/[appointmentId]` (bản `/index` ra "Unmatched Route"); thông báo `notice=reminders` chỉ hiện khi sửa được và xóa khi bấm sửa; `completeAppointment` gửi `{}` như `/taken`; loại khám lưu bằng nhãn ("Tái khám") được đưa về mã khi mở form (RED rồi GREEN).

**Đã chạy (lần cuối, sau sửa review cuối).** `npm run check:api`, `check:format`, `check:profile-form`, `check:elder-form`, `check:medication-form`, `check:intakes`, `check:pager`, `check:avatar`, `check:appointments`, `npx tsc --noEmit`, `npx expo lint`: tất cả exit 0. Trình duyệt (web, 390 px): 11 mục pass, mục đường dẫn `/index` fail đã sửa ở trên; chưa chạy lại trình duyệt sau sửa.

**Chưa kiểm được.** Native (iOS / Android); bàn phím số và `automaticallyAdjustKeyboardInsets`; screen reader; VIEWER thật (chỉ đọc code); sửa, đánh dấu đã khám, hủy lịch chạy tới cùng và hai tab cùng lúc (backend `PATCH` 500); thẻ "Chưa đánh dấu đã khám"; Chi tiết và form Sửa ở chế độ tối; lỗi `PUT` nhắc sau khi tạo; so pixel với artboard; chạy lại trình duyệt sau các sửa cuối (đường dẫn, notice).

**Commit đề xuất.**

```text
feat(appointments): add pure appointment rules and check script
```
Paths: `src/utils/appointments.ts`, `scripts/check-appointments.mjs`, `package.json`.

```text
feat(appointments): list an elder's appointments on the schedule tab
```
Paths: `src/components/appointment-pane.tsx`, `src/components/choice-chips.tsx`, `src/components/icon.tsx`, `src/app/(app)/(tabs)/schedule.tsx`, `src/app/(app)/elder/[id]/index.tsx`.

```text
feat(appointments): show an appointment and let members complete or cancel it
```
Paths: `src/app/(app)/elder/[id]/appointments/[appointmentId]/index.tsx`, `src/components/confirm-dialog.tsx`, `src/app/(app)/_layout.tsx`, `src/services/api.ts`.

```text
feat(appointments): add and edit appointments with reminders
```
Paths: `src/components/appointment-form.tsx`, `src/app/(app)/elder/[id]/appointments/new.tsx`, `src/app/(app)/elder/[id]/appointments/[appointmentId]/edit.tsx`.

```text
docs(appointments): document the appointments epic and backend findings
```
Paths: `AGENTS.md`, `docs/design/README.md`, `docs/superpowers/plans/2026-10-31-appointments.md`.

### Kiểm tra trình duyệt cuối (31/10/2026, sau khi tải lại bundle)
- Bấm thẻ ở Lịch khám mở `/elder/<id>/appointments/<appointmentId>` (không còn `/index`), hiện đủ Chi tiết lịch khám, Sửa, Nhắc lịch, nút thao tác: PASS.
- Sửa mở `…/edit`, điền sẵn; "Loại khám" không còn chip trùng (Tái khám đã chọn): PASS.
- Quay lại danh sách đúng segment: PASS.
- Đã lưu trữ hồ sơ kiểm thử; chỉ còn hồ sơ của người dùng.
