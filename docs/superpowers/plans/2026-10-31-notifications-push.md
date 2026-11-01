# E8 Thông báo & Push: kế hoạch

> **Cho agent thực thi:** đọc `AGENTS.md` (mục "Working from a plan"), spec, plan này và mọi file trong "Bản đồ file" trước khi sửa. Làm **từng task theo thứ tự**, đánh dấu `- [ ]` → `- [x]`. Hết mỗi task: chạy phần "Kiểm tra", **dừng** và báo (đã đổi gì, kết quả lệnh, chưa kiểm tra được gì, commit message đề xuất). Không tự `git commit` / `git push`. Nói chuyện với người dùng bằng tiếng Việt.
>
> REQUIRED SUB-SKILL: superpowers:subagent-driven-development (khuyên dùng) hoặc superpowers:executing-plans.

**Mục tiêu:** hộp thư thông báo, chuông có số chưa đọc trên header các tab, push FCM trên Android (đăng ký thiết bị, nhận ở foreground / background / quit), bấm thông báo mở đúng Chi tiết thuốc hoặc Chi tiết lịch khám, gỡ đăng ký khi đăng xuất.

**Kiến trúc:** mọi hàm API đã có trong `src/services/api.ts`, **không thêm hàm API**. Quy tắc thuần (nhóm ngày, giờ, badge, màu, query của bộ lọc, đích điều hướng) nằm trong `src/utils/notifications.ts` có check Node. Số chưa đọc là store nhỏ `src/services/unread.ts` (đọc bằng `useUnreadCount()`). Điều hướng từ thông báo ở `src/services/notification-links.ts`. Firebase chỉ nằm trong `src/services/push.ts` (bản web `push.web.ts` không làm gì). Layout `(app)` gắn listener push, tải lại số chưa đọc khi app quay lại và hiện banner foreground.

**Tech stack:** Expo SDK 58 (`expo ~58.0.21`), React Native 0.88.1, React 19 (React Compiler bật), Expo Router typed routes, TypeScript strict, `@react-native-firebase/app` + `@react-native-firebase/messaging` 27.x (API modular, Installation ID messaging).

**Spec:** `docs/superpowers/specs/2026-10-31-notifications-push-design.md` (đọc trước, các "Quyết định đã chốt" ở đó là luật của plan này).

**Nguồn khác:**
- `docs/ELCA_Frontend_Medication_Appointment_Notification_Guide.docx`: mục 4, 5, 11, 12, 13, 15, 17.
- `docs/design/artboards/Notifications.dc.html`; `docs/design/README.md` mục "Thông báo (`Notifications`)", "Trang chủ" (badge chuông), "Trạng thái chung", "Trợ năng".
- Swagger `docs/design/api/openapi-2026-10-30.json`: `NotificationResponse`, `PushSubscriptionRegisterRequest`.
- API RN Firebase 27.1.0 đã đọc từ typings: `getMessaging()`, `register(m)`, `unregister(m)`, `onRegistered(m, fn)`, `onMessage(m, fn)`, `onNotificationOpenedApp(m, fn)`, `getInitialNotification(m)`; `RemoteMessage.data?: { [key: string]: string | object }`, `RemoteMessage.notification?.title/body`. Config plugin `@react-native-firebase/messaging` nhận `{ installationIdEnabled: true }`.

## Ràng buộc chung

- Màu, cỡ, bo góc chỉ từ `useTheme()` và `src/constants/theme.ts`; số mới (cỡ badge) thêm vào `theme.ts` trước. Mọi màn chạy light và dark.
- Đang tải là `Skeleton`, lỗi là `ErrorNotice` + "Thử lại", trống là `EmptyState`. Không spinner.
- `emergency` chỉ cho `severity=CRITICAL` (té ngã, SOS). Badge chuông dùng `primary`.
- Vùng chạm ≥ 44 px; nút chỉ có icon có `accessibilityLabel`; chip lọc là radio (`ChoiceChips`).
- Lexend; chữ trên màn tiếng Việt có dấu; code và comment tiếng Anh.
- Dependency mới **chỉ** `@react-native-firebase/app` và `@react-native-firebase/messaging`, cài bằng `npx expo install`. Không thêm `expo-notifications`, `expo-application`.
- `src/utils/notifications.ts` thuần: không import React Native, không import `@/` lúc chạy (chỉ `import type`), không import file `.ts` khác.
- Push chỉ Android. Không chạy trong Expo Go: cần development build (`npx expo run:android`).
- Sau khi thêm route, chạy dev server một lần để Expo sinh lại `.expo/types/router.d.ts` trước `tsc`.
- Dữ liệu tạo để thử đặt tên "Kiểm thử …" và lưu trữ / hủy khi xong. Không đổi dữ liệu của người dùng.

## Quyết định đã chốt

Lấy nguyên từ spec, mục "Quyết định đã chốt" (1–11). Tóm tắt để tra nhanh:

1. Nhắc thuốc → `getIntake(sourceId)` → `/elder/[id]/medications/[medicationId]`.
2. Xin quyền bằng thẻ "Bật thông báo" đầu màn Thông báo (`PermissionsAndroid`, Android 13+), "Mở cài đặt" khi đã bị chặn.
3. Lọc: Tất cả, Chưa đọc (n), Thuốc, Lịch khám. Không có "Khẩn cấp".
4. Push foreground → banner trong app 5 giây + tải lại số chưa đọc.
5. Bảng điều hướng: `APPOINTMENT_REMINDER` (cần `elderProfileId` + `appointmentId`) → Chi tiết lịch khám; `MEDICATION_REMINDER` (cần `sourceId`) → Chi tiết thuốc; còn lại → `/notifications`.
6. Bấm một dòng: đổi sang đã đọc ngay, `markNotificationRead` (lỗi bỏ qua), rồi điều hướng. Push có `notificationId` cũng đánh dấu đã đọc. "Đọc tất cả" ẩn khi 0.
7. Đăng ký: khi đã đăng nhập và có quyền → `register()`; `onRegistered(fid)` → `registerPushSubscription`. `deviceId` UUID trong SecureStore `elca_device_id`.
8. Đăng xuất từ nút: `removePushSubscription` → `unregister` → `signOut`, mỗi bước tối đa 5 giây, lỗi không chặn.
9. Mở từ push khi app đã tắt: chỉ xử lý một lần, sau khi đã đăng nhập.
10. Web: `push.web.ts` rỗng; hộp thư và chuông vẫn chạy.
11. Số chưa đọc: tải khi layout `(app)` gắn, app về foreground, màn Thông báo được focus, sau đọc / đọc tất cả, khi có push foreground. Badge ẩn khi 0, "9+" khi > 9.

## Bản đồ file

| File | Việc | Task |
|---|---|---|
| `src/utils/notifications.ts` | **Mới.** Quy tắc thuần | 1 |
| `scripts/check-notifications.mjs` | **Mới.** Check thuần | 1 |
| `package.json` | Script `check:notifications`; Task 4 thêm 2 gói Firebase | 1, 4 |
| `AGENTS.md` | Thêm `check:notifications` vào danh sách script | 1 |
| `src/services/unread.ts` | **Mới.** Store số chưa đọc | 2 |
| `src/hooks/use-unread-count.ts` | **Mới.** `useUnreadCount()` | 2 |
| `src/services/notification-links.ts` | **Mới.** `openNotification()`, `openFromPush()` | 2 |
| `src/app/(app)/notifications.tsx` | **Mới.** Màn Thông báo | 2 |
| `src/app/(app)/_layout.tsx` | Khai báo màn; tải số chưa đọc (Task 2); push + banner (Task 5) | 2, 5 |
| `src/constants/theme.ts` | Token `Badge` | 3 |
| `src/components/elder-switcher-header.tsx` | Chuông + badge | 3 |
| `app.json` | Plugin Firebase, `googleServicesFile`, quyền `POST_NOTIFICATIONS` | 4 |
| `src/services/push.ts`, `src/services/push.web.ts` | **Mới.** Firebase, quyền, đăng ký, nhận, đăng xuất | 4, 5, 6 |
| `src/components/push-prompt.tsx` | **Mới.** Thẻ "Bật thông báo" | 4 |
| `src/components/icon.tsx` | Icon `close` | 5 |
| `src/components/notification-banner.tsx` | **Mới.** Banner foreground | 5 |
| `src/app/(app)/(tabs)/profile.tsx`, `src/app/_layout.tsx` | Nút Đăng xuất dùng `signOutWithPush` | 6 |
| `docs/design/README.md` | Bảng route, trạng thái màn, câu hỏi backend | 7 |

