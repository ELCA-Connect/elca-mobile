# E8 Thông báo & Push: spec

Lập ngày 31/10/2026. Kế hoạch thực thi: `docs/superpowers/plans/2026-10-31-notifications-push.md`.

## Mục tiêu

Người nhà được báo khi tới giờ uống thuốc hoặc sắp tới lịch khám, kể cả khi không mở app: push hiện trên điện thoại, bấm vào mở đúng thuốc hoặc lịch khám. Trong app có hộp thư thông báo và chuông có số chưa đọc trên header các tab.

Epic này gom phần **nhận** nhắc lịch khám. Phần **đặt** mốc nhắc (`PUT`/`DELETE …/reminders`) đã làm ở E6 (`docs/superpowers/plans/2026-10-31-appointments.md`) và không đổi.

## Phạm vi

| Phần | Nội dung | Nơi |
|---|---|---|
| Hộp thư | Danh sách thông báo, lọc, nhóm theo ngày, đánh dấu đã đọc từng cái và tất cả | Màn mới Thông báo |
| Chuông | Nút chuông + badge số chưa đọc | `ElderSwitcherHeader` (Trang chủ, Lịch trình, Báo cáo) |
| Điều hướng | Bấm thông báo (trong hộp thư hoặc push) mở màn nguồn | Hộp thư, push |
| Push | Firebase native, xin quyền, đăng ký thiết bị với backend, nhận push ở foreground / background / quit | Toàn app (Android) |
| Đăng xuất | Gỡ đăng ký thiết bị trước khi đăng xuất | Hồ sơ, màn lỗi khởi động |

**Ngoài phạm vi:** màn Thông báo & thiết bị (`NotificationDevices`) và hàng "Thông báo & thiết bị" ở tab Hồ sơ; màn Cảnh báo té ngã (`FallAlert`); khối "Thông báo gần đây" ở Trang chủ (epic Trang chủ); push trên iOS (không có `GoogleService-Info.plist`, docx chỉ hướng dẫn Android) và web; chip "Khẩn cấp" của hộp thư (xem Quyết định 3).

## Nguồn

- `docs/ELCA_Frontend_Medication_Appointment_Notification_Guide.docx`: mục 3 (luồng tổng), 4 (Firebase trên Expo), 5 (quyền, `deviceId`, đăng ký FID, nhận và bấm push), 11 (Notification Inbox, payload điều hướng), 12 (Push Subscription, logout đúng thứ tự), 13 (refresh), 15 (kịch bản kiểm thử), 17 (checklist).
- Artboard `docs/design/artboards/Notifications.dc.html`; `docs/design/README.md` mục "Thông báo (`Notifications`)", "Trang chủ" (badge chuông), "Trạng thái chung", "Trợ năng".
- Swagger `docs/design/api/openapi-2026-10-30.json`: `NotificationResponse`, `PageNotificationResponse`, `NotificationUnreadCountResponse`, `NotificationMarkAllReadResponse`, `PushSubscriptionRegisterRequest`, `PushSubscriptionResponse`.
- Hàm API đã có trong `src/services/api.ts`, không thêm: `getNotifications`, `getNotification`, `getUnreadCount`, `markNotificationRead`, `markAllNotificationsRead`, `registerPushSubscription`, `removePushSubscription`, `getIntake`.

## Đã xác minh khi viết spec

- `@react-native-firebase/messaging` bản mới nhất 27.1.0 (peer `expo >= 47`, `@react-native-firebase/app` 27.1.0) có API FID đúng như docx: `register()`, `onRegistered(fid)`, `unregister()`, `onUnregistered()`, và config plugin `installationIdEnabled`. Khi bật FID, `getToken` / `onTokenRefresh` / `deleteToken` bị thay bằng nhóm trên. Swagger mô tả `POST /push-subscriptions` là "Đăng ký hoặc cập nhật FCM token" nhưng field vẫn tên `firebaseInstallationId`: theo docx, gửi FID.
- `google-services.json` có ở gốc repo, project `elca-connect-dev`, package `com.elca.connect` (khớp `app.json`). Chưa được git theo dõi.
- Đã cài sẵn: `expo-dev-client`, `expo-device` (tên máy), `expo-crypto` (`randomUUID`), `expo-secure-store`, `expo-constants` (phiên bản app), `expo-build-properties`. Chỉ cài thêm `@react-native-firebase/app` và `@react-native-firebase/messaging`.
- Remote push không chạy trong Expo Go; cần development build (`npx expo run:android` hoặc EAS `development`).

