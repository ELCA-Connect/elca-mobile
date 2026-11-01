# ELCA Mobile: design handoff

Bộ thiết kế màn hình cho app ELCA Connect (người nhà theo dõi người lớn tuổi). Thư mục này giữ đủ để code lại các màn hình mà không cần mở công cụ thiết kế.

- **Nguồn gốc:** Stitch project "Hệ thống ELCA" (`projects/508311047530453086`), chuyển sang khung 390 px theo format của codebase và cắt theo dữ liệu backend có thật.
- **Canvas gốc (sửa thiết kế ở đây):** https://claude.ai/artifact/Cr5cCtddiqAYTxy4BNoRf6
- **Prototype bấm thử online:** https://claude.ai/artifact/7pK68CpvAmDbJdkaJyyPHH
- **API dùng để thiết kế:** `api/openapi-2026-10-23.json` (Swagger của `elca-backend-production`, lấy ngày 23/10/2026).

## Xem nhanh

Mở `prototype.html` bằng trình duyệt (double-click là được, không cần server). Trang có 21 màn hình trong khung điện thoại, bấm được tab, nút quay lại, chip, mở/đóng section. Dữ liệu là dữ liệu mẫu, nút bấm không gọi API.

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
|---|---|
| `artboards/*.dc.html` | 21 màn hình, mỗi file một màn. HTML + inline style, đọc như spec: mọi kích thước, màu, chữ đều nằm trong `style`. |
| `artboards/canvas.json` | Vị trí và tên các màn trên canvas. |
| `prototype.html` | Bản bấm thử dựng từ `artboards/`. Đừng sửa tay. |
| `tools/build-prototype.mjs` | Dựng lại `prototype.html`: `node docs/design/tools/build-prototype.mjs` (Node 22+). |
| `tools/prototype-shell.html` | Khung trang của prototype (danh sách màn, khung máy, script tương tác). |
| `api/openapi-2026-10-23.json` | Snapshot Swagger dùng khi thiết kế. So với Swagger mới để biết API đã đổi gì so với thiết kế. |
| `api/openapi-2026-10-30.json` | Snapshot Swagger mới nhất: thêm API Trợ lý AI, ảnh đại diện người thân, `POST` / `PATCH /elder-profiles` đổi sang multipart. |

Ảnh trong `Main.dc.html` trỏ tới `/_blob/...` của canvas. Bản trong repo là `assets/images/splash-icon.png` và `assets/images/google-g-light.png`.

**Cập nhật khi thiết kế đổi:** sửa trên canvas, tải các file `project/*.dc.html` của canvas về `artboards/`, rồi chạy lại script build.

## Quy ước chung

### Khung và bố cục
- Màn rộng 390 px (cùng cỡ màn Stitch). Lề ngang `Spacing.three` (16). Khoảng giữa các khối `Spacing.three` (16) hoặc `Spacing.four` (24).
- Tab có header trắng 64 px: avatar người thân + tên + nút đổi người thân, chuông thông báo có badge số chưa đọc. Header dính trên cùng, tab bar dính dưới cùng.
- Màn stack dùng header của `Stack` (nút quay lại + tiêu đề 18 bold), đúng như `src/app/_layout.tsx` đang làm. Nút phụ bên phải (ví dụ "Sửa") là `headerRight`.
- Thiết kế chỉ vẽ light mode. App đang `userInterfaceStyle: automatic`, nên mọi màu phải lấy từ `useTheme()` để dark mode tự chạy; giá trị dark lấy theo bảng token bên dưới.

### Token

Đã có trong `src/constants/theme.ts`:

| Token | Light | Dùng cho |
|---|---|---|
| `background` | `#F4FAF9` | Nền màn |
| `surface` / `backgroundElement` | `#FFFFFF` | Card, ô nhập |
| `backgroundSelected` | `#E0F2EF` | Chip đã chọn, avatar, nền icon teal, ô chỉ đọc |
| `text` | `#001B3C` | Chữ chính |
| `textSecondary` | `#3D4947` | Chữ phụ, nhãn nhóm, caption |
| `primary` / `onPrimary` | `#00685D` / `#FFFFFF` | Nút chính, link, số liệu nổi bật |
| `outline` | `#6D7A77` | Viền ô nhập, chip chưa chọn |
| `border` | `rgba(42,157,143,0.12)` | Viền card, đường kẻ trong danh sách |
| `error` | `#BA1A1A` | Lỗi form, nút phá hủy (Lưu trữ, Thu hồi, Hủy lịch) |
| `placeholder` | `#6C757D` | Placeholder |
| `Radius.input / button / card` | 8 / 12 / 16 | Ô nhập / nút / card |

**Đã thêm vào `theme.ts`** (có giá trị dark; thêm `warningStrong` cho icon/chữ cảnh báo `#A3561B`, `onEmergency` và `scrim` cho nền mờ sau sheet):

| Token đề xuất | Light | Dùng cho |
|---|---|---|
| `secondary` | `#2B6485` | Icon lịch khám, bác sĩ, thông tin |
| `secondarySoft` / `onSecondarySoft` | `#E6EFF5` / `#1E4A63` | Nền và chữ của khối thông tin, chip bệnh nền |
| `success` / `successSoft` / `onSuccessSoft` | `#52B788` / `#E7F5EE` / `#1E6B47` | Chấm trực tuyến, "Đã uống", "Bình thường" |
| `warning` / `warningSoft` / `onWarningSoft` | `#F4A261` / `#FDEFE3` / `#8A4A0F` | Liều bị lỡ, dị ứng, pin yếu. Icon cảnh báo dùng `#A3561B`. |
| `emergency` / `emergencySoft` / `onEmergencySoft` | `#E63946` / `#FDE8EA` / `#B3202D` | **Chỉ** cảnh báo té ngã, SOS, nút gọi 115 |
| `neutralSoft` | `#EEF1F0` | Chip "Bỏ qua", "Nhập tay", trạng thái đã xử lý |
| `shadow` | `0 8px 24px rgba(29,53,87,0.06)` | Card nổi (RN: `boxShadow` style prop) |

Màu đỏ khẩn cấp không dùng cho liều lỡ hay dị ứng: những cái đó dùng `warning` (quy tắc trong CLAUDE.md).

### Chữ (map sang `ThemedText`)

| Kiểu trong artboard | `type` |
|---|---|
| 28 bold | `heading` |
| 20–22 bold | `subheading` |
| 18 bold | `cardTitle` |
| 13 medium uppercase | `overline` |
| 16 regular, line 26 | `body` |
| 16 medium | `label` |
| 17 medium | `button` |
| 14 regular | `caption` |
| 12 medium | `micro` |
| 40–48 bold (số liệu lớn) | `metric` (Lexend bold 40/48) |

### Component dùng lại

| Thành phần trong artboard | Component có sẵn | Ghi chú |
|---|---|---|
| Nút chính / nút viền | `Button` (`primary` / `outline`) | Cao 52. "Đang lưu…" qua `loading`, không spinner. |
| Ô nhập có nhãn, icon, helper, ô khóa | `TextField` | `readOnly` cho email; `multiline` cho ô 96 px. |
| Chip chọn một / hàng có mô tả | `ChoiceChips` | Có `description` thì xếp dọc (role cards ở Mời, Quyền thành viên). |
| Card section có chevron, đếm `x/y` | `Section` trong `elder-form.tsx` | Cần thêm: icon tile và badge đếm số mục đã điền. |
| Thẻ người thân + nhóm chăm sóc | `ElderCard` | Hàng thành viên thành `Pressable` sang Quyền thành viên khi bạn là OWNER. |
| Avatar | `Avatar` | Prop `uri`: hiện ảnh người thân (`avatarUrl`, signed URL 10 phút, luôn lấy từ response mới nhất); không có ảnh hoặc tải lỗi thì chữ cái (T-027). |
| Trạng thái trống / lỗi / đang tải | `EmptyState`, `ErrorNotice`, `Skeleton` | Loading luôn là skeleton. |