---

## Task 0: Đo backend (không sửa code)

Dùng Swagger production (`${EXPO_PUBLIC_BACKEND_URL}/swagger-ui/index.html`) với tài khoản của người dùng, hoặc log `[api-debug]` nếu còn. Người dùng tự đăng nhập; không gõ mật khẩu. Ghi kết quả vào cuối task này.

- [ ] **Bước 1:** `GET /api/v1/notifications?page=0&size=20`. Ghi: có item nào không; với mỗi `type` gặp được, `data` chứa những khóa nào, giá trị là chuỗi hay kiểu khác; `elderProfileName`, `occurredAt` có giá trị không. (Lịch khám thử có mốc nhắc đã qua giờ sẽ có `APPOINTMENT_REMINDER`.)
- [ ] **Bước 2:** `GET …/notifications?read=false`, `…?type=MEDICATION_REMINDER`, `…?type=APPOINTMENT_REMINDER`: 200? lọc đúng?
- [ ] **Bước 3:** `GET …/notifications/unread-count` → shape. `PATCH …/{id}/read` hai lần trên cùng id: lần hai 200 (idempotent)? Count giảm đúng 1? `PATCH …/read-all` → `updatedCount`.
- [ ] **Bước 4:** Với một `MEDICATION_REMINDER` (nếu có): `GET /medication-intakes/{sourceId}` trả `medicationId`, `elderProfileId`?
- [ ] **Bước 5:** `GET /push-subscriptions?status=ACTIVE` → danh sách hiện tại (để so sau Task 4).
- [ ] **Bước 6:** Ghi kết quả dưới đây. Nếu `data` không có `appointmentId` / `elderProfileId` cho `APPOINTMENT_REMINDER`, **dừng và báo**: Quyết định 5 phải đổi (ví dụ đọc `getReminders` không được vì `sourceId` là `reminderId` không có API theo id).

**Kiểm tra:** không có lệnh; báo cáo là bảng kết quả 6 bước.

_Kết quả Task 0 (đo trên máy ảo 01/11/2026, qua hành vi app):_ hộp thư có 45 mục, chỉ hai loại `MEDICATION_REMINDER` và `APPOINTMENT_REMINDER`, `title` là tiếng Anh do backend soạn. Bấm mục nhắc thuốc mở Chi tiết thuốc, bấm mục nhắc lịch khám mở Chi tiết lịch khám, nên `data` có đủ `appointmentId` và `elderProfileId`. Thuốc đã bị xóa thì ở lại hộp thư (fallback). Đọc từng mục làm badge giảm 1. Chưa đo trực tiếp kiểu giá trị trong `data` và việc gọi read hai lần.

---

## Task 1: Quy tắc thuần và check

**Files:**
- Create: `src/utils/notifications.ts`
- Create: `scripts/check-notifications.mjs`
- Modify: `package.json` (scripts), `AGENTS.md` (danh sách check script)

**Interfaces — Produces:**
- `type Filter = 'ALL' | 'UNREAD' | 'MEDICATION_REMINDER' | 'APPOINTMENT_REMINDER'`
- `FILTERS: { value: Filter; label: string }[]`
- `filterQuery(filter: Filter): { read?: boolean; type?: NotificationType }`
- `dayGroup(dateTime: string, now?: Date): 'Hôm nay' | 'Hôm qua' | 'Trước đó'`
- `timeText(dateTime: string, now?: Date): string`
- `groupByDay<T extends { occurredAt: string }>(items: T[], now?: Date): { title: DayGroup; items: T[] }[]`
- `badgeText(count: number): string | undefined`
- `severityTone(severity: AppNotification['severity']): 'primary' | 'warning' | 'emergency'`
- `typeIcon(type: NotificationType): 'medication' | 'calendar-month' | 'notifications'`
- `subline(item, now?): string`, `notificationLabel(item, read: boolean, now?): string`
- `type NotificationTarget = { kind: 'appointment'; elderId: string; appointmentId: string } | { kind: 'intake'; intakeId: string } | { kind: 'inbox' }`
- `notificationTarget(source: Record<string, unknown> | undefined): NotificationTarget`
- `inboxSource(item): Record<string, unknown>`

- [x] **Bước 1: Viết check trước** — `scripts/check-notifications.mjs`:

```js
import assert from 'node:assert/strict';

import {
  badgeText,
  dayGroup,
  filterQuery,
  FILTERS,
  groupByDay,
  inboxSource,
  notificationLabel,
  notificationTarget,
  severityTone,
  subline,
  timeText,
  typeIcon,
} from '../src/utils/notifications.ts';

// Local times, so the checks pass in any time zone.
const at = (day, hours, minutes = 0) => new Date(2026, 9, day, hours, minutes).toISOString();
const now = new Date(2026, 9, 31, 10, 0);

// Day groups, around midnight.
assert.equal(dayGroup(at(31, 0, 0), now), 'Hôm nay');
assert.equal(dayGroup(at(31, 23, 59), now), 'Hôm nay');
assert.equal(dayGroup(at(30, 23, 59), now), 'Hôm qua');
assert.equal(dayGroup(at(30, 0, 0), now), 'Hôm qua');
assert.equal(dayGroup(at(29, 23, 59), now), 'Trước đó');

// Time: HH:mm today and yesterday, dd/MM before.
assert.equal(timeText(at(31, 7, 5), now), '07:05');
assert.equal(timeText(at(30, 16, 42), now), '16:42');
assert.equal(timeText(at(20, 9, 0), now), '20/10');

// Grouping keeps the list order (the backend sends newest first).
const items = [
  { id: 'a', occurredAt: at(31, 9) },
  { id: 'b', occurredAt: at(31, 7) },
  { id: 'c', occurredAt: at(30, 16) },
  { id: 'd', occurredAt: at(20, 20) },
];
assert.deepEqual(
  groupByDay(items, now).map((group) => [group.title, group.items.map((item) => item.id)]),
  [
    ['Hôm nay', ['a', 'b']],
    ['Hôm qua', ['c']],
    ['Trước đó', ['d']],
  ],
);
assert.deepEqual(groupByDay([], now), []);

// Badge.
assert.equal(badgeText(0), undefined);
assert.equal(badgeText(-1), undefined);
assert.equal(badgeText(1), '1');
assert.equal(badgeText(9), '9');
assert.equal(badgeText(10), '9+');

// Colour and icon.
assert.equal(severityTone('INFO'), 'primary');
assert.equal(severityTone('WARNING'), 'warning');
assert.equal(severityTone('CRITICAL'), 'emergency');
assert.equal(typeIcon('MEDICATION_REMINDER'), 'medication');
assert.equal(typeIcon('APPOINTMENT_REMINDER'), 'calendar-month');
assert.equal(typeIcon('FALL_ALERT'), 'notifications');

// Filters.
assert.deepEqual(FILTERS.map((filter) => filter.label), ['Tất cả', 'Chưa đọc', 'Thuốc', 'Lịch khám']);
assert.deepEqual(filterQuery('ALL'), {});
assert.deepEqual(filterQuery('UNREAD'), { read: false });
assert.deepEqual(filterQuery('MEDICATION_REMINDER'), { type: 'MEDICATION_REMINDER' });
assert.deepEqual(filterQuery('APPOINTMENT_REMINDER'), { type: 'APPOINTMENT_REMINDER' });

// Rows.
const item = {
  notificationId: 'n-1',
  elderProfileId: 'elder-1',
  elderProfileName: 'Lê Thị Lan',
  type: 'APPOINTMENT_REMINDER',
  severity: 'INFO',
  sourceType: 'APPOINTMENT_REMINDER',
  sourceId: 'reminder-1',
  title: 'Nhắc lịch khám ngày mai',
  body: 'Khám tim mạch định kỳ lúc 09:00.',
  data: { appointmentId: 'appt-1' },
  occurredAt: at(31, 9),
  createdAt: at(31, 9),
  readAt: null,
  read: false,
};
assert.equal(subline(item, now), 'Lê Thị Lan • 09:00');
assert.equal(subline({ ...item, elderProfileName: null }, now), '09:00');
assert.equal(
  notificationLabel(item, false, now),
  'Chưa đọc. Nhắc lịch khám ngày mai. Khám tim mạch định kỳ lúc 09:00.. Lê Thị Lan • 09:00',
);
assert.equal(
  notificationLabel({ ...item, body: null }, true, now),
  'Nhắc lịch khám ngày mai. Lê Thị Lan • 09:00',
);

// Where a notification opens.
assert.deepEqual(notificationTarget(inboxSource(item)), {
  kind: 'appointment',
  elderId: 'elder-1',
  appointmentId: 'appt-1',
});
// A push carries everything as strings in data.
assert.deepEqual(
  notificationTarget({
    notificationId: 'n-1',
    type: 'APPOINTMENT_REMINDER',
    sourceId: 'reminder-1',
    appointmentId: ' appt-1 ',
    elderProfileId: 'elder-1',
  }),
  { kind: 'appointment', elderId: 'elder-1', appointmentId: 'appt-1' },
);
assert.deepEqual(
  notificationTarget({ type: 'MEDICATION_REMINDER', sourceId: 'intake-1', elderProfileId: 'elder-1' }),
  { kind: 'intake', intakeId: 'intake-1' },
);
// Missing keys, other types, or nothing at all fall back to the inbox.
assert.deepEqual(notificationTarget({ type: 'APPOINTMENT_REMINDER', sourceId: 'reminder-1' }), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 'MEDICATION_REMINDER' }), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 'MEDICATION_REMINDER', sourceId: '' }), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 'FALL_ALERT', sourceId: 'x' }), { kind: 'inbox' });
assert.deepEqual(notificationTarget(undefined), { kind: 'inbox' });
assert.deepEqual(notificationTarget({ type: 42 }), { kind: 'inbox' });
// The item's own fields win over data; null fields do not erase data's keys.
assert.deepEqual(
  inboxSource({ ...item, elderProfileId: null, data: { elderProfileId: 'elder-2', appointmentId: 'appt-1' } }),
  { elderProfileId: 'elder-2', appointmentId: 'appt-1', type: 'APPOINTMENT_REMINDER', sourceId: 'reminder-1' },
);
assert.deepEqual(inboxSource({ ...item, data: null }), {
  type: 'APPOINTMENT_REMINDER',
  sourceId: 'reminder-1',
  elderProfileId: 'elder-1',
});

console.log('notifications: all checks passed');
```