## Quyết định đã chốt

1. **Nhắc thuốc mở Chi tiết thuốc.** App không có màn chi tiết một liều. Bấm `MEDICATION_REMINDER` → `getIntake(sourceId)` → mở `/elder/[elderProfileId]/medications/[medicationId]`. Không thêm màn mới.
2. **Xin quyền bằng thẻ "Bật thông báo"** ở đầu màn Thông báo, không hỏi lúc mở app. Thẻ chỉ hiện trên Android khi chưa cấp quyền: "Bật thông báo để nhận nhắc uống thuốc và lịch khám ngay cả khi không mở app." + nút "Bật thông báo". Bấm thì mở hộp quyền hệ thống (`PermissionsAndroid.request(POST_NOTIFICATIONS)`, Android 13+; máy cũ hơn coi như đã có quyền). Người dùng đã chọn "không hỏi lại" (`never_ask_again`) thì nút thành "Mở cài đặt" (`Linking.openSettings()`). Không thêm `expo-notifications`.
3. **Bộ lọc hộp thư:** Tất cả, Chưa đọc (n), Thuốc (`MEDICATION_REMINDER`), Lịch khám (`APPOINTMENT_REMINDER`). Bỏ chip "Khẩn cấp" của artboard: backend hiện chỉ phát hai loại trên, và `GET /notifications` chỉ nhận một `type`. Thêm lại khi có màn Cảnh báo té ngã.
4. **Push khi app đang mở = banner trong app**, không phải thông báo hệ thống: banner ở đầu màn, hiện `title` + `body`, tự ẩn sau 5 giây, bấm thì mở như Quyết định 5, có nút đóng. Mỗi push foreground cũng tải lại số chưa đọc.
5. **Bảng điều hướng** (dùng chung cho hộp thư và push):

   | Điều kiện | Đích |
   |---|---|
   | `type = APPOINTMENT_REMINDER`, có `appointmentId` và `elderProfileId` (trong `data` của push, hoặc `data` của `NotificationResponse`) | `/elder/[elderProfileId]/appointments/[appointmentId]`. `sourceId` là `reminderId`, không dùng để mở. |
   | `type = MEDICATION_REMINDER`, có `sourceId` | `getIntake(sourceId)` rồi `/elder/[intake.elderProfileId]/medications/[intake.medicationId]` |
   | Loại khác, thiếu khóa, hoặc `getIntake` lỗi | `/notifications` (đang ở hộp thư thì đứng yên) |

   Màn đích tự đọc lại dữ liệu và kiểm quyền như hiện tại; không tin nội dung push.
6. **Đánh dấu đã đọc:** bấm một dòng trong hộp thư thì đổi dòng đó sang đã đọc ngay, gọi `markNotificationRead(id)` (lỗi thì bỏ qua: gọi lại vô hại, lần tải sau sửa), rồi điều hướng. Mở từ push có `notificationId` cũng gọi `markNotificationRead`. "Đọc tất cả" ở header gọi `markAllNotificationsRead()`, ẩn khi số chưa đọc là 0.
7. **Đăng ký thiết bị:** sau khi đăng nhập xong (cổng `Stack.Protected` đã mở) và mỗi lần app khởi động trong phiên đăng nhập: nếu đã có quyền thì `register()`. `onRegistered(fid)` (phát cả lúc auto-init và khi FID đổi) → `registerPushSubscription({ firebaseInstallationId: fid.trim(), deviceId, deviceName, platform: 'ANDROID', appVersion })`. Lỗi đăng ký không hiện cho người dùng (lần khởi động sau thử lại).
   - `deviceId`: UUID tạo một lần bằng `Crypto.randomUUID()`, lưu SecureStore khóa `elca_device_id`. Không dùng định danh phần cứng.
   - `deviceName`: `Device.modelName`, không có thì bỏ field. `appVersion`: `Constants.expoConfig?.version`.
8. **Đăng xuất:** nút "Đăng xuất" (tab Hồ sơ và màn lỗi khởi động) chạy `removePushSubscription(deviceId)` → `unregister()` → `signOut()`. Hai bước đầu best-effort, giới hạn 5 giây, lỗi không chặn đăng xuất.
   - ponytail: khi phiên tự hết hạn (refresh bị từ chối, `api()` tự `signOut()`) không gỡ được vì token đã chết; thiết bị có thể còn nhận push của người cũ tới lần đăng nhập sau (backend chuyển FID sang người mới khi `POST`). Nâng cấp: gọi `unregister()` trong đường tự đăng xuất nếu cần.