**Component dùng chung mới** (đã có trong `src/components/`):
- `ElderSwitcherHeader`: header tab (avatar, tên, tuổi + vai trò, mũi tên đổi người). Đã có chuông + badge số chưa đọc (E8): icon teal, vùng chạm 48 px, badge 18 px viền 2 px, mở màn Thông báo. Tab dùng qua `ElderTab`.
- `SegmentedControl`: Thuốc / Lịch khám, 7 ngày / 30 ngày. Nền `backgroundSelected`, mục chọn trắng.
- `StatusPill`: pill nhỏ cho trạng thái liều, lịch khám, thông báo (màu theo bảng semantic).
- `DoseRow`: giờ | đường kẻ | tên thuốc + liều | trạng thái, kèm 2 nút "Đã uống" / "Bỏ qua" khi PENDING hoặc MISSED.
- `DateBlock`: ô ngày 56 px (thứ, ngày, tháng) ở lịch khám.
- `ListCard` + `ListRow`: card có các hàng 56–72 px phân cách bằng `border` (Hồ sơ, Thông báo, Chi tiết).

## Danh sách màn hình

Route theo Expo Router, tính từ `src/app/(app)/`: mọi file trong thư mục này chỉ mở được khi đã đăng nhập. Tiêu đề header của màn stack mới khai báo trong `src/app/(app)/_layout.tsx`.

| Artboard | Màn | Route | API | Trạng thái code |
|---|---|---|---|---|
| `Main` | Welcome | `(auth)/welcome.tsx` | Keycloak | Có, giữ nguyên |
| `Home` | Trang chủ | `(tabs)/index.tsx` | medications, medication-intakes, appointments, notifications | Đang EmptyState |
| `Schedule` | Lịch trình: Thuốc | `(tabs)/schedule.tsx` (segment Thuốc) | medications, schedules, medication-intakes, members | Có |
| `Appointments` | Lịch trình: Lịch khám | `(tabs)/schedule.tsx` (segment Lịch khám) | `GET /appointments` | Có |
| `Care` | Chăm sóc | `(tabs)/care.tsx` | không | Có EmptyState, đổi theo artboard |
| `Reports` | Báo cáo | `(tabs)/reports.tsx` | medication-intakes, appointments | Đang EmptyState |
| `Profile` | Hồ sơ | `(tabs)/profile.tsx` | users/me, elder-profiles, members | Có, thêm hàng thiết bị và hàng thành viên bấm được |
| `EditProfile` | Thông tin cá nhân | `edit-profile.tsx` | `GET/PATCH /users/me` | Có, đổi bố cục |
| `ElderNew` | Thêm người thân | `elder/new.tsx` | `POST /elder-profiles` | Có, thêm thanh tiến độ, icon section |
| `ElderEdit` | Sửa hồ sơ | `elder/[id]/edit.tsx` | `GET/PATCH /elder-profiles/{id}` | Có, như trên |
| `Invite` | Mời người cùng theo dõi | `elder/[id]/invite.tsx` | `POST .../members` | Có, thêm thẻ người thân + icon quyền |
| `ElderDetail` | Chi tiết hồ sơ | **mới** `elder/[id]/index.tsx` | `GET /elder-profiles/{id}`, `DELETE` (lưu trữ) | Chưa có |
| `MemberEdit` | Quyền thành viên | **mới** `elder/[id]/members/[memberId].tsx` | `PATCH`/`DELETE .../members/{memberId}` | Chưa có |
| `NotificationDevices` | Thông báo và thiết bị | **mới** `notification-devices.tsx` | `GET /push-subscriptions`, `DELETE .../{deviceId}` | Chưa có |
| `Notifications` | Thông báo | `notifications.tsx` | `GET /notifications`, `PATCH .../read-all`, `PATCH .../{id}/read`, `GET .../unread-count` | Đã làm (E8) |
| `FallAlert` | Cảnh báo té ngã | **mới** `notifications/[id].tsx` (khi `severity=CRITICAL`) | `GET /notifications/{id}`, `PATCH .../read` | Chưa có |
| `MedicationDetail` | Chi tiết thuốc | `elder/[id]/medications/[medicationId]/index.tsx` | medication, schedules, intakes | Có |
| `MedicationForm` | Thêm / sửa thuốc | `elder/[id]/medications/new.tsx`, `elder/[id]/medications/[medicationId]/edit.tsx` | `POST/PATCH .../medications` | Có |
| `ScheduleForm` | Thêm / sửa lịch uống | `elder/[id]/medications/[medicationId]/schedules/new.tsx`, `elder/[id]/medications/[medicationId]/schedules/[scheduleId].tsx` | `POST/PATCH/DELETE /medications/{id}/schedules` | Có |
| Không có artboard | Thuốc tạm ngừng và đã lưu trữ | `elder/[id]/medications/index.tsx` | `GET .../medications` | Có |
| `AppointmentDetail` | Chi tiết lịch khám | `elder/[id]/appointments/[appointmentId]/index.tsx` | appointment, reminders, complete, cancel | Có (đánh dấu / hủy chờ backend sửa lỗi PATCH 500) |
| `AppointmentForm` | Thêm / sửa lịch khám | `elder/[id]/appointments/new.tsx`, `elder/[id]/appointments/[appointmentId]/edit.tsx` | `POST/PATCH /appointments`, `PUT/DELETE .../reminders` | Có (sửa chờ backend sửa lỗi PATCH 500) |