Thêm vào `package.json` → `scripts`, sau `check:appointments`:

```json
"check:notifications": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/check-notifications.mjs"
```

- [x] **Bước 2: Chạy và thấy check hỏng**

Run: `npm run check:notifications`
Expected: FAIL, `Cannot find module …/src/utils/notifications.ts`.

- [x] **Bước 3: Viết `src/utils/notifications.ts`**

```ts
// Rules of the notification inbox and of opening a notification: day groups, times, the badge,
// colours, filter queries and where a tap leads. NotificationResponse in
// docs/design/api/openapi-2026-10-30.json; the push payload in the notification guide, section 11.2.
// Pure on purpose (no React Native or `@/` imports at run time): scripts/check-notifications.mjs
// runs it in Node. Node runs the file as it is and tsc refuses `.ts` import paths, so the small
// date helpers it shares with format.ts are repeated.

import type { AppNotification, NotificationType } from '@/services/api';

const DAY = 86_400_000;
const pad = (value: number) => String(value).padStart(2, '0');

/** Calendar days from `at` back to `now`, on the device's calendar. Rounding absorbs a DST hour. */
function daysBefore(now: Date, at: Date) {
  const midnight = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((midnight(now) - midnight(at)) / DAY);
}

export type DayGroup = 'Hôm nay' | 'Hôm qua' | 'Trước đó';

/** The heading a notification sits under. A time ahead of the device clock counts as today. */
export function dayGroup(dateTime: string, now = new Date()): DayGroup {
  const days = daysBefore(now, new Date(dateTime));
  if (days <= 0) return 'Hôm nay';
  return days === 1 ? 'Hôm qua' : 'Trước đó';
}

/** "07:05" today and yesterday, "20/10" before. */
export function timeText(dateTime: string, now = new Date()) {
  const at = new Date(dateTime);
  return dayGroup(dateTime, now) === 'Trước đó'
    ? `${pad(at.getDate())}/${pad(at.getMonth() + 1)}`
    : `${pad(at.getHours())}:${pad(at.getMinutes())}`;
}

/** Consecutive items under their day heading. The list order (newest first) is kept. */
export function groupByDay<T extends { occurredAt: string }>(items: T[], now = new Date()) {
  const groups: { title: DayGroup; items: T[] }[] = [];
  for (const item of items) {
    const title = dayGroup(item.occurredAt, now);
    const last = groups.at(-1);
    if (last?.title === title) last.items.push(item);
    else groups.push({ title, items: [item] });
  }
  return groups;
}

/** The bell's badge: hidden at 0, "9+" above 9. */
export function badgeText(count: number) {
  if (count <= 0) return undefined;
  return count > 9 ? '9+' : String(count);
}

/** Emergency red only for CRITICAL (falls, SOS); a missed dose is a WARNING. */
export function severityTone(severity: AppNotification['severity']) {
  if (severity === 'CRITICAL') return 'emergency';
  return severity === 'WARNING' ? 'warning' : 'primary';
}

export function typeIcon(type: NotificationType) {
  if (type === 'MEDICATION_REMINDER') return 'medication';
  return type === 'APPOINTMENT_REMINDER' ? 'calendar-month' : 'notifications';
}

export type Filter = 'ALL' | 'UNREAD' | 'MEDICATION_REMINDER' | 'APPOINTMENT_REMINDER';

/** The inbox chips. No "Khẩn cấp": the backend sends no FALL/SOS yet and filters one type at a time. */
export const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'UNREAD', label: 'Chưa đọc' },
  { value: 'MEDICATION_REMINDER', label: 'Thuốc' },
  { value: 'APPOINTMENT_REMINDER', label: 'Lịch khám' },
];

/** The query of GET /notifications for a chip. */
export function filterQuery(filter: Filter): { read?: boolean; type?: NotificationType } {
  if (filter === 'ALL') return {};
  if (filter === 'UNREAD') return { read: false };
  return { type: filter };
}

type Row = Pick<AppNotification, 'title' | 'body' | 'elderProfileName' | 'occurredAt'>;

/** "Lê Thị Lan • 09:00". */
export const subline = (item: Row, now = new Date()) =>
  [item.elderProfileName, timeText(item.occurredAt, now)].filter(Boolean).join(' • ');

/** What a screen reader says for a row. */
export const notificationLabel = (item: Row, read: boolean, now = new Date()) =>
  [read ? undefined : 'Chưa đọc', item.title, item.body, subline(item, now)]
    .filter(Boolean)
    .join('. ');

export type NotificationTarget =
  | { kind: 'appointment'; elderId: string; appointmentId: string }
  | { kind: 'intake'; intakeId: string }
  | { kind: 'inbox' };

/**
 * Where a notification opens. `source` is a push's `data` (every value a string) or an inbox item
 * from inboxSource(). Anything missing or unknown opens the inbox instead of failing.
 */
export function notificationTarget(source: Record<string, unknown> | undefined): NotificationTarget {
  const text = (key: string) => {
    const value = source?.[key];
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
  };
  const type = text('type');
  if (type === 'APPOINTMENT_REMINDER') {
    // sourceId is the reminder's id, which opens nothing; the appointment id comes in data.
    const elderId = text('elderProfileId');
    const appointmentId = text('appointmentId');
    if (elderId && appointmentId) return { kind: 'appointment', elderId, appointmentId };
  }
  if (type === 'MEDICATION_REMINDER') {
    const intakeId = text('sourceId');
    if (intakeId) return { kind: 'intake', intakeId };
  }
  return { kind: 'inbox' };
}

/** An inbox item in the shape notificationTarget() reads: `data`, then the item's own non-null fields. */
export function inboxSource(
  item: Pick<AppNotification, 'type' | 'sourceId' | 'elderProfileId' | 'data'>,
): Record<string, unknown> {
  const own = { type: item.type, sourceId: item.sourceId, elderProfileId: item.elderProfileId };
  return {
    ...item.data,
    ...Object.fromEntries(Object.entries(own).filter(([, value]) => value != null)),
  };
}
```

