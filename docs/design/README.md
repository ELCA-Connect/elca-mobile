# ELCA Mobile: design handoff

Bộ thiết kế màn hình cho app ELCA Connect (người nhà theo dõi người lớn tuổi). Thư mục này giữ đủ để code lại các màn hình mà không cần mở công cụ thiết kế.

- **Nguồn gốc:** Stitch project "Hệ thống ELCA" (`projects/508311047530453086`), chuyển sang khung 390 px theo format của codebase và cắt theo dữ liệu backend có thật.
- **Canvas gốc (sửa thiết kế ở đây):** https://claude.ai/artifact/Cr5cCtddiqAYTxy4BNoRf6
- **Prototype bấm thử online:** https://claude.ai/artifact/7pK68CpvAmDbJdkaJyyPHH
- **API dùng để thiết kế:** `api/openapi-2026-10-23.json` (Swagger của `elca-backend-production`, lấy ngày 23/10/2026).

## Mốc triển khai UI — 02/11/2026

Đã kiểm kê đủ 26 artboard. Trạng thái code trong bảng dưới phản ánh source hiện có, chưa phải kết quả nghiệm thu visual. Theo dõi task và coverage tại [plan redesign](../superpowers/plans/2026-11-02-ui-redesign.md).

- Welcome theo artboard Main và timeline mascot ngày 02/11; thay ghi chú cũ “giữ nguyên”.
- ElderDetail, MemberEdit, progress/BMI/avatar người thân đã có code; audit trước khi sửa.
- Notifications còn chip “Khẩn cấp” trong artboard cũ; triển khai giữ bốn filter theo spec Thông báo bên dưới, không thêm lại chip.
- Tab bar nổi dùng JavaScript tabs, SVG Mask và Reanimated; nội dung tab dùng useTabContentInset. Home, Reports và Elly đã nối API; bằng chứng và phần QA còn thiếu ghi trong plan redesign.
- Reports đọc đủ trang của cả ACTIVE/INACTIVE/ARCHIVED, thiếu nhánh thì báo lỗi. FallAlert còn chờ trigger và chính sách đã đọc. Elly dùng contract query đã đo; retry câu đầu phải cảnh báo có thể tạo hội thoại mới.

## Xem nhanh

Mở `prototype.html` bằng trình duyệt (double-click là được, không cần server). Trang có 26 màn hình trong khung điện thoại, bấm được tab, nút quay lại, chip, mở/đóng section. Dữ liệu là dữ liệu mẫu, nút bấm không gọi API.

## Cấu trúc thư mục

| Đường dẫn | Nội dung |
|---|---|
| `artboards/*.dc.html` | 26 màn hình, mỗi file một màn. HTML + inline style, đọc như spec: mọi kích thước, màu, chữ đều nằm trong `style`. |
| `artboards/canvas.json` | Vị trí và tên các màn trên canvas. |
| `prototype.html` | Bản bấm thử dựng từ `artboards/`. Đừng sửa tay. |
| `tools/build-prototype.mjs` | Dựng lại `prototype.html`: `node docs/design/tools/build-prototype.mjs` (Node 22+). |
| `tools/prototype-shell.html` | Khung trang của prototype (danh sách màn, khung máy, script tương tác). |
| `api/openapi-2026-10-23.json` | Snapshot Swagger dùng khi thiết kế. So với Swagger mới để biết API đã đổi gì so với thiết kế. |
| `api/openapi-2026-10-30.json` | Snapshot Swagger mới nhất: thêm API Trợ lý AI, ảnh đại diện người thân, `POST` / `PATCH /elder-profiles` đổi sang multipart. |

Ảnh trong `Main.dc.html` trỏ tới `/_blob/...` của canvas. Bản trong repo là `assets/images/splash-icon.png` và `assets/images/google-g-light.png`. Ảnh mascot trỏ tới `/_blob/...` của canvas; bản trong repo ở `assets/mascot/` (xem mục Mascot).

## Mascot

Mascot chính của ELCA Connect (bông sen trắng, áo choàng teal, huy hiệu logo). Ảnh gốc: `assets/mascot/mascot-sheet.webp`. Các tư thế đã tách nền, PNG 512 × 512 trong suốt (avatar 256 × 256):

| File | Tư thế | Dùng ở |
|---|---|---|
| `mascot-wave.png` | Vẫy tay chào | `AiChatNew`: lời chào đầu cuộc trò chuyện (132 px) |
| `mascot-avatar.png` | Mặt, mắt nhắm (cắt từ `calm`) | Avatar của Elly (Trợ lý AI) cạnh bong bóng trả lời (36 px, nền `backgroundSelected`, bo tròn) |
| `mascot-peek.png` | Ló đầu, hai tay bám mép sóng, mắt tròn tò mò, trái tim nhỏ (580 × 400, cắt từ `welcome-reference.webp`) | `Main` (Welcome): 180 × 124 trên mép sóng |
| `mascot-heart.png` | Ôm trái tim | Thẻ "Trợ lý AI (Elly)" ở tab Chăm sóc (72 px) |
| `mascot-care.png` | Xách hộp y tế | Khối "Sắp ra mắt" của tab Chăm sóc (120 px) |
| `mascot-calm.png` | Ngồi thiền, mắt nhắm | Chưa dùng; hợp với trạng thái trống hoặc chờ |

- Khi code: chép file cần dùng sang `assets/images/mascot/` và hiện bằng `expo-image` hoặc `Image`, `accessibilityElementsHidden` / `alt=""` vì chỉ để trang trí; chữ bên cạnh đã nói đủ.
- Không dùng mascot ở cảnh báo khẩn cấp (té ngã, SOS) hay báo lỗi: ở đó giữ icon và màu theo quy tắc.
- Ảnh được tách nền tự động, viền có thể còn vài điểm nhạt khi phóng to. Nếu cần bản sắc nét hơn, xin file gốc có nền trong suốt (PNG hoặc SVG) từ người vẽ.