### Người thân đang xem

Các tab đều xem dữ liệu của **một** người thân, chọn ở header. Store `src/services/elders.ts` (đọc bằng `useElders()`) giữ `elderProfileId` đang chọn, mặc định là hồ sơ ACTIVE đầu tiên, nhớ lựa chọn bằng `expo-secure-store` (bản web không nhớ). Không có hồ sơ nào thì `ElderTab` hiện `EmptyState` kèm nút "Thêm người thân".

## Spec từng màn

Field dưới đây là tên trong Swagger. Giới hạn ký tự lấy từ schema; form phải chặn trước khi gửi, giống `utils/elder-form.ts`.

### Trang chủ (`Home`)
- **Thuốc hôm nay:** `x/y liều đã uống`, thanh chia đoạn theo từng liều (teal TAKEN, cam MISSED, xám SKIPPED, nhạt PENDING), pill "n liều bị lỡ" khi có MISSED.
- **Liều tiếp theo:** liều PENDING gần nhất. Nút "Đã uống" gọi `POST /medication-intakes/{intakeId}/taken`, "Bỏ qua" gọi `.../skip`. Hết liều trong ngày thì thay bằng dòng "Đã xong thuốc hôm nay".
- **Lịch khám sắp tới:** lịch SCHEDULED gần nhất, bấm sang Chi tiết lịch khám. Không có thì ẩn cả khối.
- **Thông báo gần đây:** 3 thông báo mới nhất; chấm teal = `read=false`; màu theo `severity` (CRITICAL dùng emergency), không theo `type`.
- Badge chuông: `GET /notifications/unread-count`, ẩn khi 0, hiện "9+" khi lớn hơn 9.
- Không có nút SOS và không có chỉ số sinh tồn: backend chưa có API.

### Lịch trình: Thuốc (`Schedule`)
- Thẻ cảnh báo cam khi hôm nay có MISSED.
- **Hôm nay:** mỗi intake là một `DoseRow`. TAKEN hiện giờ uống thật (`takenAt`) và người xác nhận (`resolvedByUserId` → tên thành viên). MISSED có "Đã uống muộn" / "Bỏ qua". PENDING có "Đã uống" / "Bỏ qua". "Bỏ qua" mở ô ghi chú (`notes`, tối đa 1000 ký tự, không bắt buộc).
- **Thuốc đang dùng:** `GET /elder-profiles/{id}/medications?status=ACTIVE`; dòng phụ là `form • purpose • lịch tóm tắt`.
- VIEWER chỉ xem: ẩn các nút ghi nhận và "Thêm thuốc".
- Đo backend thật 30/10/2026: PENDING ghi Đã uống/Bỏ qua được; MISSED gọi cả hai thao tác đều trả 409 `MEDICATION_INTAKE_NOT_PENDING`, vẫn MISSED (BE-10). Nút MISSED theo thiết kế đã có trong frontend, tiêu chí ghi nhận còn chờ backend; không tự đổi trạng thái theo đồng hồ.