- [x] **Bước 4: Chạy lại**

Run: `npm run check:notifications`
Expected: `notifications: all checks passed`. (Hai dấu chấm `09:00..` trong check là cố ý: body đã có dấu chấm và label nối các phần bằng `'. '`; screen reader đọc bình thường.)

- [x] **Bước 5:** `AGENTS.md`, danh sách check script dưới "Commands", thêm sau dòng `check:appointments`:

```md
  - `npm run check:notifications` — inbox grouping, badge, filters and where a notification opens (`scripts/check-notifications.mjs`)
```

**Kiểm tra:** `npm run check:notifications`, `npx tsc --noEmit`, `npx expo lint`.

**Commit đề xuất:** `feat(notifications): add inbox and deep link rules`

---

## Task 2: Màn Thông báo và số chưa đọc

**Files:**
- Create: `src/services/unread.ts`, `src/hooks/use-unread-count.ts`, `src/services/notification-links.ts`, `src/app/(app)/notifications.tsx`
- Modify: `src/app/(app)/_layout.tsx`

**Interfaces:**
- Consumes (Task 1): `FILTERS`, `filterQuery`, `groupByDay`, `inboxSource`, `notificationLabel`, `notificationTarget`, `severityTone`, `subline`, `typeIcon`, `type Filter`, `type NotificationTarget`.
- Produces: `refreshUnread(): Promise<void>`, `decrementUnread(): void`, `clearUnread(): void`, `getUnread(): number`, `subscribe(listener): () => void` (unread.ts); `useUnreadCount(): number`; `openNotification(target: NotificationTarget): Promise<void>`, `openFromPush(data: Record<string, unknown> | undefined): void` (notification-links.ts); route `/notifications`.

- [x] **Bước 1: `src/services/unread.ts`**

```ts
import { getUnreadCount } from '@/services/api';
import { isSignedIn, subscribe as subscribeSession } from '@/services/session';

// The signed-in user's unread notification count: the bell's badge and the inbox's "Chưa đọc (n)".
// Read with useUnreadCount().

let count = 0;
const listeners = new Set<() => void>();

function set(next: number) {
  if (next === count) return;
  count = next;
  listeners.forEach((listener) => listener());
}

export const getUnread = () => count;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Another account may sign in next.
subscribeSession(() => {
  if (!isSignedIn()) set(0);
});

/** Reads the count again. A failed read keeps the number on screen. */
export async function refreshUnread() {
  try {
    set((await getUnreadCount()).unreadCount);
  } catch {
    // The next refresh (focus, foreground, push) tries again.
  }
}

/** One notification was opened; the screen changes before the backend answers. */
export const decrementUnread = () => set(Math.max(0, count - 1));

export const clearUnread = () => set(0);
```

- [x] **Bước 2: `src/hooks/use-unread-count.ts`**

```ts
import { useSyncExternalStore } from 'react';

import { getUnread, subscribe } from '@/services/unread';

/** The unread notification count; 0 until the first read. */
export function useUnreadCount() {
  return useSyncExternalStore(subscribe, getUnread, getUnread);
}
```

- [x] **Bước 3: `src/services/notification-links.ts`**

```ts
import { router } from 'expo-router';

import { getIntake, markNotificationRead } from '@/services/api';
import { refreshUnread } from '@/services/unread';
import { notificationTarget, type NotificationTarget } from '@/utils/notifications';

/**
 * Opens the screen a notification points at, or the inbox when it cannot tell. The screen reads
 * its own data again and checks the user's role, so nothing in the push is trusted.
 */
export async function openNotification(target: NotificationTarget) {
  if (target.kind === 'appointment') {
    router.push({
      pathname: '/elder/[id]/appointments/[appointmentId]',
      params: { id: target.elderId, appointmentId: target.appointmentId },
    });
    return;
  }
  if (target.kind === 'intake') {
    try {
      // The app has no screen for one dose; the medication's detail shows its history.
      const intake = await getIntake(target.intakeId);
      router.push({
        pathname: '/elder/[id]/medications/[medicationId]',
        params: { id: intake.elderProfileId, medicationId: intake.medicationId },
      });
      return;
    } catch {
      // Gone or not allowed: the inbox still lists it.
    }
  }
  // navigate, not push: no second inbox on top of an open one.
  router.navigate('/notifications');
}

/** A tapped push or in-app banner: marks it read, then opens its screen. */
export function openFromPush(data: Record<string, unknown> | undefined) {
  const id = data?.notificationId;
  if (typeof id === 'string' && id) markNotificationRead(id).then(refreshUnread, () => {});
  openNotification(notificationTarget(data));
}
```

- [x] **Bước 4: `src/app/(app)/notifications.tsx`**