**Cập nhật khi thiết kế đổi:** sửa trên canvas, tải các file `project/*.dc.html` của canvas về `artboards/`, rồi chạy lại script build.

## Quy ước chung

### Khung và bố cục
- Màn rộng 390 px (cùng cỡ màn Stitch). Lề ngang `Spacing.three` (16). Khoảng giữa các khối `Spacing.three` (16) hoặc `Spacing.four` (24).
- Tab có header trắng 64 px: avatar người thân + tên + nút đổi người thân, chuông thông báo có badge số chưa đọc. Header dính trên cùng, tab bar dính dưới cùng.
- **Tab bar sáng có khấc** (đổi 02/11/2026, theo ảnh tham chiếu thanh tab sáng có chấm teal): thanh nổi `#F1F3F4` rộng 358 (cách mép trái phải 16, đáy 10 cộng safe area), cao 64, bo 24, đổ bóng teal nhạt `drop-shadow(0 10px 24px rgba(0,104,93,0.14))` cộng một lớp `0 1px 2px rgba(0,27,60,0.06)` để tách thanh khỏi nền. Nội dung cuộn chạy bên dưới thanh, nên cuối mỗi tab chừa khoảng trống bằng chiều cao thanh.
  - **Khấc:** mép trên thanh lõm nhẹ ở tab đang mở, sâu 11, rộng 68, phần khoét được tô bằng màu nền màn (`background`), nên nội dung cuộn dưới thanh không lộ qua khấc. Đường khoét quanh tâm tab `cx`: `M cx-34 -2 C cx-20 -2 cx-19 11 cx 11 C cx+19 11 cx+20 -2 cx+34 -2 Z`, dùng làm mask cắt khỏi thanh. Tâm tab thứ i (0–4): `cx = 35.8 + 71.6 × i`.
  - **Chấm:** tròn bán kính 6, teal `#0F9A86` (3,15:1 trên nền thanh; `#14B8A0` cũ chỉ đạt 2,3:1), tâm cao hơn mép trên thanh 4 px (lơ lửng trên khấc), có quầng sáng `drop-shadow(0 3px 6px rgba(20,184,160,0.45))`.
  - **Icon:** hình Tabler Icons (đổi 24/11/2026), nét 1,8, cỡ 26, không chữ. Tab thường `#858C91` (3,1:1 trên nền thanh), tab đang mở teal `#00685D` nét 2,3 (6,0:1) có quầng sáng `drop-shadow(0 0 6px rgba(20,184,160,0.45))`; tab đang mở khác tab thường về độ sáng và độ dày nét, không chỉ về màu. Tối: tab thường `#8193AD` (4,2:1), tab đang mở `#6FD8C8` (7,7:1). Đổi 04/11/2026 sau đánh giá trên emulator (giá trị cũ `#00897A` / `#6B7378` chỉ khác nhau về sắc).
  - **Chuyển động khi đổi tab** (0,5 s, `cubic-bezier(.3,1.25,.5,1)`, có nảy nhẹ):
    1. Khấc trượt ngang từ tab cũ sang tab mới.
    2. Chấm đi cùng khấc nhưng nhảy vòng cung: lên cao 16 px ở giữa đường rồi rơi vào khấc mới.
    3. Icon tab mới nảy 0,8 → 1,12 → 1 (0,4 s, trễ 0,15 s) và đổi màu sang nhấn; icon tab cũ về xám.
    Lần đầu mở app (không có tab cũ): chỉ chấm nhảy lên rồi rơi vào khấc. Reduce motion: đổi ngay, không trượt, không nảy.
  - **Trợ năng:** mỗi nút có `accessibilityLabel` bằng tên tab (Trang chủ, Lịch trình, Chăm sóc, Báo cáo, Hồ sơ) và `accessibilityState={{ selected }}`; vùng chạm 71 × 64. Không có nhãn chữ nên người lớn tuổi có thể khó nhận ra tab; nếu thử nghiệm thấy nhầm, thêm nhãn 11 px dưới icon.
  - **Code:** `src/components/app-tabs.tsx` hiện dùng tab bar native; kiểu này cần tab bar tuỳ biến: `react-native-svg` vẽ thanh với `Mask` (hoặc `Path` dựng sẵn cả khấc theo `cx`), `react-native-reanimated` cho `cx` (`withSpring`, damping khoảng 14) và vòng cung của chấm. Kiểm tra docs Expo SDK 58 về `Tabs` tuỳ biến (`expo-router/ui` hoặc `tabBar` của React Navigation) trước khi chọn.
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
| `success` / `successSoft` / `onSuccessSoft` | `#2F9464` / `#E7F5EE` / `#1E6B47` | Chấm trực tuyến, "Đã uống", "Bình thường" |
| `warning` / `warningSoft` / `onWarningSoft` | `#C96A22` / `#FDEFE3` / `#8A4A0F` | Liều bị lỡ, dị ứng, pin yếu. Icon cảnh báo dùng `#A3561B`. |

`success` và `warning` (sáng) đậm hơn giá trị Stitch `#52B788` / `#F4A261` từ 04/11/2026: chúng tô ô ngày, thanh tiến độ, chấm chú thích và viền liều lỡ, nên phải đạt 3:1 trên card (WCAG 1.4.11). Artboard vẫn vẽ màu cũ; khi code, lấy token.
| `emergency` / `emergencySoft` / `onEmergencySoft` | `#E63946` / `#FDE8EA` / `#B3202D` | **Chỉ** cảnh báo té ngã, SOS, nút gọi 115 |
| `neutralSoft` | `#EEF1F0` | Chip "Bỏ qua", "Nhập tay", trạng thái đã xử lý |
| `shadow` | `0 8px 24px rgba(29,53,87,0.06)` | Card nổi (RN: `boxShadow` style prop) |