9. **Mở app từ push khi đã tắt** (`getInitialNotification`): chỉ điều hướng sau khi phiên đã khôi phục và đang đăng nhập; chưa đăng nhập thì bỏ qua. Mỗi tin chỉ xử lý một lần.
10. **Web và Expo Go:** `src/services/push.web.ts` là bản rỗng (không quyền, không đăng ký, không listener); hộp thư và chuông vẫn chạy trên web. Không hỗ trợ Expo Go cho push.
11. **Số chưa đọc** là một store nhỏ đọc bằng `useUnreadCount()`. Tải lại khi: header có chuông được gắn, app quay lại foreground (`AppState` → `active`), sau đánh dấu đã đọc / đọc tất cả, khi có push foreground. Lỗi tải giữ số cũ. Badge ẩn khi 0, "9+" khi lớn hơn 9.

## Hành vi

### Chuông trên header

- `ElderSwitcherHeader` thêm nút chuông bên phải (vùng chạm 44 px, icon `notifications`), bấm mở `/notifications`. Badge tròn góc trên phải icon, nền `primary`, chữ trắng, `flexShrink: 0` (không dùng `emergency`: màu đó chỉ cho SOS, té ngã, sinh hiệu bất thường).
- `accessibilityLabel`: "Thông báo" khi 0, "Thông báo, 3 chưa đọc" khi có.

### Màn Thông báo (`src/app/(app)/notifications.tsx`)

Pushed trên stack `(app)`, tiêu đề "Thông báo", header phải "Đọc tất cả" (`label`, `primary`, ẩn khi số chưa đọc = 0, khóa khi đang gửi).

Từ trên xuống:

1. **Thẻ "Bật thông báo"** (Quyết định 2), chỉ Android khi chưa có quyền.
2. **Chip lọc** (`ChoiceChips`, radio): Tất cả, Chưa đọc (n), Thuốc, Lịch khám. Mặc định Tất cả. Tham số: Chưa đọc → `read=false`; Thuốc / Lịch khám → `type`. Đổi chip đọc lại từ trang 0.
3. **Danh sách** `usePagedList`, `size=20`, nhóm theo `occurredAt` trên lịch máy: "Hôm nay", "Hôm qua", "Trước đó". Nút "Xem thông báo cũ hơn" khi còn trang.
   - Mỗi dòng: icon theo `type` trong ô tròn màu theo `severity` (INFO `primary`, WARNING `warning`, CRITICAL `emergency`); `title` (đậm khi chưa đọc), `body` (tối đa 2 dòng); dòng phụ "`elderProfileName` • giờ" (Hôm nay/Hôm qua: `HH:mm`; Trước đó: `dd/MM`); chấm teal bên phải khi `read=false`. Tên dài xuống dòng.
   - `accessibilityRole="button"`, label đọc "Chưa đọc. " + title + body + dòng phụ.
4. **Trạng thái:** đang tải lần đầu: 4 skeleton dòng; trống: `EmptyState` icon `notifications`, "Chưa có thông báo nào." (lọc Chưa đọc: "Bạn đã đọc hết thông báo."); lỗi: `ErrorNotice` + "Thử lại", giữ dữ liệu cũ nếu có.
5. Quay lại màn (focus) thì đọc lại trang đầu và số chưa đọc.

Icon theo `type`: `MEDICATION_REMINDER` `medication`, `APPOINTMENT_REMINDER` `calendar-month`, loại khác `notifications` (cả ba đã có trong `src/components/icon.tsx`).

### Push

- Push đến lúc app chạy nền hoặc đã tắt: Android tự hiện từ phần `notification` của tin FCM (backend gửi). Bấm vào → `onNotificationOpenedApp` (nền) hoặc `getInitialNotification` (đã tắt) → bảng Quyết định 5 → `markNotificationRead`.
- Push đến lúc app đang mở: `onMessage` → banner (Quyết định 4) + tải lại số chưa đọc.
- Khóa trong `message.data` đều là chuỗi; thiếu khóa nào thì đi nhánh fallback của bảng.

## Kiến trúc