```tsx
import { Stack, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ChoiceChips } from '@/components/choice-chips';
import { EmptyState } from '@/components/empty-state';
import { ErrorNotice } from '@/components/error-notice';
import { Icon } from '@/components/icon';
import { Skeleton } from '@/components/skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Radius, Spacing, cardShadow } from '@/constants/theme';
import { usePagedList } from '@/hooks/use-paged-list';
import { useTheme } from '@/hooks/use-theme';
import { useUnreadCount } from '@/hooks/use-unread-count';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from '@/services/api';
import { openNotification } from '@/services/notification-links';
import { clearUnread, decrementUnread, refreshUnread } from '@/services/unread';
import { errorMessage } from '@/utils/api-request';
import {
  FILTERS,
  filterQuery,
  groupByDay,
  inboxSource,
  notificationLabel,
  notificationTarget,
  severityTone,
  subline,
  typeIcon,
  type Filter,
} from '@/utils/notifications';

// The icon tile of a row: background and icon colour per severity tone.
const TILE = {
  primary: { background: 'backgroundSelected', icon: 'primary' },
  warning: { background: 'warningSoft', icon: 'warningStrong' },
  emergency: { background: 'emergencySoft', icon: 'emergency' },
} as const;

export default function NotificationsScreen() {
  const theme = useTheme();
  const { bottom } = useSafeAreaInsets();
  const focused = useIsFocused();
  const unread = useUnreadCount();
  const [filter, setFilter] = useState<Filter>('ALL');
  // Counts each return to the screen (and each "Đọc tất cả"), so the list reads again.
  const [seen, setSeen] = useState({ focused, visit: 0 });
  if (seen.focused !== focused) setSeen({ focused, visit: seen.visit + (focused ? 1 : 0) });
  // ponytail: a new key starts the list over with its skeleton, as in AppointmentPane.
  const list = usePagedList(`${filter}:${seen.visit}`, (page) =>
    getNotifications({ ...filterQuery(filter), page, size: 20 }),
  );
  // Opened here before the list reads again.
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState<string>();

  useEffect(() => {
    if (focused) refreshUnread();
  }, [focused]);

  function open(item: AppNotification) {
    if (!item.read && !readIds.has(item.notificationId)) {
      setReadIds(new Set(readIds).add(item.notificationId));
      decrementUnread();
      // Marking read again is harmless, and the next read of the list corrects the dot.
      markNotificationRead(item.notificationId).catch(() => {});
    }
    const target = notificationTarget(inboxSource(item));
    if (target.kind !== 'inbox') openNotification(target);
  }

  async function readAll() {
    if (markingAll) return;
    setMarkingAll(true);
    setActionError(undefined);
    try {
      await markAllNotificationsRead();
      clearUnread();
      setSeen((current) => ({ ...current, visit: current.visit + 1 }));
    } catch (caught) {
      setActionError(errorMessage(caught));
    } finally {
      setMarkingAll(false);
    }
  }

  const now = new Date();
  const groups = groupByDay(list.items, now);
  const options = FILTERS.map((option) =>
    option.value === 'UNREAD' && unread ? { ...option, label: `Chưa đọc (${unread})` } : option,
  );
  // Before the first page arrives the pager is neither loading nor done.
  const waiting = list.loading || (!list.done && !list.items.length && !list.error);
  const empty = list.done && !list.items.length && !list.error;

  return (
    <ThemedView style={styles.screen}>
      <Stack.Screen
        options={{
          headerRight:
            unread > 0
              ? () => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: markingAll }}
                    disabled={markingAll}
                    hitSlop={8}
                    style={styles.headerButton}
                    onPress={readAll}>
                    <ThemedText type="label" themeColor="primary">
                      Đọc tất cả
                    </ThemedText>
                  </Pressable>
                )
              : undefined,
        }}
      />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[styles.content, { paddingBottom: bottom + Spacing.four }]}>
        <ChoiceChips
          label="Lọc thông báo"
          labelHidden
          options={options}
          value={filter}
          onChange={(value) => setFilter(value as Filter)}
        />
        {actionError ? (
          <ThemedText type="caption" themeColor="error" role="alert">
            {actionError}
          </ThemedText>
        ) : null}
        {groups.map((group) => (
          <View key={group.title} style={styles.group}>
            <ThemedText type="overline" themeColor="textSecondary" accessibilityRole="header">
              {group.title}
            </ThemedText>
            <ThemedView
              type="surface"
              style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
              {group.items.map((item, index) => {
                const read = item.read || readIds.has(item.notificationId);
                const tile = TILE[severityTone(item.severity)];
                return (
                  <Pressable
                    key={item.notificationId}
                    accessibilityRole="button"
                    accessibilityLabel={notificationLabel(item, read, now)}
                    onPress={() => open(item)}
                    style={({ pressed }) => [
                      styles.row,
                      index > 0 && styles.divided,
                      { borderTopColor: theme.border },
                      pressed && styles.pressed,
                    ]}>
                    <View style={[styles.tile, { backgroundColor: theme[tile.background] }]}>
                      <Icon name={typeIcon(item.type)} color={theme[tile.icon]} />
                    </View>
                    <View style={styles.text}>
                      <ThemedText type="label" style={!read && styles.unread}>
                        {item.title}
                      </ThemedText>
                      {item.body ? (
                        <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
                          {item.body}
                        </ThemedText>
                      ) : null}
                      <ThemedText type="micro" themeColor="textSecondary">
                        {subline(item, now)}
                      </ThemedText>
                    </View>
                    {read ? null : <View style={[styles.dot, { backgroundColor: theme.primary }]} />}
                  </Pressable>
                );
              })}
            </ThemedView>
          </View>
        ))}
        {waiting ? (
          <View accessible accessibilityLabel="Đang tải thông báo" style={styles.group}>
            {[0, 1, 2, 3].map((index) => (
              <Skeleton key={index} width="100%" height={72} radius={Radius.card} />
            ))}
          </View>
        ) : null}
        {list.error ? <ErrorNotice message={list.error} onRetry={list.more} /> : null}
        {empty ? (
          filter === 'UNREAD' ? (
            <EmptyState
              icon="notifications"
              title="Bạn đã đọc hết thông báo"
              message="Thông báo mới sẽ hiện ở đây."
            />
          ) : (
            <EmptyState
              icon="notifications"
              title="Chưa có thông báo nào"
              message="Nhắc uống thuốc và nhắc lịch khám sẽ hiện ở đây."
            />
          )
        ) : null}
        {!list.done && list.items.length > 0 && !list.loading && !list.error ? (
          <Button variant="outline" label="Xem thông báo cũ hơn" onPress={list.more} />
        ) : null}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: Spacing.three, gap: Spacing.three },
  group: { gap: Spacing.two },
  card: { borderWidth: 1, borderRadius: Radius.card, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 72,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.twoHalf,
  },
  divided: { borderTopWidth: 1 },
  pressed: { opacity: 0.7 },
  tile: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: Spacing.half },
  unread: { fontFamily: Fonts.bold },
  dot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  headerButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
```

Đối chiếu artboard `Notifications.dc.html` trước khi chốt cỡ ô icon (40), chấm (10) và cỡ chữ. Nếu artboard khác, sửa theo artboard; số mới không có trong `theme.ts` thì thêm token ở đó trước (Ràng buộc chung).

- [x] **Bước 5: `src/app/(app)/_layout.tsx`** — khai báo màn và tải số chưa đọc. Thêm import và effect, thêm `Stack.Screen` cuối danh sách:

```tsx
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { refreshUnread } from '@/services/unread';
```

Trong `AppLayout`, trước `return`:

```tsx
  // The bell's count: read now, and again whenever the app comes back to the foreground.
  useEffect(() => {
    refreshUnread();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUnread();
    });
    return () => subscription.remove();
  }, []);
```

Cuối `<Stack>`:

```tsx
      {/* "Đọc tất cả" in the header is set by the screen, which knows the unread count. */}
      <Stack.Screen name="notifications" options={{ ...formHeader, title: 'Thông báo' }} />
```

- [x] **Bước 6:** Chạy `npx expo start` một lần (hoặc `npm run web`) để sinh lại typed routes, rồi `npx tsc --noEmit`.

**Kiểm tra:**
- `npx tsc --noEmit`, `npx expo lint`, `npm run check:notifications`.
- UI chưa kiểm ở task này: trên web, gõ URL là mất phiên (reload đăng xuất), và chưa có chuông để bấm vào. Màn Thông báo được kiểm ở Task 3 qua chuông; báo "UI kiểm ở Task 3".

**Commit đề xuất:** `feat(notifications): add notification inbox screen`

---

## Task 3: Chuông có badge trên header

**Files:**
- Modify: `src/constants/theme.ts`, `src/components/elder-switcher-header.tsx`

**Interfaces:**
- Consumes: `useUnreadCount()` (Task 2), `badgeText()` (Task 1), route `/notifications` (Task 2).
- Produces: `Badge` trong `theme.ts`: `{ size: 20 }`.

- [x] **Bước 1: Token.** `src/constants/theme.ts`, sau `Radius`:

```ts
/** The round count on the header bell. */
export const Badge = {
  size: 20,
} as const;
```

- [x] **Bước 2: Header.** `src/components/elder-switcher-header.tsx`:
  - Xóa comment `ponytail: the design's bell and unread badge come with the Notifications screen …` (hai dòng).
  - Import thêm:

```tsx
import { router } from 'expo-router';

import { Badge, Fonts, Radius, Spacing } from '@/constants/theme';
import { useUnreadCount } from '@/hooks/use-unread-count';
import { badgeText } from '@/utils/notifications';
```

  - Trong component, sau `const canSwitch = …`:

```tsx
  const unread = useUnreadCount();
  const badge = badgeText(unread);
```

  - Bọc phần identity (cả nhánh `Pressable` lẫn `View`) và chuông trong một hàng. Thay khối `{canSwitch ? (<Pressable …>{identity}</Pressable>) : (<View …>{identity}</View>)}` bằng:

```tsx
      <View style={styles.bar}>
        {canSwitch ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Đang xem ${selected.fullName}. Đổi người thân đang xem`}
            onPress={() => setPicking(true)}
            style={({ pressed }) => [styles.identity, pressed && styles.pressed]}>
            {identity}
          </Pressable>
        ) : (
          <View style={styles.identity}>{identity}</View>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={unread ? `Thông báo, ${unread} chưa đọc` : 'Thông báo'}
          onPress={() => router.push('/notifications')}
          style={({ pressed }) => [styles.bell, pressed && styles.pressed]}>
          <Icon name="notifications" color={theme.text} />
          {badge ? (
            <View style={[styles.badge, { backgroundColor: theme.primary }]}>
              <ThemedText type="micro" themeColor="onPrimary" style={styles.badgeText}>
                {badge}
              </ThemedText>
            </View>
          ) : null}
        </Pressable>
      </View>
```

  - Styles: thêm `bar`, `bell`, `badge`, `badgeText`; `identity` thêm `flex: 1`:

```tsx
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  identity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 64,
  },
  bell: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // On the bell's top-right corner, inside the 44 px target.
  badge: {
    position: 'absolute',
    top: Spacing.half,
    right: Spacing.half,
    minWidth: Badge.size,
    height: Badge.size,
    borderRadius: Badge.size / 2,
    paddingHorizontal: Spacing.one,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  badgeText: {
    fontFamily: Fonts.bold,
  },
```

Đối chiếu header trong `docs/design/artboards/Home.dc.html` (chuông + badge) về vị trí và cỡ; artboard khác thì theo artboard.

**Kiểm tra:**
- `npx tsc --noEmit`, `npx expo lint`, `npm run check:notifications`.
- Web (`npm run web`, `playwright-cli open http://localhost:8081 --headed`, người dùng đăng nhập), 390 px, sáng và tối:
  - Trang chủ / Lịch trình / Báo cáo có chuông; badge đúng số `unread-count` (Task 0), ẩn khi 0.
  - Bấm chuông → màn Thông báo: chip, nhóm Hôm nay / Hôm qua / Trước đó, chấm chưa đọc, "Xem thông báo cũ hơn" (nếu > 20).
  - Lọc từng chip; Chưa đọc rỗng hiện "Bạn đã đọc hết thông báo".
  - Bấm một thông báo lịch khám → Chi tiết lịch khám; quay lại: dòng đó hết chấm, badge giảm 1.
  - "Đọc tất cả" → hết chấm, badge ẩn, nút biến mất. **Chỉ làm khi người dùng đồng ý** (đổi dữ liệu của họ); nếu không, ghi chưa kiểm.
  - Thẻ "Bật thông báo" chưa có (Task 4).
- Máy ảo Android (dev build đang có): chuông và màn Thông báo hiện đúng.

**Commit đề xuất:** `feat(notifications): add bell with unread badge to tab header`

---

## Task 4: Firebase, quyền và đăng ký thiết bị

**Files:**
- Modify: `package.json`, `package-lock.json` (qua `npx expo install`), `app.json`, `src/app/(app)/notifications.tsx`, `src/app/(app)/_layout.tsx`
- Create: `src/services/push.ts`, `src/services/push.web.ts`, `src/components/push-prompt.tsx`

**Interfaces:**
- Produces (push.ts và push.web.ts cùng tên):
  - `pushSupported: boolean`
  - `type PushPermission = 'granted' | 'denied' | 'blocked'`
  - `type PushMessage = { notification?: { title?: string; body?: string }; data?: Record<string, string | object> }`
  - `getPermission(): Promise<PushPermission>`, `requestPermission(): Promise<PushPermission>`, `openSettings(): Promise<void>`
  - `enablePush(): Promise<void>`
  - `startPush(handlers: { onForeground: (message: PushMessage) => void; onOpen: (data: PushMessage['data']) => void }): () => void`
  - `signOutWithPush(): Promise<void>` (Task 6 dùng)

- [x] **Bước 1: Đọc docs.** Mở `https://docs.expo.dev/versions/v58.0.0/` và `https://rnfirebase.io/` (mục Expo). Ghi lại nếu SDK 58 / RN 0.88 cần thêm gì (ví dụ `expo-build-properties`). Nếu RN Firebase 27 không chạy với SDK 58, **dừng và báo**.

- [x] **Bước 2: Cài**

```bash
npx expo install @react-native-firebase/app @react-native-firebase/messaging
```

- [x] **Bước 3: `app.json`** — trong `expo.android` thêm:

```json
"googleServicesFile": "./google-services.json",
"permissions": ["android.permission.POST_NOTIFICATIONS"]
```

Trong `expo.plugins` thêm cuối:

```json
"@react-native-firebase/app",
["@react-native-firebase/messaging", { "installationIdEnabled": true }]
```

`app.config.js` giữ nguyên (nó nối thêm `expo-build-properties`).

- [x] **Bước 4: `src/services/push.ts`**

```ts
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import {
  getInitialNotification,
  getMessaging,
  onMessage,
  onNotificationOpenedApp,
  onRegistered,
  register,
  unregister,
} from '@react-native-firebase/messaging';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

import { registerPushSubscription, removePushSubscription } from '@/services/api';
import { signOut } from '@/services/session';

// Firebase Cloud Messaging on Android, following the notification guide, sections 4, 5 and 12:
// the device registers its Firebase Installation ID (FID) with the backend, which sends the pushes.
// push.web.ts stands in on web: no permission, no registration, no pushes.

export const pushSupported = Platform.OS === 'android';

/** 'blocked': the user chose not to be asked again, so only Settings can change it. */
export type PushPermission = 'granted' | 'denied' | 'blocked';

/** The parts of a RemoteMessage the app reads. */
export type PushMessage = {
  notification?: { title?: string; body?: string };
  data?: Record<string, string | object>;
};

type PushHandlers = {
  onForeground: (message: PushMessage) => void;
  onOpen: (data: PushMessage['data']) => void;
};

const DEVICE_ID_KEY = 'elca_device_id';

/** A UUID made once per install and kept in SecureStore. Never a hardware id. */
async function getOrCreateDeviceId() {
  const stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (stored) return stored;
  const created = Crypto.randomUUID();
  await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
  return created;
}

// Android 13 (API 33) added the runtime permission; older versions always allow notifications.
const asks = () => Number(Platform.Version) >= 33;
const POST = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;

export async function getPermission(): Promise<PushPermission> {
  if (!asks()) return 'granted';
  return (await PermissionsAndroid.check(POST)) ? 'granted' : 'denied';
}

/** Opens the system dialog. */
export async function requestPermission(): Promise<PushPermission> {
  if (!asks()) return 'granted';
  const result = await PermissionsAndroid.request(POST);
  if (result === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
  return result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ? 'blocked' : 'denied';
}

export const openSettings = () => Linking.openSettings();

async function sendFid(fid: string) {
  await registerPushSubscription({
    firebaseInstallationId: fid.trim(),
    deviceId: await getOrCreateDeviceId(),
    deviceName: Device.modelName ?? undefined,
    platform: 'ANDROID',
    appVersion: Constants.expoConfig?.version,
  });
}

/** Registers this device with FCM when the permission allows; onRegistered then sends the FID. */
export async function enablePush() {
  if ((await getPermission()) !== 'granted') return;
  await register(getMessaging());
}

// A push that launched the app is opened once per run, even if the user signs out and in again.
let launchChecked = false;

/**
 * Keeps this device registered and listens for pushes. Call once signed in; the returned
 * function stops listening. A failed registration stays silent: the next launch tries again.
 */
export function startPush({ onForeground, onOpen }: PushHandlers) {
  const messaging = getMessaging();
  const stops = [
    // Fires after register(), at start-up and whenever the FID rotates; the backend needs each one.
    onRegistered(messaging, (fid) => {
      sendFid(fid).catch(() => {});
    }),
    onMessage(messaging, onForeground),
    onNotificationOpenedApp(messaging, (message) => onOpen(message.data)),
  ];
  if (!launchChecked) {
    launchChecked = true;
    getInitialNotification(messaging).then((message) => {
      if (message) onOpen(message.data);
    }, () => {});
  }
  enablePush().catch(() => {});
  return () => stops.forEach((stop) => stop());
}
```

(`signOutWithPush` thêm ở Task 6; `startPush` được gọi ở Bước 7 và handler thật gắn ở Task 5.)

- [x] **Bước 5: `src/services/push.web.ts`**

```ts
// The web build has no Firebase messaging: no permission, no registration, no pushes.
// The inbox and the bell still work. Same exports as push.ts; the types are repeated because on
// web `@/services/push` resolves to this very file.

export type PushPermission = 'granted' | 'denied' | 'blocked';
export type PushMessage = {
  notification?: { title?: string; body?: string };
  data?: Record<string, string | object>;
};

export const pushSupported = false;
export const getPermission = async (): Promise<PushPermission> => 'denied';
export const requestPermission = getPermission;
export const openSettings = async () => {};
export const enablePush = async () => {};
export const startPush = () => () => {};
```

- [x] **Bước 6: `src/components/push-prompt.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  enablePush,
  getPermission,
  openSettings,
  pushSupported,
  requestPermission,
  type PushPermission,
} from '@/services/push';

/** "Bật thông báo" at the top of the inbox, until the system permission is granted (Android only). */
export function PushPrompt() {
  const theme = useTheme();
  const [permission, setPermission] = useState<PushPermission>();
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    if (!pushSupported) return;
    getPermission().then(setPermission, () => {});
    // Back from Settings: register as soon as the permission is there.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      getPermission().then((next) => {
        if (next !== 'granted') return;
        setPermission(next);
        enablePush().catch(() => {});
      }, () => {});
    });
    return () => subscription.remove();
  }, []);

  if (!pushSupported || permission === undefined || permission === 'granted') return null;

  async function enable() {
    if (permission === 'blocked') {
      openSettings();
      return;
    }
    setAsking(true);
    const result = await requestPermission().catch((): PushPermission => 'denied');
    setPermission(result);
    setAsking(false);
    if (result === 'granted') enablePush().catch(() => {});
  }

  return (
    <ThemedView
      type="surface"
      style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
      <View style={styles.row}>
        <View style={[styles.tile, { backgroundColor: theme.backgroundSelected }]}>
          <Icon name="notifications" color={theme.primary} />
        </View>
        <ThemedText type="body" style={styles.text}>
          Bật thông báo để nhận nhắc uống thuốc và lịch khám ngay cả khi không mở app.
        </ThemedText>
      </View>
      <Button
        label={permission === 'blocked' ? 'Mở cài đặt' : asking ? 'Đang mở…' : 'Bật thông báo'}
        loading={asking}
        onPress={enable}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: Radius.card, padding: Spacing.three, gap: Spacing.three },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.twoHalf },
  tile: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0 },
});
```

(Cỡ ô icon 36 / bo 10 giống thẻ trong `appointment-form.tsx`.)

- [x] **Bước 7:** `src/app/(app)/notifications.tsx`: import `PushPrompt` và đặt `<PushPrompt />` đầu `ScrollView`, trước `ChoiceChips`. `src/app/(app)/_layout.tsx`: trong effect của Task 2 gọi `startPush` với handler tạm (Task 5 thay):

```tsx
import { startPush } from '@/services/push';
```

```tsx
  useEffect(() => {
    refreshUnread();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUnread();
    });
    // Task 5 replaces these handlers with the banner and navigation.
    const stopPush = startPush({ onForeground: () => refreshUnread(), onOpen: () => {} });
    return () => {
      subscription.remove();
      stopPush();
    };
  }, []);
```

- [x] **Bước 8: Dev build mới**

```bash
npx expo prebuild --clean --platform android
```

```bash
npx expo run:android
```

Chạy nền (lệnh dài). Build lỗi thì đọc log, sửa cấu hình theo docs (Bước 1); không sửa tay thư mục `android/`.

**Kiểm tra:**
- `npx tsc --noEmit`, `npx expo lint`, `npm run check:notifications`, các `check:*` khác.
- Web: màn Thông báo không có thẻ "Bật thông báo", không lỗi console.
- Máy ảo Android (Android 13+, có Google Play) với dev build mới:
  - Lần đầu mở Thông báo: có thẻ. "Bật thông báo" → hộp quyền hệ thống. Từ chối → thẻ còn, app không crash. Từ chối lần nữa (Android chuyển sang không hỏi lại) → nút "Mở cài đặt" mở trang cài đặt của app; bật quyền ở đó, quay lại → thẻ biến mất.
  - Sau khi có quyền: `GET /push-subscriptions?status=ACTIVE` (Swagger) có `deviceId` mới, `platform: ANDROID`, `deviceName` là tên máy ảo, `appVersion: 1.0.0`.
  - Tắt hẳn app rồi mở lại: không có subscription trùng (cùng `deviceId`).
  - Thu hồi quyền trong Cài đặt để thử lại từ đầu nếu cần.

**Commit đề xuất:** `feat(notifications): register this device for push with Firebase`

---

## Task 5: Nhận push, banner và mở đúng màn

**Files:**
- Modify: `src/components/icon.tsx`, `src/app/(app)/_layout.tsx`
- Create: `src/components/notification-banner.tsx`

**Interfaces:**
- Consumes: `startPush`, `PushMessage` (Task 4), `openFromPush` (Task 2), `refreshUnread` (Task 2).
- Produces: `NotificationBanner({ message, onOpen, onClose })`, `type BannerMessage = { id: number; title: string; body?: string; data?: PushMessage['data'] }`.

- [x] **Bước 1: Icon `close`.** `src/components/icon.tsx`, thêm vào bảng (theo thứ tự chữ cái gần `check`):

```ts
  close: { ios: 'xmark', android: 'close', web: 'close' },
```

- [x] **Bước 2: `src/components/notification-banner.tsx`**

```tsx
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Radius, Spacing, cardShadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PushMessage } from '@/services/push';

export type BannerMessage = { id: number; title: string; body?: string; data?: PushMessage['data'] };

const SHOWN_MS = 5000;

/** A push that arrived while the app was open, at the top of the screen for five seconds. */
export function NotificationBanner({
  message,
  onOpen,
  onClose,
}: {
  message: BannerMessage;
  onOpen: () => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const { top } = useSafeAreaInsets();

  useEffect(() => {
    const timer = setTimeout(onClose, SHOWN_MS);
    return () => clearTimeout(timer);
  }, [message.id, onClose]);

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { top: top + Spacing.two }]}>
      <ThemedView
        type="surface"
        accessibilityRole="alert"
        style={[styles.card, { borderColor: theme.border, boxShadow: cardShadow(theme.shadow) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={[message.title, message.body].filter(Boolean).join('. ')}
          onPress={onOpen}
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}>
          <Icon name="notifications" color={theme.primary} />
          <View style={styles.text}>
            <ThemedText type="label" numberOfLines={2}>
              {message.title}
            </ThemedText>
            {message.body ? (
              <ThemedText type="caption" themeColor="textSecondary" numberOfLines={2}>
                {message.body}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng thông báo"
          onPress={onClose}
          style={styles.close}>
          <Icon name="close" color={theme.textSecondary} />
        </Pressable>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: Spacing.three, right: Spacing.three },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.card,
    paddingLeft: Spacing.three,
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.twoHalf,
    minHeight: 64,
    paddingVertical: Spacing.two,
  },
  pressed: { opacity: 0.7 },
  text: { flex: 1, minWidth: 0, gap: Spacing.half },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
```

- [x] **Bước 3: `src/app/(app)/_layout.tsx`** — handler thật và banner:

```tsx
import { Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { NotificationBanner, type BannerMessage } from '@/components/notification-banner';
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { openFromPush } from '@/services/notification-links';
import { startPush } from '@/services/push';
import { refreshUnread } from '@/services/unread';
```

Trong `AppLayout`:

```tsx
  const [banner, setBanner] = useState<BannerMessage>();

  // The bell's count, read now and on every return to the foreground; and the pushes.
  useEffect(() => {
    refreshUnread();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshUnread();
    });
    const stopPush = startPush({
      // Android shows nothing for a push while the app is open, so the app does.
      onForeground: (message) => {
        refreshUnread();
        const title = message.notification?.title;
        if (title) {
          setBanner({ id: Date.now(), title, body: message.notification?.body, data: message.data });
        }
      },
      onOpen: openFromPush,
    });
    return () => {
      subscription.remove();
      stopPush();
    };
  }, []);
```

`return` bọc `Stack` và banner:

```tsx
  return (
    <View style={styles.flex}>
      <Stack screenOptions={{ headerShown: false }}>
        {/* …the screens, unchanged… */}
      </Stack>
      {banner ? (
        <NotificationBanner
          message={banner}
          onOpen={() => {
            setBanner(undefined);
            openFromPush(banner.data);
          }}
          onClose={() => setBanner(undefined)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
```

**Kiểm tra:**
- `npx tsc --noEmit`, `npx expo lint`, `npm run check:notifications`.
- Máy ảo Android, dev build Task 4 (JS thay đổi chỉ cần reload), đã cấp quyền và đã đăng ký:
  - Tạo thuốc "Kiểm thử E8" với lịch uống hằng ngày, giờ uống sau giờ máy 2–3 phút (theo E4, backend sinh liều sau khoảng một phút).
  - **Foreground:** để app mở ở tab Trang chủ → khi tới giờ, banner hiện, badge tăng. Bấm banner → Chi tiết thuốc "Kiểm thử E8"; badge giảm.
  - **Background:** tạo lịch thứ hai 2–3 phút sau, đưa app xuống nền → thông báo hệ thống hiện; bấm → app mở Chi tiết thuốc.
  - **Quit:** lịch thứ ba, vuốt tắt app → bấm thông báo → app khởi động, khôi phục phiên, mở Chi tiết thuốc (không mở hai lần).
  - **Lịch khám:** tạo lịch khám "Kiểm thử E8" sau giờ máy 32 phút với mốc nhắc 30 phút; khi push tới, bấm → Chi tiết lịch khám.
  - Push thiếu khóa (nếu Task 0 thấy có) → mở màn Thông báo, không crash.
  - Xong: lưu trữ thuốc thử; hủy lịch khám thử (nếu `PATCH …/cancel` vẫn 500, ghi lại để người dùng hủy sau).
  - Docx yêu cầu thử trên điện thoại thật: nếu không có, ghi "chưa kiểm trên máy thật".

**Commit đề xuất:** `feat(notifications): show pushes and open their screen`

---

## Task 6: Gỡ đăng ký khi đăng xuất

**Files:**
- Modify: `src/services/push.ts`, `src/services/push.web.ts`, `src/app/(app)/(tabs)/profile.tsx`, `src/app/_layout.tsx`

**Interfaces:**
- Produces: `signOutWithPush(): Promise<void>` ở cả hai file push.

- [x] **Bước 1: `src/services/push.ts`**, thêm cuối file:

```ts
const STEP_MS = 5000;

/** Resolves when `promise` settles or after `ms`, whichever comes first; never rejects. */
function capped(promise: Promise<unknown>, ms: number) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(resolve, ms))]).catch(() => {});
}

/**
 * Sign-out from a button: stops this device's pushes while the access token still works, then
 * signs out (guide, section 12.3). Each step is best effort and capped, so sign-out never hangs.
 * ponytail: a session that expires on its own signs out without this, so the device may still get
 * the old account's pushes until the next sign-in moves the FID; call unregister() there if needed.
 */
export async function signOutWithPush() {
  await capped(getOrCreateDeviceId().then(removePushSubscription), STEP_MS);
  await capped(unregister(getMessaging()), STEP_MS);
  await signOut();
}
```

- [x] **Bước 2: `src/services/push.web.ts`**, thêm:

```ts
export { signOut as signOutWithPush } from '@/services/session';
```

- [x] **Bước 3:** `src/app/(app)/(tabs)/profile.tsx`: đổi `import { signOut } from '@/services/session';` thành `import { signOutWithPush } from '@/services/push';` và `onPress={signOut}` thành `onPress={signOutWithPush}`. `src/app/_layout.tsx`: giữ `restore` từ session, thêm `import { signOutWithPush } from '@/services/push';`, nút "Đăng xuất" của `LaunchError` dùng `onPress={signOutWithPush}`, bỏ `signOut` khỏi import nếu không còn dùng.

**Kiểm tra:**
- `npx tsc --noEmit`, `npx expo lint`.
- Máy ảo: đăng xuất ở tab Hồ sơ → `GET /push-subscriptions` (bằng tài khoản đó, Swagger) thấy thiết bị `INACTIVE`. Tạo nhắc thuốc cho tài khoản đó từ web / thiết bị khác: máy ảo không nhận push. Đăng nhập lại → thiết bị ACTIVE lại (khi đã có quyền).
- Tắt mạng máy ảo rồi đăng xuất → vẫn về màn Welcome trong khoảng 10 giây.
- Web: đăng xuất như cũ.

**Commit đề xuất:** `feat(notifications): stop push on sign-out`

---

## Task 7: Rà soát cuối và tài liệu

**Files:**
- Modify: `docs/design/README.md`, plan này

- [x] **Bước 1: README.** Bảng route: dòng `Notifications` → route `(app)/notifications.tsx`, trạng thái "Đã làm (E8)". Dòng `NotificationDevices`, `FallAlert` giữ "Chưa có". Mục "Thông báo (`Notifications`)": ghi bỏ chip "Khẩn cấp" và lý do. Mục `ElderSwitcherHeader` trong danh sách component: bỏ câu "Chuông + badge thêm cùng màn Thông báo (T-070, T-071)", ghi đã có. "Việc cần hỏi backend": thêm 4 câu của spec (schema `data`, phần `notification` trong tin FCM, FID hay token, commit `google-services.json`).
- [ ] **Bước 2: Finish review** (AGENTS.md "Working rules") cho màn Thông báo, chuông, banner, thẻ "Bật thông báo": 390 px, sáng và tối; đủ trạng thái (skeleton, trống, lỗi + Thử lại, tên dài xuống dòng); nhãn trợ năng; vùng chạm 44 px; tiếng Việt có dấu.
- [x] **Bước 3:** Ghi vào "Việc cần hỏi backend" dưới đây những gì đã quan sát ở Task 0–6.
- [x] **Bước 4:** Chạy tất cả: `npx expo lint`, `npx tsc --noEmit`, `npm run check:api`, `check:format`, `check:profile-form`, `check:elder-form`, `check:medication-form`, `check:intakes`, `check:pager`, `check:avatar`, `check:appointments`, `check:notifications`.

**Kiểm tra:** Bước 4 pass; báo những gì chưa kiểm được (máy thật, iOS).

**Commit đề xuất:** `docs(notifications): update design notes for the inbox and push`

---

## Việc cần hỏi backend

1. Schema chính thức của `data` trong push và `NotificationResponse.data` (BE-07): đủ `notificationId`, `type`, `sourceType`, `sourceId`, `appointmentId`, `elderProfileId`, `screen`? Giá trị đều là chuỗi?
2. Tin FCM có phần `notification` (title, body) để Android tự hiện khi app nền / đã tắt không, hay chỉ `data`? (Chỉ `data` thì app phải tự hiện thông báo hệ thống: cần thêm `expo-notifications` và `setBackgroundMessageHandler`, ngoài phạm vi plan này.)
3. Backend gửi theo FID (Installation ID messaging) hay FCM registration token? Docx nói FID, Swagger ghi "FCM token".
4. `google-services.json` (`elca-connect-dev`) có commit vào repo không? EAS build cần file; nếu không commit thì đưa vào EAS file secret.
5. **Backend không gửi push (đo 01/11/2026, máy ảo có Google Play).** App đăng ký đúng: `register()` → `onRegistered(FID)` → `POST /push-subscriptions` 200, và `GET /push-subscriptions` trả một thiết bị `ACTIVE`. Đến giờ uống thuốc (09:43, 09:46, 09:49, 10:01, 10:15, 10:28), backend vẫn tạo mục `MEDICATION_REMINDER` trong hộp thư, nhưng không có tin FCM nào tới máy, ở cả foreground (`onMessage` không chạy) lẫn background (không có thông báo hệ thống). Subscription vẫn `ACTIVE`, tức backend cũng không đánh dấu FID hỏng. Cần backend kiểm tra: notification delivery scheduler có chạy không, trạng thái các delivery `PUSH` (`PENDING`/`FAILED`/`SKIPPED`), Firebase project và credentials đang dùng có phải `elca-connect-dev` không, và có gửi theo FID không.