Màu đỏ khẩn cấp không dùng cho liều lỡ hay dị ứng: những cái đó dùng `warning` (quy tắc trong CLAUDE.md).

### Token cho redesign 02/11 (Task 1)

| Semantic token | Light | Dark |
|---|---|---|
| `tabSurface` | #F1F3F4 | #183153 |
| `tabActive` | #00897A | #6FD8C8 |
| `tabInactive` | #6B7378 | #BCC9C6 |
| `tabIndicator` | #14B8A0 | #6FD8C8 |
| `mascotSpark` | #F2DC5D | #F2DC5D |

Kích thước/timing lấy từ `TabBar` và `WelcomeArt` trong theme; bóng lấy từ `tabShadow`, `tabIndicatorShadow`, `tabIconShadow` với màu semantic `tabShadow`, `tabEdgeShadow`, `tabIndicatorGlow`. Token chưa được gắn vào màn cho tới Task 2–3. Không thay font/props của primitive UI đang có.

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
| Card section có chevron, đếm `x/y` | `Section` trong `elder-form.tsx` | Đã có icon tile và badge đếm số mục đã điền. |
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
| `Main` | Welcome | `(auth)/welcome.tsx` | Keycloak | Đã kiểm light/dark, màn thấp và reduce motion trên Android 03/11; auth success chưa E2E |
| `Home` | Trang chủ | `(tabs)/index.tsx` | medications, medication-intakes, appointments, notifications | Có tổng liều/next-dose, lịch khám và3 thông báo tài khoản; đọc đủ trang có giới hạn và lỗi rõ |
| `Schedule` | Lịch trình: Thuốc | `(tabs)/schedule.tsx` (segment Thuốc) | medications, schedules, medication-intakes, members | Có |
| `Appointments` | Lịch trình: Lịch khám | `(tabs)/schedule.tsx` (segment Lịch khám) | `GET /appointments` | Có |
| `Care` | Chăm sóc | `(tabs)/care.tsx` | thẻ AI đếm `GET /ai/conversations` → `totalElements` | Đã dựng Care và entry Elly |
| `Reports` | Báo cáo | `(tabs)/reports.tsx` | medication-intakes, appointments | Đã nối API; redesign tuân thủ 23/11 |
| `Profile` | Hồ sơ | `(tabs)/profile.tsx` | users/me, elder-profiles, members | Có hàng thành viên, chi tiết, chuông và link thiết bị kèm số ACTIVE |
| `EditProfile` | Thông tin cá nhân | `edit-profile.tsx` | `GET/PATCH /users/me` | Có bố cục Họ/Tên cùng hàng; chờ đối chiếu visual |
| `ElderNew` | Thêm người thân | `elder/new.tsx` | `POST /elder-profiles` | Có progress, icon/badge section, BMI và avatar; chờ đối chiếu visual |
| `ElderEdit` | Sửa hồ sơ | `elder/[id]/edit.tsx` | `GET/PATCH /elder-profiles/{id}` | Có progress, icon/badge section, BMI và avatar; chờ đối chiếu visual |
| `Invite` | Mời người cùng theo dõi | `elder/[id]/invite.tsx` | `POST .../members` | Có, thêm thẻ người thân + icon quyền |
| `ElderDetail` | Chi tiết hồ sơ | `elder/[id]/index.tsx` | `GET /elder-profiles/{id}`, `DELETE` (lưu trữ) | Có; chờ đối chiếu visual |
| `MemberEdit` | Quyền thành viên | `elder/[id]/members/[memberId].tsx` | `PATCH`/`DELETE .../members/{memberId}` | Có; chỉ OWNER, chờ đối chiếu visual |
| `NotificationDevices` | Thông báo và thiết bị | `notification-devices.tsx` | `GET /push-subscriptions`, `DELETE .../{deviceId}` | Có current/other, trạng thái và xác nhận thu hồi |
| `Notifications` | Thông báo | `notifications.tsx` | `GET /notifications`, `PATCH .../read-all`, `PATCH .../{id}/read`, `GET .../unread-count` | Đã làm (E8) |
| `FallAlert` | Cảnh báo té ngã | **mới** `notifications/[id].tsx` (khi `severity=CRITICAL`) | `GET /notifications/{id}`, `PATCH .../read` | Chưa có |
| `MedicationDetail` | Chi tiết thuốc | `elder/[id]/medications/[medicationId]/index.tsx` | medication, schedules, intakes | Có |
| `MedicationForm` | Thêm / sửa thuốc | `elder/[id]/medications/new.tsx`, `elder/[id]/medications/[medicationId]/edit.tsx` | `POST/PATCH .../medications` | Có |
| `ScheduleForm` | Thêm / sửa lịch uống | `elder/[id]/medications/[medicationId]/schedules/new.tsx`, `elder/[id]/medications/[medicationId]/schedules/[scheduleId].tsx` | `POST/PATCH/DELETE /medications/{id}/schedules` | Có |
| Không có artboard | Thuốc tạm ngừng và đã lưu trữ | `elder/[id]/medications/index.tsx` | `GET .../medications` | Có |
| `AppointmentDetail` | Chi tiết lịch khám | `elder/[id]/appointments/[appointmentId]/index.tsx` | appointment, reminders, complete, cancel | Có (đánh dấu / hủy chờ backend sửa lỗi PATCH 500) |
| `AppointmentForm` | Thêm / sửa lịch khám | `elder/[id]/appointments/new.tsx`, `elder/[id]/appointments/[appointmentId]/edit.tsx` | `POST/PATCH /appointments`, `PUT/DELETE .../reminders` | Có (sửa chờ backend sửa lỗi PATCH 500) |
| `AiConversations` | Trợ lý AI: danh sách cuộc trò chuyện | `ai/index.tsx` | `GET /ai/conversations?page=&size=20` | Đã triển khai |
| `AiChatNew` | Cuộc trò chuyện mới | `ai/new.tsx` | `POST /ai/chat` (không `conversationId`) | Đã triển khai |
| `AiChat`, `AiChatError` | Trò chuyện (đang trả lời, gửi lỗi, đính kèm ảnh) | `ai/[conversationId].tsx` | `GET /ai/conversations/{id}`, `POST /ai/chat` | Đã triển khai |
| `AiChatActions` | Đổi tên, lưu trữ (sheet) | trong `ai/[conversationId].tsx` | `PATCH /ai/conversations/{id}`, `DELETE ...?version=` | Đã triển khai |
| `AiChatSheet` + nút Elly trên 5 tab | Popup hỏi Elly nhanh từ mọi tab chính | sheet trong `(tabs)/_layout.tsx` (không phải route) | `POST /ai/chat`, `GET /ai/conversations?size=1` | Đã code 04/11/2026 |