### Lịch trình: Lịch khám (`Appointments`)
- Chip lọc Sắp tới / Đã khám / Đã hủy = `status` SCHEDULED / COMPLETED / CANCELLED.
- Card: `DateBlock`, "Ngày mai • 09:00 - 10:00" (`appointmentAt` + `estimatedDurationMinutes`), `title`, `doctorName • specialty`, khối nơi khám + `notes`, dòng "Nhắc trước" từ reminders.
- Sắp tới gồm cả lịch SCHEDULED đã qua giờ (pill cam "Chưa đánh dấu đã khám"); chỉ thẻ đầu tiên chưa tới giờ hiện đủ nơi khám, ghi chú, nhắc trước.

### Chăm sóc (`Care`)
Giữ "Sắp ra mắt": icon, tiêu đề, mô tả, 3 tiện ích sắp có. Không có form đăng ký email vì không có API.

### Báo cáo (`Reports`)
- Segment 7 ngày / 30 ngày. Tuân thủ = TAKEN / (TAKEN + MISSED + SKIPPED), không tính PENDING.
- Lưới từng liều theo ngày, theo từng thuốc (thanh ngang, cam khi dưới 80%), danh sách liều lỡ và bỏ qua kèm `notes`, đếm lịch khám theo trạng thái.
- Ngưỡng 80% là đề xuất của thiết kế, cần chốt với nhóm.

### Hồ sơ (`Profile`)
Giữ như `profile.tsx` hiện tại, thêm:
- Hàng "Thông báo & thiết bị" (số thiết bị ACTIVE).
- Trong `ElderCard`, khi bạn là OWNER: hàng thành viên khác bấm được sang Quyền thành viên; thêm hàng "Xem hồ sơ chi tiết".

### Thông tin cá nhân (`EditProfile`)
`lastName` + `firstName` cùng một hàng (tối đa 100 mỗi ô), `phoneNumber`, email chỉ đọc. Logic giữ nguyên `utils/profile-form.ts`.

### Thêm / Sửa người thân (`ElderNew`, `ElderEdit`)
- Field và section đúng như `ELDER_SECTIONS` (`utils/elder-form.ts`), không thêm trường nào.
- Thêm: thẻ "Hồ sơ đã điền x/y mục" (đếm field khác rỗng; tạo mới 21 field vì có `creatorRelationshipType`, sửa 20), icon tile và badge đếm trên mỗi section, tuổi tính từ ngày sinh bên trong ô, pill BMI dưới chiều cao/cân nặng (BMI = kg / m², 18,5–24,9 là "Bình thường").
- Tạo mới: chỉ mở "Thông tin cơ bản". Sửa: mở hết.
- Ảnh đại diện (T-027, không có trong artboard, người dùng chốt 30/10/2026): avatar 88 px căn giữa trên thẻ "Hồ sơ đã điền", huy hiệu máy ảnh ở góc, chữ "Chọn ảnh" / "Đổi ảnh"; "Bỏ ảnh vừa chọn" khi chưa lưu. Chỉ JPG / PNG / WebP, cắt vuông. Không gỡ được ảnh đã lưu (BE-11).

### Mời người cùng theo dõi (`Invite`)
`email` (bắt buộc, tối đa 320), `memberRole` VIEWER / EDITOR (mặc định VIEWER), `relationshipType` (tối đa 50). Lỗi 404/409 giữ như code hiện tại.

