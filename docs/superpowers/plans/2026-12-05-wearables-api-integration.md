# Kế hoạch tích hợp API vòng tay, cảnh báo và chỉ số sức khỏe

**Mục tiêu.** Hoàn thiện luồng trên ứng dụng đã đăng nhập. Người nhà mở Trang chủ, chọn hồ sơ, xem vòng tay và chỉ số, rồi tiếp nhận hoặc đóng cảnh báo. OWNER có thể đăng ký vòng tay và lấy token để bàn giao cho quy trình nạp firmware.

**Kiến trúc.** Dùng Expo Router SDK 58, `api()` với phiên Keycloak hiện tại, `usePagedList` cho danh sách phân trang và các màn từ [plan demo](2026-12-05-wearables-alerts-demo.md). Khi `EXPO_PUBLIC_HEALTH_DEMO=false`, màn hình dùng backend. Khi bật cờ, Trang chủ vẫn có luồng mẫu phục vụ trình diễn. Dữ liệu thật và dữ liệu mẫu có vòng đời riêng. Khi yêu cầu thật thất bại, màn hình giữ trạng thái lỗi hoặc dữ liệu thật đã tải và có nút **Thử lại**.

**Nguồn.** Handoff *ELCA_Wearable_API_Guide_for_Frontend*, cập nhật ngày 04/12/2026, và OpenAPI 3.1 của Railway, tải ngày 05/12/2026. OpenAPI xác nhận đường dẫn, method và schema. Quyền theo vai trò, lỗi nghiệp vụ, giao nhận FCM và trạng thái firmware cần kiểm tra bằng phiên có quyền và dữ liệu kiểm thử ở bước nghiệm thu. [Swagger UI](https://elca-backend-production.up.railway.app/swagger-ui/index.html) · [OpenAPI JSON](https://elca-backend-production.up.railway.app/v3/api-docs)

## Phạm vi API

Trong bảng, `{profile}` là `/api/v1/elder-profiles/{elderProfileId}`. Các endpoint bên dưới dùng Bearer Keycloak. `elderProfileId`, `deviceId` và `alertId` là UUID.

| Method và đường dẫn | Phạm vi Frontend | Quyền |
|---|---|---|
| `GET {profile}/devices` | Danh sách thường, tùy chọn `status`, mặc định đủ bốn trạng thái | Thành viên |
| `GET {profile}/devices/{deviceId}` | Chi tiết, bao gồm thời điểm hoạt động gần nhất nếu có | Thành viên |
| `POST {profile}/devices` | Đăng ký bằng `hardwareUid`, `displayName`, `firmwareVersion` tùy chọn. Trả token một lần | OWNER |
| `PATCH {profile}/devices/{deviceId}/deactivate` | Tạm ngừng, gọi với request rỗng, trả chi tiết cập nhật | OWNER |
| `POST {profile}/devices/{deviceId}/credentials/rotate` | Cấp token mới, gọi với request rỗng, trả `PENDING_ACTIVATION` và token một lần | OWNER |
| `DELETE {profile}/devices/{deviceId}` | Thu hồi sau xác nhận, gọi với request rỗng, trả chi tiết `REVOKED` | OWNER |
| `GET {profile}/emergency-alerts` | Trang cảnh báo, lọc `status` và `eventType`, bắt đầu `page=0`, `size=20`, `sort=receivedAt,desc` | Thành viên |
| `GET {profile}/emergency-alerts/{alertId}` | Chi tiết sự kiện, chỉ số đi kèm và thông tin tiếp nhận/đóng | Thành viên |
| `PATCH {profile}/emergency-alerts/{alertId}/acknowledge` | Tiếp nhận, gọi với request rỗng | OWNER, EDITOR |
| `PATCH {profile}/emergency-alerts/{alertId}/resolve` | Đóng vì đã xử lý, gửi JSON với `resolutionNote` tùy chọn | OWNER, EDITOR |
| `PATCH {profile}/emergency-alerts/{alertId}/dismiss` | Đóng vì cảnh báo nhầm, gửi JSON với `reason` bắt buộc | OWNER, EDITOR |
| `GET {profile}/health-measurements/latest` | Số đo mới nhất của nhịp tim và SpO₂ | Thành viên |
| `GET {profile}/health-measurements` | Lịch sử với `from`, `to`, `page`, `size`, `sort`, mặc định `size=50`, `sort=measuredAt,desc` | Thành viên |

Firmware sử dụng `GET /api/v1/device/me`, `POST /api/v1/device/emergency-alerts` và `POST /api/v1/device/health-measurements` với `Authorization: Device <deviceToken>` theo handoff. Swagger hiện gắn `bearerAuth` cho cả ba operation. Mobile chỉ gọi các endpoint trong bảng. Task 4 tái sử dụng API thông báo và Firebase đã có để mở cảnh báo thật.

## Bản đồ file

| File | Trách nhiệm |
|---|---|
| `src/services/api.ts`, `src/utils/api-request.ts`, `src/utils/pager.ts`, `scripts/check-api-request.mjs` | Wrapper, envelope, `traceId`, Bearer và quy ước trang hiện tại. Thêm kiểu và hàm gọi tại `api.ts`, tái sử dụng helper. |
| `src/components/wearable-demo.tsx`, `src/utils/wearable-demo.ts`, `src/constants/env.ts` | Giữ chế độ mô phỏng. Tách khung màn có quyền theo hồ sơ ra khỏi provider mẫu khi đưa các route hiện có lên backend. |
| `src/app/(app)/_layout.tsx`, `src/app/(app)/(tabs)/index.tsx` | Lối vào thật trên Trang chủ, route trong signed-in stack và kết nối thông báo. |
| `src/app/(app)/elder/[id]/wearables/index.tsx`, `src/app/(app)/elder/[id]/wearables/new.tsx`, `src/app/(app)/elder/[id]/wearables/device/[deviceId].tsx` | Danh sách, form, chi tiết, xác nhận thao tác và hiển thị token một lần. |
| `src/utils/wearable-form.ts`, `scripts/check-wearable-form.mjs`, `package.json` | Kiểm tra tên, mã, firmware và ánh xạ lỗi theo trường. |
| `src/app/(app)/elder/[id]/device-alerts/index.tsx`, `src/app/(app)/elder/[id]/device-alerts/[alertId].tsx`, `src/hooks/use-paged-list.ts` | Bộ lọc phân trang, chi tiết, ghi chú và thao tác trạng thái. |
| `src/utils/emergency-alerts.ts`, `scripts/check-emergency-alerts.mjs` | Bảng hành động theo trạng thái và vai trò, tạo body, xử lý lỗi xung đột. |
| `src/components/health-metrics.tsx`, `src/components/health-metric-history.tsx`, `src/hooks/use-health-simulator.ts`, `src/utils/health-metrics.ts` | Dùng lại lưới, biểu đồ và thao tác chọn kỳ. Giữ bộ sinh riêng cho bản demo. |
| `src/utils/wearable-health.ts`, `scripts/check-wearable-health.mjs` | Kỳ lịch sử, thứ tự biểu đồ, đo trùng và trạng thái rỗng của `/latest`. |
| `src/utils/notifications.ts`, `src/services/notification-links.ts`, `src/services/push.ts`, `src/app/(app)/notifications.tsx`, `scripts/check-notifications.mjs` | Đọc đích đến từ hộp thư và FCM rồi dùng chung route chi tiết cảnh báo. |

## Task 1 — Hợp đồng và quản lý vòng tay

- [x] Kiểm các schema đã liệt kê và so với các file hiện có. Thêm `WearableDevice`, `WearableRegistration`, `WearableDeviceStatus`, cùng `listWearableDevices`, `getWearableDevice`, `registerWearableDevice`, `deactivateWearableDevice`, `rotateWearableCredential`, `revokeWearableDevice` vào `api.ts`. Kiểu đăng ký/cấp lại chứa token. Kiểu GET và dữ liệu chia sẻ trong ứng dụng chỉ mang metadata của thiết bị.
- [x] Viết `check:wearable-form` và chạy thấy thất bại trước khi tạo `validateWearableForm`, `buildWearableBody` và ánh xạ lỗi. Tên sau trim từ 1–100 ký tự, firmware tối đa 50 và bỏ field nếu trống. Kiểm mã gốc theo pattern Swagger `^[A-Fa-f0-9:-]{12,64}$`, chuẩn hóa bằng viết hoa và bỏ `:`/`-`, rồi kiểm mã đã chuẩn hóa có 12–64 ký tự hex theo handoff. Dùng fixture có dấu tách, toàn dấu tách, độ dài biên và lỗi `WEARABLE_HARDWARE_UID_CONFLICT` ở trường mã. Giữ điểm xác minh biên độ với backend trước khi chốt validation thực tế.
- [x] Bật lối vào **Vòng tay** cho các hồ sơ có quyền đọc. Ở luồng thật, quyền ghi dùng `role === 'OWNER'`. EDITOR/VIEWER chỉ xem, route `new` mở trực tiếp sẽ quay về danh sách. Dùng `deviceId` từ response để điều hướng, dùng `hardwareUid` để hiển thị. Hiển thị đủ `PENDING_ACTIVATION`, `ACTIVE`, `INACTIVE`, `REVOKED` và trường thời gian có dữ liệu.
- [x] Dùng `ConfirmDialog` cho tạm ngừng, cấp lại và thu hồi. Khi cấp lại, màn hình giải thích firmware cần nạp token mới. Sau tác vụ, cập nhật theo response, làm mới chi tiết hoặc danh sách khi quay lại. Khi `WEARABLE_STATUS_CHANGE_NOT_ALLOWED`, đọc lại chi tiết để phản ánh trạng thái mới. Khi POST đăng ký/cấp lại gặp timeout, đọc lại metadata và cho OWNER chủ động quyết định cấp token mới. Request tự động vẫn theo quy tắc phiên của `api()`.
- [x] Đưa token vào màn/hộp thoại kết quả đọc một lần sau register/rotate, giữ trong bộ nhớ cục bộ và xóa khi rời luồng. Route params, dữ liệu dùng chung, storage, log, analytics và báo cáo lỗi chỉ mang metadata hoặc `traceId`. Chốt hình thức bàn giao token trước khi thêm tính năng sao chép/chia sẻ.

**Kiểm tra** — `npm run check:wearable-form`, `npm run check:api`, `npx expo lint`, `npx tsc --noEmit`. Với hồ sơ kiểm thử, đi từ đăng ký đến chờ kích hoạt, mở lại chi tiết và kiểm token đã biến mất, thử cấp lại khi inactive và thu hồi. Đối chiếu OWNER, EDITOR và VIEWER. Commit gợi ý `feat(wearables): integrate device management API`.

## Task 2 — Cảnh báo và cập nhật trạng thái

- [x] Thêm `EmergencyAlert`, `EmergencyAlertStatus`, `EmergencyEventType` và các hàm `listEmergencyAlerts`, `getEmergencyAlert`, `acknowledgeEmergencyAlert`, `resolveEmergencyAlert`, `dismissEmergencyAlert` ở `api.ts`. Kiểu đọc có đầy đủ timestamp, trạng thái, các trường sức khỏe nullable và thông tin người tiếp nhận/đóng theo response.
- [x] Viết `check:emergency-alerts` trước, kiểm `ACTIVE` cho phép tiếp nhận, xử lý trực tiếp hoặc báo nhầm. `ACKNOWLEDGED` cho phép xử lý hoặc báo nhầm. `RESOLVED`, `DISMISSED` và VIEWER chỉ xem. Kiểm đóng không có ghi chú gửi `{}`, vì Swagger yêu cầu JSON body của `/resolve`. `/dismiss` cần `reason` sau trim từ 1–1000 ký tự. `/resolve` chấp nhận ghi chú tối đa 1000 ký tự. `/acknowledge` dùng request rỗng.
- [x] Dùng `usePagedList` với key gồm hồ sơ, trạng thái và loại sự kiện. Đặt bộ lọc mặc định **Tất cả**, cho phép lọc **Mới**, cùng các trạng thái và loại sự kiện backend hỗ trợ. Giữ thứ tự `receivedAt,desc` trong kết quả, làm mới trang 0 khi quay lại sau một thay đổi, dùng `alertId` ổn định. Hiển thị lý do và mốc thời gian theo dữ liệu có sẵn, hiện chỉ số liên quan nếu có giá trị và các trường nhận diện té ngã cho `FALL_DETECTED`.
- [x] Đặt thao tác trong chi tiết theo bảng trạng thái, dùng `TextField` trong hộp thoại xử lý/báo nhầm, giữ nội dung khi save lỗi, chặn bấm lặp. Sau thành công cập nhật theo response. Với `EMERGENCY_ALERT_ALREADY_CLOSED` hoặc `EMERGENCY_ALERT_STATUS_CHANGE_NOT_ALLOWED`, tải lại chi tiết và cập nhật các nút. Với `EMERGENCY_ALERT_NOT_FOUND`, cho người dùng quay lại danh sách và tải lại.

**Kiểm tra** — `npm run check:emergency-alerts`, `npm run check:pager`, lint và typecheck. Kiểm hai luồng kết thúc, xử lý trực tiếp, đổi bộ lọc lúc đang tải và hai người cùng xử lý một cảnh báo. Commit gợi ý `feat(alerts): integrate emergency alert workflow`.

## Task 3 — Chỉ số thật trên Trang chủ và lịch sử

- [x] Thêm `HealthMeasurement`, `listHealthMeasurements` và `getLatestHealthMeasurement` ở `api.ts`. Viết `check:wearable-health` trước. Cố định đồng hồ để kiểm kỳ 24 giờ, 7 ngày và 30 ngày gửi UTC, đo trùng theo `measurementId`, trục biểu đồ tăng dần theo `measuredAt`, và 404 `HEALTH_MEASUREMENT_NOT_FOUND` riêng của `/latest` thành trạng thái rỗng. HTTP 404 khác vẫn hiển thị lỗi.
- [x] Dùng một request `/latest` cho cả nhịp tim và SpO₂ trên Trang chủ. Lấy lại khi vào màn, đổi hồ sơ hoặc người dùng làm mới. Tách lỗi và skeleton của phần sức khỏe khỏi phần thuốc/lịch khám. Gắn giờ đo, chưa gắn nhãn quá cũ khi chưa có ngưỡng được chốt. Huyết áp và đường huyết chỉ xuất hiện khi bật dữ liệu mẫu.
- [x] Dùng lại phần trình bày lịch sử. Mỗi kỳ mở trang 0 với `size=50` và `sort=measuredAt,desc`, có **Xem thêm**. Biểu đồ hiển thị các mẫu đã tải trong kỳ theo thứ tự thời gian, ghi rõ phạm vi đó khi còn trang. Danh sách giữ thứ tự mới nhất trước. Khi đổi kỳ hoặc hồ sơ, bỏ các response từ lựa chọn cũ. Trạng thái một mẫu vẫn xem được, kỳ rỗng có thông báo riêng, lỗi có **Thử lại**. `HEALTH_MEASUREMENT_TIME_RANGE_INVALID` dẫn về lựa chọn kỳ hợp lệ.

**Kiểm tra** — `npm run check:wearable-health`, `npm run check:health-metrics`, `npm run check:pager`, lint và typecheck. Kiểm hồ sơ chưa có dữ liệu, một mẫu, nhiều trang, đổi hồ sơ trong lúc tải và màu sáng/tối. Commit gợi ý `feat(health): load wearable readings from the API`.

## Task 4 — Thông báo và nghiệm thu tích hợp

- [x] Viết thêm case trước trong `check-notifications`. Thêm `EMERGENCY_ALERT` vào các enum response đúng theo Swagger. Push và inbox cho `FALL_ALERT`/`SOS_ALERT` có cả `elderProfileId` và `alertId` hợp lệ mở `/elder/[id]/device-alerts/[alertId]`. Payload thiếu, sai loại hoặc thiếu đích quay về hộp thư. Chỉ dùng `sourceId` thay `alertId` sau khi backend xác nhận quan hệ này hoặc có payload thực chứng minh.
- [x] Qua cùng helper điều hướng cho Home, hộp thư, banner foreground, push khi mở nền và push khởi động nguội sau khi stack đăng nhập sẵn sàng. Giữ hành vi đánh dấu đã đọc thông báo lúc mở. Trạng thái tiếp nhận/đóng cập nhật riêng thông qua API cảnh báo. Chi tiết kiểm tra hồ sơ và quyền lại bằng backend. Route chi tiết dùng nguồn backend cho UUID cảnh báo thật kể cả khi demo đang bật. Chỉ nhận các ID fixture đã biết khi cờ demo bật. Dùng payload FCM và inbox mẫu để kiểm cả hai cấu hình.
- [ ] Kiểm trên Android development build bằng hồ sơ **Kiểm thử …** và tài khoản có vai trò tương ứng. Nhận SOS/té ngã và chỉ số từ firmware hoặc fixture do backend cung cấp. Kiểm danh sách cảnh báo vẫn dùng được khi không nhận push. Đối chiếu cỡ 390 px, light/dark, TalkBack, tên dài, vị trí bàn phím, touch target và giảm chuyển động. Ghi rõ kiểm tra nào thực hiện với fixture và kiểm tra nào đã chạy qua backend thật. Dùng `ApiError.code` và `traceId` để báo backend, tránh đưa token hay dữ liệu sức khỏe vào log.

**Kiểm tra** — `npm run check:notifications`, lint, typecheck, toàn bộ `check:*` và luồng Android. Commit gợi ý `feat(notifications): open wearable emergency alerts`.

**Kết quả triển khai.** `npx expo lint`, `npx tsc --noEmit`, 19 script `check:*` và `npx expo export --platform android` với cấu hình API thật đều đạt. Development build trên Pixel 8 tải bundle từ Metro và mở đến màn Chào mừng. Các thao tác trên hồ sơ thật, vai trò, giao nhận FCM, light/dark và TalkBack còn cần phiên Keycloak của tài khoản kiểm thử cùng thiết bị hoặc fixture backend.

## Việc cần hỏi backend

- Mã `hardwareUid` được giới hạn trên chuỗi gốc hay số ký tự hex sau chuẩn hóa. Xác nhận một mã có dấu phân cách gần biên, một mã chỉ gồm dấu phân cách và mã trùng giữa hai hồ sơ.
- Quy trình bàn giao token từ OWNER tới người nạp firmware, và cách tạo thiết bị kiểm thử mà nhóm Frontend được phép thu hồi. Cần firmware hoặc fixture để xác nhận chuyển `PENDING_ACTIVATION` → `ACTIVE` và token cũ sau rotate.
- Một payload inbox và một payload FCM thật cho mỗi loại SOS/té ngã. Cần xác nhận `notificationId`, `type`, `sourceType`, `sourceId`, `data.alertId`, `elderProfileId` và thời điểm bắn push. Swagger hiện dùng `bearerAuth` chung cho route firmware nên backend cần cập nhật mô tả xác thực riêng.
- Giới hạn range/size thực tế của lịch sử, kỳ vọng ngưỡng số đo cũ và tần suất firmware gửi mẫu nếu cần tự làm mới. Chốt tên người xử lý có tra được qua danh sách thành viên hay chỉ hiển thị mốc thời gian khi API chỉ trả UUID.