### Người thân đang xem

Các tab đều xem dữ liệu của **một** người thân, chọn ở header. Store `src/services/elders.ts` (đọc bằng `useElders()`) giữ `elderProfileId` đang chọn, mặc định là hồ sơ ACTIVE đầu tiên, nhớ lựa chọn bằng `expo-secure-store`. Không có hồ sơ nào thì `ElderTab` hiện `EmptyState` kèm nút "Thêm người thân".

## Spec từng màn

Field dưới đây là tên trong Swagger. Giới hạn ký tự lấy từ schema; form phải chặn trước khi gửi, giống `utils/elder-form.ts`.

### Trang chủ (`Home`)
- **Thuốc hôm nay:** `x/y liều đã uống`, thanh chia đoạn theo từng liều (teal TAKEN, cam MISSED, xám SKIPPED, nhạt PENDING), pill "n liều bị lỡ" khi có MISSED.
- **Liều tiếp theo:** liều PENDING gần nhất. Nút "Đã uống" gọi `POST /medication-intakes/{intakeId}/taken`, "Bỏ qua" gọi `.../skip`. Hết liều trong ngày thì thay bằng dòng "Đã xong thuốc hôm nay".
- **Lịch khám sắp tới:** lịch SCHEDULED gần nhất, bấm sang Chi tiết lịch khám. Không có thì ẩn cả khối.
- **Thông báo gần đây:** 3 thông báo mới nhất; chấm teal = `read=false`; màu theo `severity` (CRITICAL dùng emergency), không theo `type`.
- Badge chuông: `GET /notifications/unread-count`, ẩn khi 0, hiện "9+" khi lớn hơn 9.
- **Vòng tay, cảnh báo và sức khỏe:** lối vào ở Trang chủ luôn theo hồ sơ đang chọn. Chế độ mặc định lấy nhịp tim, SpO₂ và lịch sử từ API. `EXPO_PUBLIC_HEALTH_DEMO=true` bật dữ liệu mẫu, gồm cả huyết áp và đường huyết. Chạm một vòng để xem biểu đồ theo kỳ. [Kế hoạch API](../superpowers/plans/2026-12-05-wearables-api-integration.md) · [Kịch bản trình diễn](../superpowers/plans/2026-12-05-wearables-alerts-demo.md#kịch-bản-trình-diễn)
- **Chuyển động bản demo:** nét viền vẽ một vòng theo chiều kim đồng hồ trong 430 ms, lệch nhau 45 ms. Icon, số đo và nhãn bắt đầu hiện sau 180 ms và rõ dần trong 260 ms. Khi bật giảm chuyển động, vòng hiện đầy đủ ngay. Số đo vẫn tiếp tục cập nhật.

### Lịch trình: Thuốc (`Schedule`)
- Thẻ cảnh báo cam khi hôm nay có MISSED.
- **Hôm nay:** mỗi intake là một `DoseRow`. TAKEN hiện giờ uống thật (`takenAt`) và người xác nhận (`resolvedByUserId` → tên thành viên). PENDING có "Đã uống" / "Bỏ qua". MISSED: không viền cam, pill "Bị lỡ" và hai nút "Đã uống muộn" / "Bỏ qua" (backend nhận cả hai từ 16/11/2026). Chỉ hiện liều của thuốc đang dùng (ACTIVE). Thẻ cảnh báo đầu tab có nút viền "Hỏi Elly nên làm gì" mở `ai/new`. "Bỏ qua" mở ô ghi chú (`notes`, tối đa 1000 ký tự, không bắt buộc).
- **Thuốc đang dùng:** `GET /elder-profiles/{id}/medications?status=ACTIVE`; dòng phụ là `form • purpose • lịch tóm tắt`.
- VIEWER chỉ xem: ẩn các nút ghi nhận và "Thêm thuốc".
- Đo backend thật 30/10/2026: PENDING ghi Đã uống/Bỏ qua được; MISSED gọi cả hai thao tác đều trả 409 `MEDICATION_INTAKE_NOT_PENDING`, vẫn MISSED (BE-10). Nút MISSED theo thiết kế đã có trong frontend, tiêu chí ghi nhận còn chờ backend; không tự đổi trạng thái theo đồng hồ.

### Lịch trình: Lịch khám (`Appointments`)
- Chip lọc Sắp tới / Đã khám / Đã hủy = `status` SCHEDULED / COMPLETED / CANCELLED.
- Card: `DateBlock`, "Ngày mai • 09:00 - 10:00" (`appointmentAt` + `estimatedDurationMinutes`), `title`, `doctorName • specialty`, khối nơi khám + `notes`, dòng "Nhắc trước" từ reminders.
- Sắp tới gồm cả lịch SCHEDULED đã qua giờ (pill cam "Chưa đánh dấu đã khám"); chỉ thẻ đầu tiên chưa tới giờ hiện đủ nơi khám, ghi chú, nhắc trước.

### Chăm sóc (`Care`)
- Header trắng như tab Hồ sơ (tiêu đề "Chăm sóc" + chuông thông báo), đứng yên khi cuộn (thêm 04/11/2026 sau đánh giá trên emulator: trước đó tab không có header và nội dung cuộn dưới thanh trạng thái). Artboard `Care` chưa vẽ header này.
- Thẻ "Trợ lý AI (Elly)" ở đầu tab (thêm 02/11/2026): nút "Hỏi Elly" mở `AiChatNew`; hàng "Cuộc trò chuyện đã lưu" mở `AiConversations`, số bên phải là `totalElements`, ẩn số khi 0.
- Bên dưới giữ "Sắp ra mắt": icon, tiêu đề, mô tả, 3 tiện ích sắp có. Không có form đăng ký email vì không có API.
- Lý do đặt ở đây: tab bar đã đủ 5 tab, và Trợ lý AI không gắn với người thân đang chọn nên không nằm trong `ElderTab`.

### Báo cáo (`Reports`)
- Redesign 23/11/2026 (`docs/superpowers/plans/2026-11-23-reports-adherence.md`, mockup `docs/design/proposals/reports-adherence.html`): segment trượt 7/30 ngày; thẻ tóm tắt có donut (cam dưới 80%), "x/y liều đã uống", câu trạng thái, lưới Đã uống / Bị lỡ / Bỏ qua / Đang chờ (token `pending`); lịch sử 7 ngày là dải 7 cột với dấu tóm tắt ngày (lỡ → bỏ qua → còn chờ → uống đủ), 30 ngày là biểu đồ cột có vạch 80%, chạm chọn ngày, "Xem chi tiết" mở sheet; sheet chi tiết ngày chỉ đọc, kéo phần đầu sheet để đóng. Đọc liều 30 ngày một lần, kỳ 7 ngày tính từ đó. Tuân thủ = TAKEN / (TAKEN + MISSED + SKIPPED), không tính PENDING.
- Bên dưới giữ: theo từng thuốc (thanh ngang, cam khi dưới 80%), liều lỡ và bỏ qua gom theo thuốc (đổi 04/11/2026 sau đánh giá trên emulator: mỗi thuốc một dòng "n lần bị lỡ, m lần bỏ qua • gần nhất dd/MM HH:mm • ghi chú gần nhất", thuốc lỡ nhiều nhất lên đầu, bấm mở Chi tiết thuốc; phía trên là một câu tóm tắt, ví dụ "26 liều bị lỡ và 1 liều bỏ qua trong kỳ, phần lớn vào buổi sáng", chỉ nêu buổi khi có từ 3 liều và một buổi chiếm quá nửa; `exceptionsByMedication` trong `utils/reports.ts`), đếm lịch khám theo trạng thái.
- Quyết định Reports ngày03/11/2026: đã chốt warning dưới80%; kỳ7/30 gồm hôm nay theo giờ thiết bị. Tỷ lệ TAKEN/(TAKEN+MISSED+SKIPPED), mẫu số0 hiện “Chưa có dữ liệu”. Count lịch khám theo ngày hẹn trong kỳ; “Sắp tới” chỉ SCHEDULED tương lai trong kỳ. Chi tiết tại D3–D6 của plan redesign.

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
- Lọc: Tất cả, Chưa đọc (`read=false`), Thuốc (`MEDICATION_REMINDER`), Lịch khám (`APPOINTMENT_REMINDER`). SOS và té ngã xuất hiện trong “Tất cả” và “Chưa đọc”, mở chi tiết **Cảnh báo thiết bị** khi có `elderProfileId` và `alertId`. Màu theo `severity` (CRITICAL dùng emergency). Nhóm Hôm nay / Hôm qua / Trước đó theo `occurredAt`. Phân trang bằng `page` và “Xem thông báo cũ hơn”.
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

### Trợ lý AI: Elly (`AiConversations`, `AiChatNew`, `AiChat`, `AiChatError`, `AiChatActions`)
**Tên hiển thị của trợ lý là "Elly"** (đặt 02/11/2026), mascot làm avatar. Trên màn hình gọi trợ lý là Elly: tiêu đề danh sách "Elly", nhãn bong bóng "Elly", "Elly đang trả lời…", "Elly chưa trả lời kịp.". Chỉ thẻ ở tab Chăm sóc giữ "Trợ lý AI (Elly)" để người mới biết đây là AI.

Theo `docs/ELCA_Media_AI_Chatbot_Frontend_Handoff.docx` và Swagger `openapi-2026-10-30.json`. App chỉ có người đã đăng nhập nên chỉ dùng luồng có token; luồng khách (không token, `conversationId: null`) không thiết kế.

- **Danh sách:** `GET /ai/conversations` (chỉ ACTIVE). Mỗi hàng: `title` (xuống dòng, không cắt), `lastMessageAt` (giờ nếu hôm nay, "Hôm qua, HH:mm", còn lại `dd/MM/yyyy`), nhóm Hôm nay / Hôm qua / Trước đó như Thông báo. "Xem cuộc trò chuyện cũ hơn" tải `page` tiếp (`usePagedList`). Trống: `EmptyState` icon chat + "Chưa có cuộc trò chuyện nào." + nút "Hỏi Elly". Dòng cuối: cuộc trò chuyện chỉ người dùng đó xem được.
- **Cuộc trò chuyện mới:** gợi ý câu hỏi là nút gửi luôn câu đó. Khối lưu ý (`secondarySoft`): chỉ để tham khảo, gọi 115 khi khẩn cấp; Elly không đọc hồ sơ người thân (API không nhận `elderProfileId`). Câu gửi đầu tiên không có `conversationId`; nhận `conversationId` từ response rồi `router.replace` sang `ai/[conversationId]`.
- **Gửi câu hỏi:** `POST /ai/chat` dùng scalar QUERY (`conversationId`, `clientMessageId`, `message`) và multipart cho `images`, đã đo text-only và ảnh-only thành công. UUID mới cho mỗi câu, giữ nguyên nội dung/ảnh/ID khi retry. Message trim tối đa4000; tối đa3 ảnh JPG/PNG/WebP, tổng client chặn bảo thủ ở20.000.000 bytes (backend chưa xác nhận byte boundary). SDK58 dùng File/Blob cho multipart, không URI-object/base64 và không tự đặt Content-Type.
- **Retry câu đầu:** backend hiện tạo hội thoại mới khi cùng clientMessageId nhưng chưa có conversationId. Theo lựa chọn người dùng03/11/2026, không tự retry; nút Thử lại mở ConfirmDialog cảnh báo có thể tạo cuộc trò chuyện mới/câu trả lời trùng. Retry trong hội thoại đã biết ID được đo duplicate=true. POST thành công nhưng GET lỗi chỉ yêu cầu tải lại, không bắt gửi POST lần nữa.
- **Trạng thái tin nhắn:** USER "Đang gửi…" → "Đã gửi"; ASSISTANT đang chờ là bong bóng skeleton 3 dòng kèm "Elly • Đang trả lời…" (`role="status"`, không spinner). Trong lúc chờ, ô nhập, nút ảnh và nút gửi khoá. `duplicate: true` thì không thêm bong bóng thứ hai. Mở lại cuộc trò chuyện có tin `PROCESSING` thì giữ skeleton và tải lại sau vài giây (`AI_MESSAGE_PROCESSING_CONFLICT`).
- **Bong bóng:** người dùng bên phải, nền `primary`, chữ trắng, góc dưới phải 4. Elly bên trái, card trắng viền `border`, avatar mascot 36 px (`mascot-avatar.png`), nhãn "Elly", góc trên trái 4. Câu trả lời là văn bản thường; nếu backend trả Markdown thì hiện đoạn, danh sách gạch đầu dòng và chữ đậm, không hiện bảng hay link lạ. Ảnh đính kèm hiện trên bong bóng (180 × 220, `readUrl` là signed URL 10 phút: lấy lại từ `GET /ai/conversations/{id}` khi tải lỗi, không lưu lâu).
- **Lỗi:** câu gửi lỗi giữ trong danh sách, dưới bong bóng là dòng cảnh báo (`warningStrong`, `role="alert"`) và nút viền "Thử lại" (cùng `clientMessageId`, cùng nội dung). Chữ theo mã:

  | Mã | Chữ hiện | Thử lại |
  |---|---|---|
  | `AI_PROVIDER_TIMEOUT`, lỗi mạng | Elly chưa trả lời kịp. | Có |
  | `AI_PROVIDER_RATE_LIMITED` | Elly đang bận. Thử lại sau ít phút. | Có, không tự thử |
  | `AI_PROVIDER_MODEL_ACCESS_DENIED`, 5xx | Elly tạm thời không hoạt động. | Có |
  | `AI_MESSAGE_EMPTY` | (chặn trước, nút gửi khoá) | |
  | `MESSAGE_CONTENT_TOO_LONG` | Câu hỏi tối đa 4.000 ký tự. (đếm hiện từ 3.600) | |
  | `AI_ATTACHMENT_LIMIT_EXCEEDED` / `_SIZE_EXCEEDED` / `_TYPE_NOT_SUPPORTED` | Tối đa 3 ảnh. / Tổng dung lượng ảnh quá 20 MB. / Chỉ gửi được ảnh JPG, PNG hoặc WebP. (dưới khay ảnh) | |
  | `AI_CLIENT_MESSAGE_ID_CONFLICT` | Nội dung đã thay đổi. Hãy gửi thành câu hỏi mới. | Không tự đổi UUID/gửi lại |
  | `AI_CONVERSATION_ARCHIVED` | Cuộc trò chuyện đã lưu trữ. Hãy bắt đầu cuộc trò chuyện mới. (ẩn ô nhập) | |
  | `AI_CONVERSATION_NOT_FOUND` | quay về danh sách, bỏ id khỏi state | |

- **Khay ảnh:** nút "Thêm ảnh" (44 px, `expo-image-picker`, chọn nhiều, giới hạn còn lại). Ảnh chờ gửi 64 px bo 12, nút bỏ "Bỏ ảnh n" (vùng chạm 44), đếm "n/3 ảnh". Đủ 3 ảnh thì khoá nút thêm.
- **Đổi tên, lưu trữ (sheet từ nút ⋮):** ô "Tên cuộc trò chuyện" (bắt buộc, tối đa 200, đếm ký tự), "Lưu tên" gửi `PATCH {title, version}`. "Lưu trữ cuộc trò chuyện" (viền `error`) hỏi lại bằng `ConfirmDialog` rồi `DELETE ...?version=`, xong quay về danh sách. `AI_CONVERSATION_VERSION_CONFLICT`: tải lại cuộc trò chuyện rồi báo câu 409 chung. Không có cách xem lại cuộc đã lưu trữ (API chỉ liệt kê ACTIVE).
- **Đăng xuất:** xoá cuộc trò chuyện đang mở và danh sách khỏi state.
- Thiết kế chưa vẽ dark mode; màu lấy từ token như các màn khác.

### Popup hỏi Elly từ tab (`AiChatSheet`, nút Elly trên `Home`, `Schedule`, `Appointments`, `Care`, `Reports`, `Profile`)
Thêm 04/11/2026: người dùng hỏi Elly ở bất kỳ tab chính nào mà không rời tab.

- **Nút Elly:** tròn 56 px, nền trắng, viền `tabIndicator` 2 px (`#0F9A86` sau đánh giá 04/11/2026; artboard vẽ `#14B8A0`, chỉ đạt 2,3:1), bóng `0 8px 20px rgba(0,104,93,0.22)`, bên trong là `mascot-avatar.png` 52 px. Nằm góc phải, ngay trên tab bar (cách mép phải tab bar 2 px, đáy nút cao hơn mép trên tab bar 18 px), nổi cố định khi cuộn. `accessibilityLabel="Hỏi Elly"`, `accessibilityRole="button"`. Chỉ có trên 5 tab chính; không hiện trên màn stack (chi tiết, form, các màn `ai/…`) và khi bàn phím mở.
- **Gợi ý lần đầu (chỉ Trang chủ):** bong bóng trắng "Hỏi Elly bất cứ lúc nào" bên trái nút, hiện sau 0,8 s, tự ẩn khi người dùng bấm nút hoặc sau lần mở app thứ ba; nhớ đã xem bằng `expo-secure-store` như lựa chọn người thân. Chỉ trang trí, ẩn với trình đọc màn hình (nhãn nút đã đủ).
- **Popup:** sheet cao khoảng 83% màn (700/844), bo trên 24, nền `background`, scrim `rgba(0,27,60,0.45)`; bấm scrim, nút X hoặc nút Back Android đều đóng (kéo tay cầm xuống để đóng chưa làm: tay cầm chỉ là dấu hiệu). `accessibilityViewIsModal`, focus vào tiêu đề "Elly" khi mở.
  - **Header:** avatar 40, "Elly", dòng phụ "Trợ lý AI • chỉ để tham khảo"; nút "Mở toàn màn hình" (mở `ai/new`, hoặc `ai/[conversationId]` nếu đã có hội thoại trong popup, rồi đóng popup) và nút "Đóng".
  - **Khi chưa hỏi gì:** lời chào của Elly, 3 chip gợi ý (bấm là gửi luôn câu đó), hàng "Tiếp tục cuộc trò chuyện gần nhất" (`GET /ai/conversations?page=0&size=1`; ẩn khi chưa có; bấm mở `ai/[conversationId]`), link "Xem tất cả cuộc trò chuyện" (`ai/index`), dòng lưu ý cuối (không đọc hồ sơ người thân, gọi 115 khi khẩn cấp).
  - **Sau câu hỏi đầu:** thân popup thành khung chat giống `AiChat` (bong bóng, đang trả lời, lỗi + "Thử lại"), cùng luật `clientMessageId` / `conversationId` như màn chat. Tái dùng `ai-chat.tsx`, `ai-message.tsx`, `ai-composer.tsx`, không viết lại.
  - Đóng popup giữa chừng: giữ hội thoại trong state cho tới khi app bị tắt hoặc đăng xuất, mở lại thấy tiếp. Câu đang gửi dở vẫn chạy; trả lời về khi popup đóng thì không báo gì thêm. Chữ đang gõ dở trong ô nhập mất khi đóng.
  - Cuộc trò chuyện của popup bị lưu trữ (ở màn toàn màn hình hoặc máy khác): `GET` trả 409 `AI_CONVERSATION_ARCHIVED`, popup bỏ id và quay về màn bắt đầu.
  - Gợi ý theo tab (đề xuất, chưa code, chốt với nhóm; hiện mọi tab dùng 3 gợi ý của artboard): Trang chủ và Hồ sơ dùng gợi ý chung như artboard; Lịch trình hỏi về thuốc ("Quên một liều thuốc thì làm gì?"); Báo cáo hỏi về đọc chỉ số; Chăm sóc hỏi về chăm sóc tại nhà.
- **Chuyển động:** nút nhấp nhô nhẹ (lên 3 px, 3,2 s, 3 lần rồi đứng yên: lặp mãi tốn pin và làm màn hình không bao giờ rảnh cho công cụ kiểm thử); popup trượt lên 320 ms `cubic-bezier(.2,.9,.3,1)`, scrim mờ dần 250 ms; gợi ý lần đầu trượt vào 300 ms. Reduce motion: không nhấp nhô, popup hiện ngay.
- **Code:** nút và sheet đặt một lần trong `src/app/(app)/(tabs)/_layout.tsx` (cạnh `AppTabs`), không lặp trong từng tab. Sheet là lớp phủ `View` tuyệt đối ngay trong cửa sổ của app (không dùng `Modal`: trên Android cửa sổ `Modal` đôi khi đo thiếu 195 px ở lần mở đầu, ô nhập bị tab bar che), `Animated.View` của Reanimated cho trượt và mờ, `BackHandler` cho nút Back, tab phía sau `importantForAccessibility="no-hide-descendants"` khi popup mở. Store `services/elly.ts`, hook `useElly()`; `AiChat` nhận prop `embedded`. Không thêm thư viện bottom sheet.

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
- Mascot ở Welcome (`Main`), theo ảnh tham chiếu `assets/mascot/welcome-reference.webp` (02/11/2026): mascot ló đầu, hai tay bám mép sóng, mắt tròn tò mò, ba vạch sáng vàng bên cạnh.
  - **Chiều cao:** vùng teal co giãn theo màn nhưng tối thiểu 230 px, để mascot và vạch sáng không bị cắt. Phần chữ và nút bên dưới cao khoảng 534 px, nên màn dưới khoảng 770 px sẽ phải cuộn.
  - **Sóng:** vẽ theo ảnh tham chiếu, trong hệ toạ độ của ảnh (1254 px) rồi thu về 390 px: `viewBox="0 380 1254 700"`, khung 390 × 218 sát đáy vùng teal. Đường: `M0 812 C110 772 220 738 330 736 C450 734 560 786 690 856 C810 922 920 962 1010 958 C1120 954 1200 922 1254 900 V1080 H0 Z`, nền `#F4FAF9` (cùng màu nền màn).
  - **Mascot:** `mascot-peek.png` 180 × 124 ở `left` 12, `bottom` 86, **vẽ sau sóng** (đè lên sóng) vì hai bàn tay nằm trên mép sóng. Mép dưới ảnh đã cắt theo đúng đường sóng.
  - **Vạch sáng:** 3 nét vàng `#F2DC5D`, dày 10 (đơn vị ảnh), đầu tròn, ở góc trên phải đầu mascot: `M512 424 L522 458`, `M534 466 L562 446`, `M540 492 L578 486` (cùng `viewBox` với sóng).
  - **Chuyển động** (tính từ lúc splash ẩn):
    1. 0,3 s: mascot hiện dần và nảy lên từ thấp 28 px (vượt 6 px, lùi 2 px, về 0), 1,2 s.
    2. 1,4 s: vạch sáng bật ra (0,5 → 1,15 → 1, 0,4 s).
    3. Từ 2,4 s: vạch sáng nhấp nháy, chu kỳ 3 s (mờ xuống 25% rồi sáng lại, lặp).
  - RN: `react-native-reanimated` (đã cài): `withDelay` + `withSpring` cho mascot, `withRepeat(withSequence(...))` cho vạch sáng; sóng và vạch sáng dùng `react-native-svg`.
  - Chỉ chạy một lần mỗi lần mở Welcome (trừ vạch sáng). Reduce motion (`useReducedMotion()`): hiện sẵn ở vị trí cuối, không nhấp nháy.
  - Ảnh trang trí, ẩn khỏi trình đọc màn hình.
  - Muốn mascot thật sự trồi lên từ sau sóng thì cần đầu và hai tay là hai lớp ảnh riêng (đầu sau sóng, tay trước sóng). Ảnh tham chiếu là một khối nên hiện tại chỉ nảy lên tại chỗ.
- Lỗi field: rung ngang một lần như `TextField` hiện tại.
- Icon: bộ Tabler Icons, đứng yên. Chỉ chuyển động một lượt sau tương tác: tick của chip và liều vừa uống nảy (`pop`, 300 ms), mắt hiện/ẩn mật khẩu nháy (`blink`, 240 ms), mũi tên mở dropdown nhích theo hướng nó chỉ (`nudge`, 240 ms), chuông lắc khi có thông báo mới (`wiggle`, 500 ms). Token `IconMotion`; tắt khi giảm chuyển động.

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
14. (AI) `POST /ai/chat`: Swagger khai `conversationId`, `clientMessageId`, `message` là query param, còn docx khai là field trong form-data. Backend nhận cách nào (hay cả hai)? Câu dài 4000 ký tự trong query có thể vượt giới hạn URL.
15. (AI) Docx mục 8 ghi model `qwen/qwen3.8-27b` còn bị chặn quyền, E2E guest và đăng nhập đang "Chờ model được bật". Đã chạy được chưa?
16. (AI) Trợ lý có biết gì về người thân không (system prompt có đưa hồ sơ vào không)? API không nhận `elderProfileId`, nên thiết kế ghi "Elly không đọc hồ sơ người thân trong app".
17. (AI) `answer` trả văn bản thường hay Markdown? Quyết định cách hiện danh sách và chữ đậm trong bong bóng.
18. (AI) Có API xem hoặc khôi phục cuộc trò chuyện đã lưu trữ không? Hiện chỉ liệt kê ACTIVE.
19. (Thông báo, thấy trên emulator 04/11/2026) `title` / `body` của thông báo nhắc thuốc đang là tiếng Anh ("Medication reminder" / "It is time to take the scheduled medication.") và không nêu tên thuốc hay giờ uống. App hiện nguyên văn, cả trong push lẫn hộp thư. Backend có trả tiếng Việt, kèm tên thuốc và giờ (như artboard: "Đến giờ uống Metformin 500 mg", "Lỡ liều Vitamin tổng hợp") không? Nếu không, `data` có đủ `medicationName` / `scheduledAt` để app tự ghép câu không?

## Thứ tự làm đề xuất
1. Token mới trong `theme.ts` và các component dùng chung ở mục trên.
2. Store người thân đang xem và `ElderSwitcherHeader`.
3. Lịch trình (thuốc + lịch khám) với các form, vì đã đủ API.
4. Trang chủ và Thông báo.
5. Chi tiết hồ sơ, Quyền thành viên, Thông báo và thiết bị.
6. Báo cáo, sau khi backend trả lời câu 1.
7. Trợ lý AI (thẻ ở Chăm sóc, danh sách, trò chuyện, sheet), sau khi backend trả lời câu 14 và 15.