### Chi tiết hồ sơ (`ElderDetail`)
- Đọc `GET /elder-profiles/{id}`. Thứ tự: thẻ tên, 3 nút tắt (gọi `phoneNumber`, Thuốc, Lịch khám), thể trạng 2×2, "Lưu ý y tế" (`allergies`, `chronicConditions`, `medicalHistory`), sinh hoạt (`mobilityLevel`, `independenceLevel`, các ghi chú), liên hệ (`address`, người liên hệ khẩn cấp), tóm tắt nhóm chăm sóc.
- Field rỗng thì ẩn cả dòng; cả khối rỗng thì ẩn khối.
- "Sửa" chỉ cho OWNER/EDITOR. "Lưu trữ hồ sơ" chỉ OWNER: hỏi xác nhận trong app, rồi `DELETE ...?version=`.

### Quyền thành viên (`MemberEdit`)
`memberRole` VIEWER / EDITOR + `relationshipType`, gửi kèm `version`. "Thu hồi quyền truy cập": xác nhận rồi `DELETE ...?version=`. Chỉ OWNER vào được.

### Thông báo (`Notifications`)
- Lọc: Tất cả, Chưa đọc (`read=false`), Thuốc (`MEDICATION_REMINDER`), Lịch khám (`APPOINTMENT_REMINDER`). Đã bỏ chip "Khẩn cấp" (`FALL_ALERT`, `SOS_ALERT`) vì app chưa có SOS hay cảnh báo té ngã; thông báo loại này vẫn hiện trong "Tất cả" và "Chưa đọc"; màu theo `severity` (CRITICAL dùng emergency), không theo `type`. Nhóm Hôm nay / Hôm qua / Trước đó theo `occurredAt`. Phân trang bằng `page` + "Xem thông báo cũ hơn".
- Màu icon theo `severity`: INFO teal/xanh, WARNING cam, CRITICAL đỏ. Mở một thông báo thì gọi `PATCH /notifications/{id}/read` rồi đi tới màn liên quan (`sourceType` + `sourceId`).

### Cảnh báo té ngã (`FallAlert`)
- Màn toàn phần cho thông báo `severity=CRITICAL`: `title`, `body`, `elderProfileName`, thời gian, người liên hệ khẩn cấp lấy từ hồ sơ người thân.
- "Gọi cấp cứu 115" và nút gọi người thân mở `tel:`. "Đã xem, đóng cảnh báo" gọi `PATCH .../read`.
- Vòng pulse quanh icon chỉ chạy khi chưa đọc; tắt khi bật "reduce motion".

### Chi tiết thuốc, Thêm thuốc, Thêm lịch uống
- **Thuốc:** `name` (bắt buộc, 200), `strengthValue` (≥ 0,01) + `strengthUnit` (30; bắt buộc khi có hàm lượng, xác minh trên backend 24/10/2026), `form` (50; chip gợi ý chỉ là cách điền nhanh, lưu dạng text), `purpose` (255), `instructions` (2000), `prescribedBy` (200), `notes` (2000).
- **Chi tiết:** "Tạm ngừng thuốc" = `PATCH status=INACTIVE`; "Lưu trữ" = `DELETE`.
- **Lịch uống:** `doseAmount` (≥ 0,01) + `doseUnit` (30), `scheduledTime`, `recurrenceType` DAILY / WEEKLY, `daysOfWeek` (chỉ hiện khi WEEKLY, bắt buộc chọn ít nhất 1), `startDate`, `endDate` (không bắt buộc), `zoneId` gửi `Asia/Ho_Chi_Minh`. Dòng tóm tắt cuối form đọc lại lựa chọn bằng câu.
- "Lưu và đặt lịch uống" ở form thuốc: tạo thuốc xong mở luôn form lịch uống.