| File | Việc |
|---|---|
| `src/utils/notifications.ts` (**mới**, thuần) | `dayGroup()`, `timeText()`, `badgeText()`, `severityTone()`, `typeIcon()`, `filterQuery()`, `notificationTarget(data)` trả `{ kind: 'appointment', elderId, appointmentId } \| { kind: 'intake', intakeId } \| { kind: 'inbox' }` |
| `scripts/check-notifications.mjs` (**mới**) | Check Node cho file trên; `npm run check:notifications` |
| `src/services/unread.ts` (**mới**) | Store số chưa đọc: `refreshUnread()`, `setUnread()`, `useUnreadCount()` (`useSyncExternalStore`) |
| `src/services/push.ts` (**mới**) + `push.web.ts` | `pushSupported`, `getPermission()`, `requestPermission()`, `startPush(onForeground, onOpen)`, `signOutWithPush()`, `getOrCreateDeviceId()` |
| `src/hooks/use-open-notification.ts` (**mới**) | Biến một `notificationTarget` thành `router.push`, kèm `getIntake` cho nhánh thuốc |
| `src/components/notification-banner.tsx` (**mới**) | Banner foreground |
| `src/app/(app)/notifications.tsx` (**mới**) | Màn Thông báo |
| `src/app/(app)/_layout.tsx` | Khai báo màn `notifications`; gọi `startPush` khi đã đăng nhập; gắn banner |
| `src/components/elder-switcher-header.tsx` | Chuông + badge |
| `src/components/icon.tsx` | Thêm icon `close` (nút đóng banner); `notifications`, `medication`, `calendar-month` đã có |
| `src/app/(app)/(tabs)/profile.tsx`, `src/app/_layout.tsx` | Nút Đăng xuất dùng `signOutWithPush` |
| `app.json`, `package.json` | Plugin `@react-native-firebase/app`, `@react-native-firebase/messaging` (`installationIdEnabled: true`), `android.googleServicesFile`, quyền `POST_NOTIFICATIONS` |

`push.ts` không import `session.ts` theo chiều ngược lại: `session.ts` không biết tới push, nên không có vòng import (`push.ts` → `api.ts` → `session.ts`).

## Kiểm tra

- `npm run check:notifications`: nhóm ngày quanh nửa đêm, giờ hiển thị, badge 0 / 1 / 9 / 10, tone theo severity, query của từng chip, `notificationTarget` cho đủ nhánh và khóa thiếu.
- `npx expo lint`, `npx tsc --noEmit`, các `check:*` có sẵn.
- Web (`playwright-cli`, 390 px, sáng và tối): chuông + badge, hộp thư, lọc, đọc một cái, đọc tất cả, trống, lỗi. Không có push trên web.
- Android dev build mới (`npx expo run:android`) trên máy ảo có Google Play:
  - Thẻ "Bật thông báo": cho phép, từ chối, "không hỏi lại" → "Mở cài đặt"; từ chối không làm crash.
  - Sau cho phép: `GET /push-subscriptions?status=ACTIVE` có thiết bị này.
  - Push thật: tạo lịch uống thuốc "Kiểm thử …" giờ uống sau hiện tại 2 phút, chờ `MEDICATION_REMINDER`; thử app đang mở (banner), chạy nền và đã tắt (bấm mở Chi tiết thuốc). Lịch khám "Kiểm thử …" với mốc 30 phút để thử `APPOINTMENT_REMINDER` mở Chi tiết lịch khám.
  - Đăng xuất: subscription chuyển INACTIVE.
- Docx yêu cầu thử trên điện thoại Android thật; nếu chỉ thử máy ảo thì ghi "chưa kiểm trên máy thật".

## Việc cần hỏi backend

1. Schema chính thức của `data` trong push và trong `NotificationResponse.data` (BE-07): đủ khóa `notificationId`, `type`, `sourceType`, `sourceId`, `appointmentId`, `elderProfileId`, `screen`? Giá trị đều là chuỗi?
2. Tin FCM có kèm phần `notification` (title, body) để Android tự hiện khi app nền / đã tắt không, hay chỉ `data`?
3. Backend gửi theo FID (Installation ID messaging) hay FCM registration token? Docx nói FID, Swagger ghi "FCM token".
4. `google-services.json` (`elca-connect-dev`) có commit vào repo không? EAS build cần file này; nếu không commit thì đưa vào EAS file secret.