### Chi tiết lịch khám, Thêm lịch khám
- **Form:** `title` (bắt buộc, 150), `appointmentType` (100; chip gợi ý), ngày + giờ ghép thành `appointmentAt` (bắt buộc) với `zoneId`, `estimatedDurationMinutes` (5–1440; chip 30 phút, 1 giờ, 2 giờ, Nửa ngày = 30, 60, 120, 240), `doctorName`, `specialty`, `facilityName`, `facilityAddress`, `facilityPhone`, `reason` (500), `notes` (2000).
- **Loại khám** lưu mã: `FIRST_VISIT` Khám mới, `FOLLOW_UP` Tái khám, `LAB_TEST` Xét nghiệm, `OTHER` Khác; chuỗi khác mã thì hiện nguyên văn.
- **Nhắc trước:** chọn nhiều (1 tuần, 1 ngày, 3 giờ, 1 giờ, 30 phút = 10080, 1440, 180, 60, 30 phút). Sau khi tạo / sửa, lưu bằng `PUT /appointments/{id}/reminders` (thay cả danh sách); tập rỗng dùng `DELETE` vì `PUT []` bị 400. Mốc mà giờ nhắc đã qua không được gửi (backend từ chối cả lần PUT), form ghi "Mốc đã qua sẽ không được đặt: …".
- Số điện thoại cơ sở đã lưu chưa xóa được (`""` bị 400 Pattern). Mã lỗi field của backend được dịch sang tiếng Việt dưới ô tương ứng.
- **Chi tiết:** reminder TRIGGERED = "Đã gửi lúc…", PENDING = "Sẽ gửi lúc…". "Đánh dấu đã khám" = `PATCH .../complete`; "Hủy lịch khám" mở ô lý do (`cancellationReason`, 500) rồi `PATCH .../cancel`. Hai nút chỉ hiện khi SCHEDULED.

### Thông báo và thiết bị (`NotificationDevices`)
Thiết bị này lên đầu (so `deviceId`). Thiết bị khác ACTIVE có nút "Ngừng nhận" (`DELETE /push-subscriptions/{deviceId}`). INACTIVE hiện mờ, không có nút. Đăng ký thiết bị (`POST /push-subscriptions`) chạy sau khi đăng nhập và cần dev build vì dùng native module.

## Trạng thái chung

| Trạng thái | Cách hiện |
|---|---|
| Đang tải | `Skeleton` theo đúng hình khối sắp hiện. Không dùng spinner. |
| Lỗi tải | `ErrorNotice` + "Thử lại"; nếu đã có dữ liệu cũ thì giữ dữ liệu cũ. |
| Trống | `EmptyState`: icon teal viền + một câu + nút hành động (ví dụ "Thêm thuốc"). |
| Không có quyền (VIEWER, 403) | Ẩn nút sửa, ghi nhận, xóa; không hiện nút bị khóa. |
| Lỗi field (400) | Lỗi dưới đúng ô, focus ô lỗi đầu tiên (như `elder-form.tsx`). |
| Xung đột phiên bản (409) | Câu "Vừa có người cập nhật. Quay lại rồi mở lại để sửa trên bản mới nhất." |
| Tên dài | Xuống dòng, không cắt; badge và pill không co (`flexShrink: 0`). |
| Đang gửi | Nút đổi nhãn "Đang lưu…", khóa form (`Button loading`). |

Ngày hiện `dd/MM/yyyy`, giờ `HH:mm`, gửi API dạng ISO. Số thập phân hiện dấu phẩy ("21,6").

## Tương tác và chuyển động
- Bấm nút: `opacity 0.85` + `scale 0.98` (như `Button`). Hàng danh sách: `opacity 0.7`.
- Section mở/đóng: chevron xoay 180°, nội dung hiện ngay, không animate chiều cao.
- Pulse ở Cảnh báo té ngã: phóng 1 → 1,5 và mờ dần, 1,6 s, lặp. Tắt khi reduce motion.
- Lỗi field: rung ngang một lần như `TextField` hiện tại.

## Trợ năng
- Vùng chạm tối thiểu 44 px (thiết kế dùng 44–56).
- Chip là `radiogroup` / `radio` với `accessibilityState.checked`; chip chọn nhiều (ngày trong tuần, nhắc trước) là `checkbox`. Dấu tích đi kèm màu để không chỉ phân biệt bằng màu.
- Nút chỉ có icon (chuông, gọi, sửa liên hệ, đổi người thân) phải có `accessibilityLabel`; chuông đọc cả số chưa đọc.
- Thanh tiến độ và biểu đồ có `accessibilityLabel` đọc thành câu, ví dụ "1 liều đã uống, 1 liều bị lỡ, 1 liều chưa đến giờ".
- Cảnh báo té ngã: `accessibilityRole="alert"`; iOS gọi `AccessibilityInfo.announceForAccessibility`.
- Thứ tự focus: header, nội dung từ trên xuống, nút chính, tab bar.

## Việc cần hỏi backend
1. Chưa có API lấy **tất cả liều trong ngày** của một người thân: `GET /medication-intakes` bắt buộc `medicationId`, nên Trang chủ, Lịch trình và Báo cáo phải gọi một lần cho mỗi thuốc. Đề xuất `GET /elder-profiles/{id}/medication-intakes?from=&to=`.
2. Định dạng `scheduledTime` (`HH:mm` hay `HH:mm:ss`) chưa ghi trong Swagger.
3. Các status lỗi của `POST .../members` (404 không có tài khoản, 409 đã trong nhóm) vẫn đang là giả định trong code.
4. Không có API cho chỉ số sinh tồn, vòng đeo tay, nút SOS trong app, dịch vụ chăm sóc. Phần đó của Stitch chưa được thiết kế vào app.
5. `NotificationResponse.data` chưa có schema; màn Cảnh báo té ngã chưa dùng tới (vị trí, nhịp tim lúc ngã).
6. BE-10: xác nhận/hỗ trợ MISSED → TAKEN/SKIPPED và mã lỗi riêng; backend hiện từ chối cả hai bằng 409 `MEDICATION_INTAKE_NOT_PENDING`, trùng lỗi liều đã được ghi nơi khác.
7. Lịch khám, đo 31/10/2026: `PATCH /appointments/{id}`, `/complete`, `/cancel` luôn trả 500 `INTERNAL_SERVER_ERROR` (kể cả id không tồn tại, trong khi `GET` id đó trả 404). Sửa, đánh dấu đã khám và hủy trong app viết theo Swagger nhưng chưa kiểm được đầu cuối.
8. Lịch khám: `PUT …/reminders` có mốc đã qua giờ nhắc bị từ chối cả lần (400 `APPOINTMENT_REMINDER_TIME_MUST_BE_FUTURE`, `errors: []`), app tự bỏ các mốc đó trước khi gửi. Có định tự bỏ qua mốc đã qua phía backend, hoặc cho xóa `facilityPhone` bằng chuỗi rỗng, không?
9. (E8) Schema chính thức của `data` trong push và `NotificationResponse.data`: đủ `notificationId`, `type`, `sourceType`, `sourceId`, `appointmentId`, `elderProfileId`, `screen`? Giá trị đều là chuỗi? Chưa đo được trên backend thật.
10. (E8) Tin FCM có phần `notification` (title, body) để Android tự hiện khi app nền / đã tắt không, hay chỉ `data`? Chỉ `data` thì app phải tự hiện thông báo hệ thống (cần `expo-notifications` và `setBackgroundMessageHandler`), ngoài phạm vi E8.
11. (E8) Backend gửi theo FID (Installation ID messaging) hay FCM registration token? Docx nói FID, Swagger ghi "FCM token".
12. (E8) `google-services.json` (`elca-connect-dev`) có commit vào repo không? EAS build cần file; nếu không commit thì đưa vào EAS file secret.
13. (E8) iOS: push chỉ chạy trên Android. Build/prebuild iOS lỗi cho tới khi thêm `ios.googleServicesFile` (GoogleService-Info.plist của project Firebase).

## Thứ tự làm đề xuất
1. Token mới trong `theme.ts` và các component dùng chung ở mục trên.
2. Store người thân đang xem và `ElderSwitcherHeader`.
3. Lịch trình (thuốc + lịch khám) với các form, vì đã đủ API.
4. Trang chủ và Thông báo.
5. Chi tiết hồ sơ, Quyền thành viên, Thông báo và thiết bị.
6. Báo cáo, sau khi backend trả lời câu 1.
