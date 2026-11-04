# UI Redesign theo design ngày 02/11/2026 — Implementation Plan

> **Cho agent thực thi:** đọc `AGENTS.md`, toàn bộ plan và các file trong “Bản đồ file” của giai đoạn được giao trước khi sửa. REQUIRED SUB-SKILL: `superpowers:executing-plans`; chỉ dùng `superpowers:subagent-driven-development` nếu người dùng chọn cách đó. Làm từng task, tick checkbox khi đã có bằng chứng. Cuối mỗi task chạy “Kiểm tra”, dừng và báo kết quả, phần chưa xác minh và commit message đề xuất. Không `git commit` / `git push`. Người dùng đã yêu cầu bắt đầu triển khai; thực hiện từng task và dừng báo cuối task theo AGENTS.md.

**Goal:** đưa toàn bộ 26 artboard trong `docs/design/artboards/` vào lộ trình triển khai, cập nhật UI đang có trước và tách các tính năng mới cần backend xác nhận.

**Architecture:** giữ Expo Router, các store/session/API và quy tắc nghiệp vụ hiện có; thay đổi qua token, component dùng chung rồi tới từng nhóm màn. Thanh tab chuyển từ NativeTabs sang JavaScript tabs với thanh SVG tùy biến. Home tận dụng API hiện có; Reports, cảnh báo khẩn cấp và Elly có điều kiện mở riêng, không tạo dữ liệu giả trong bản app giao người dùng.

**Tech Stack:** `expo ~58.0.22`, `expo-router ~58.0.29`, React Native `0.88.1`, React `19.3.0`, TypeScript strict, React Compiler, Reanimated `4.7.1`, Worklets `0.13.0`, SVG `15.16.0`. Dùng dependency đã cài, npm và Node ≥22.18.

**Spec:** `docs/design/README.md`, 26 file `docs/design/artboards/*.dc.html`, `docs/design/assets/mascot/`, Swagger `docs/design/api/openapi-2026-10-30.json`, ba tài liệu handoff `.docx` trong `docs/` và các ngoại lệ backend trong `AGENTS.md`.

**Trạng thái:** đã được người dùng yêu cầu triển khai; Task 1–9 đã có phần triển khai; phase B có Home và quản lý thiết bị dùng API thật. Các giới hạn nghiệm thu thiết bị/backend của phase A/B ghi ở kết quả bên dưới. Người dùng đã chọn **toàn bộ design, chia rõ giai đoạn**. Các lựa chọn kỹ thuật dưới đây là đề xuất của agent để thực thi sau khi duyệt plan; các câu hỏi sản phẩm/backend chưa có đáp án được giữ tại mục riêng.

## Ràng buộc chung

- Android trước; giữ tương thích iOS trong code nhưng push iOS chưa có cấu hình Firebase. Không thêm web build, `.web.*`, CSS/Tailwind hay UI kit web.
- Artboard rộng 390 px là mốc so sánh, không cố định chiều rộng màn thật. Nội dung dài xuống dòng; hàng/pill không che nhau; kiểm tra thêm màn hẹp và tăng cỡ chữ hệ thống.
- Lexend; nền light `#F4FAF9`, text `#001B3C`, primary `#00685D`. Lề thường 16, Welcome 24; radius input/button/card 8/12/16. Giá trị chỉ khai báo trong `theme.ts`, theo lớp primitive → semantic → component.
- Thiết kế chỉ có light; dark lấy semantic token tương ứng. Không dùng nền trắng/chữ trắng cố định cho dark, kể cả bong bóng chat.
- Loading = `Skeleton`; lỗi = `ErrorNotice` + “Thử lại”; refresh lỗi giữ dữ liệu cũ; không biến lỗi tải thành số 0 hoặc trạng thái rỗng.
- VIEWER không thấy nút sửa/ghi nhận/xóa. Route sửa vẫn kiểm quyền. Destructive action hỏi bằng `ConfirmDialog`; 400 focus field đầu tiên, 409 dùng thông điệp và mã lỗi hiện có.
- Icon-only có nhãn; tab có selected, chip radio/checkbox có checked; touch target ≥44 px; cảnh báo có role alert. Không chỉ dùng màu để phân biệt trạng thái.
- Reanimated 4 và Worklets; reduce motion hiện ngay trạng thái cuối, không loop. Không RN Animated, không thêm Babel config. Ngoài worklet dùng `.get()` / `.set()`.
- Không thay auth Keycloak, cách giữ token, multipart `data` của elder, quy tắc nhắc lịch hoặc tự suy MISSED từ đồng hồ trong công việc redesign.
- Giữ T-051/T-052 chờ BE-10 và các thao tác PATCH lịch khám chờ sửa lỗi 500. Làm đẹp màn không đồng nghĩa các thao tác đó đã được backend sửa.
- Chỉ thêm check Node cho logic mới/đổi; không cài Jest hay viết test kiểm lại từng dòng style. Check thuần không runtime import React Native, alias `@/` hoặc file `.ts` khác.
- Thêm route trước nơi link tới nó; chạy Metro sinh typed routes trước `tsc`. Không sửa `.expo/types/router.d.ts` bằng tay.

## Hiện trạng và khác biệt đã xác minh

Mốc nguồn là commit `53865e4` (`chore: visualize UI before implement`). Working tree sạch trước khi lập plan.

| Nhóm | Code hiện tại | Khoảng cách tới design |
|---|---|---|
| Welcome | Có luồng Keycloak và AuthHeader SVG | Chưa có mascot peek, sóng và timeline mới |
| Thanh tab | `app-tabs.tsx` dùng NativeTabs, có chữ | Design mới là thanh nổi sáng, khấc trong suốt, chấm teal, icon nét, không chữ |
| Thuốc, lịch uống, lịch khám | Có route, form, danh sách, detail và check | Đối chiếu và sửa phần lệch; không xây lại nghiệp vụ |
| Hồ sơ người thân | Có progress, icon section, BMI, avatar, detail và quyền thành viên | README ghi một số màn “chưa có” nhưng code đã có; cần audit trước khi sửa |
| Thông báo | Có grouping, filter, unread store, push/banner | Thiếu chuông ở Hồ sơ, quản lý thiết bị và route cảnh báo |
| Home / Reports | Đang EmptyState | Là tính năng đọc dữ liệu mới, không chỉ sửa style |
| Care | EmptyState “Sắp ra mắt” | Thiếu bố cục dịch vụ, mascot và thẻ Elly |
| Elly | Chưa có API wrapper, logic hoặc route AI | Năm artboard mới cần triển khai cả flow, không chỉ dựng bong bóng |

### Sai khác nguồn cần xử lý trước khi code phần liên quan

1. Bảng route README đánh dấu `ElderDetail`, `MemberEdit` là mới; cả hai đã có. Mục `Main` ghi “giữ nguyên”, nhưng spec chuyển động ngày 02/11 và artboard đã đổi. Task 1 cập nhật bảng theo bằng chứng và ghi mốc phiên bản.
2. `Notifications.dc.html` còn chip “Khẩn cấp”, trong khi README và code đã bỏ vì chưa có flow SOS/té ngã. **Giữ 4 filter đã có**, không khôi phục chip. Ghi khác biệt vào README khi người dùng duyệt plan này.
3. Reports ghi ngưỡng cam dưới 80% là đề xuất cần chốt; API không có tổng hợp liều theo người thân/khoảng ngày. Không triển khai thống kê trên dữ liệu bị cắt trang.
4. Chat: Swagger đặt `conversationId`, `clientMessageId`, `message` trong query; handoff đặt chúng trong multipart. Task 12 phải đo/xác nhận trước khi chọn body.
5. README yêu cầu mọi CRITICAL mở màn FallAlert, trong khi type có cả FALL/SOS/SYSTEM và artboard nói riêng “Phát hiện té ngã”. Cần chốt loại nào dùng màn này và lúc đánh dấu đã đọc; không route mọi CRITICAL vào một thông điệp té ngã.
6. Mẫu iPhone/Web trong artboard thiết bị là dữ liệu minh họa. Hiển thị platform mà backend trả về không có nghĩa thêm push iOS/web vào app.

## Hướng triển khai và quyết định

- **Đã chọn về phạm vi:** toàn bộ design, chia giai đoạn. Giai đoạn A hoàn thiện UI đang có; B thêm màn có thể dùng API hiện tại; C mở theo điều kiện backend/sản phẩm; D nghiệm thu tổng thể.
- **Đề xuất kỹ thuật:** triển khai tăng dần trên component có sẵn. Viết lại toàn bộ màn sẽ phải làm lại quyền, form và xử lý lỗi đã có; sửa từng màn độc lập lại dễ lệch token và nhân bản component. Vì vậy làm nền chung trước, giữ các rule/service hiện hữu.
- **Thanh tab:** dùng `Tabs` và `BottomTabBarProps` từ `expo-router/js-tabs`, giữ năm route `index`, `schedule`, `care`, `reports`, `profile`. Dùng `tabBar` tùy biến thay vì dựng navigator mới. `expo-router/ui` linh hoạt nhưng experimental và không cần thiết cho năm route hiện tại.
- **API SDK 58 đã kiểm trên package cài:** `BottomTabBarProps` có `state`, `descriptors`, `emitter`, `navigateToTab(routeKey)`, `insets`; không chép mẫu cũ dùng `props.navigation.navigate`. Đọc `build/layouts/Tabs.d.ts` và `build/react-navigation/bottom-tabs/types.d.ts` khi bắt đầu Task 3.
- **Không làm lại cái đã có:** progress/BMI/section elder, layout Họ/Tên, detail/member và intake actions chỉ sửa sau khi so ảnh có sai khác cụ thể.
- **Component mới có phạm vi rõ:** `FloatingTabBar` chỉ vẽ/điều khiển thanh tab; `NotificationBell` tách chuông đang có để dùng ở header người thân và Hồ sơ; `useTabContentInset` quản lý khoảng cuối tab. Các component AI chỉ mở ở Task 13–15, theo đúng artboard; skeleton/error/empty dùng component chung.
- **Home:** cho phép dùng fan-out per-medication giống Lịch trình cho dữ liệu hôm nay. Phải đọc đủ danh sách thuốc ACTIVE, giới hạn đồng thời request và báo lỗi nếu `dosesBetween` không đọc đủ; không mở rộng cách này thành báo cáo 30 ngày một cách ngầm định.
- **Ngoài phạm vi:** Keycloak UI, dữ liệu chỉ số sinh tồn/vòng tay/SOS chưa có API, đặt dịch vụ chăm sóc thật, guest AI, streaming AI, backend fixes và thiết kế màn “Thuốc tạm ngừng và đã lưu trữ” mới (chưa có artboard). Route thuốc lưu trữ hiện có vẫn phải hoạt động và nhận token chung.

## Review Focus

1. Tab nổi che dòng cuối hoặc cản nút bấm: Task 3 kiểm cuộn cuối cả năm tab, gesture/3-button navigation, bàn phím và stack overlay.
2. Kết quả người thân A trả về sau khi đã chọn B: Task 9 bỏ response cũ, không hiện/ghi nhận liều của A trên B; kiểm đổi qua lại nhanh và trở về app sau nửa đêm.
3. Thiếu trang hoặc một API lỗi làm báo cáo sai: Task 9/11 kiểm trang vượt giới hạn, thuốc tạm ngừng/lưu trữ, một nhánh tải lỗi; không hiển thị tỷ lệ từ dữ liệu thiếu.
4. Retry chat tạo hai cuộc trò chuyện hoặc trùng câu trả lời: Task 12/13/14 đo cả câu đầu chưa có conversationId và câu tiếp theo; cùng clientMessageId, duplicate không thêm bong bóng.
5. Đã đọc thông báo quá sớm làm pulse/đếm sai, hoặc CRITICAL không phải té ngã: Task 10 chốt chính sách đọc và route, kiểm mở từ inbox/push/banner, đọc từ thiết bị khác, 403/404.

## Các giai đoạn và phụ thuộc

| Giai đoạn | Task | Điều kiện và kết quả |
|---|---|---|
| A — UI hiện hữu | 1–7 | Làm được sau khi duyệt plan; baseline, token, Welcome, tab, hồ sơ, thuốc, lịch khám và inbox |
| B — Màn dùng API sẵn có | 8–9 | Thiết bị trước link từ Profile; Home dùng dữ liệu thật theo ngày |
| C — Hoàn tất design có điều kiện | 10–15 | Cảnh báo cần chốt trigger/read; Reports cần dữ liệu đủ và quy tắc; Elly cần hợp đồng chat/model |
| D — Nghiệm thu | 16 | Tất cả task trong phạm vi được giao có bằng chứng; phần chưa mở ghi blocked, không tick xong |

Thực thi từng task theo số. Nếu một task ở C chưa đủ điều kiện, **dừng báo**, không tự chuyển sang task sau. Khi người dùng yêu cầu chạy toàn bộ plan, có thể làm tiếp nhánh độc lập sau khi báo task bị chặn; giữ checkbox của nhánh đó chưa hoàn tất.

## Bản đồ file

Các đường dẫn dưới đây là tương đối với root repo. “Đọc” nghĩa là nguồn tham khảo, không mặc định sửa. Mọi task đều đọc `AGENTS.md`, README design và artboard được nêu ở task.

| File | Vai trò / thay đổi | Task |
|---|---|---|
| `docs/superpowers/plans/2026-11-02-ui-redesign.md`, `docs/design/README.md` | Tracking, khác biệt nguồn, trạng thái đúng theo code | 1, 16 |
| `docs/design/artboards/*.dc.html`, `docs/design/artboards/canvas.json`, `docs/design/prototype.html` | Đọc nguồn của 26 màn; không sửa prototype tay | 1–16 |
| `package.json`, `package-lock.json`, `app.json` | Đọc version/config; thêm npm check khi có logic mới; không đổi dependency cho style | 1, 9, 11, 13 |
| `src/constants/theme.ts`, `src/hooks/use-theme.ts`, `src/components/themed-text.tsx`, `src/components/themed-view.tsx` | Token light/dark, typography; chỉ sửa phần thiếu | 1 |
| `docs/design/assets/mascot/mascot-peek.png`, `welcome-reference.webp` | Đọc ảnh Welcome | 2 |
| `assets/images/mascot/mascot-peek.png` | Mới, chép nguyên asset từ docs | 2 |
| `src/components/auth-header.tsx`, `src/app/(auth)/welcome.tsx`, `src/app/_layout.tsx` | Sóng/mascot và thời điểm splash; root chỉ sửa nếu thật sự cần đồng bộ timeline | 2 |
| `src/components/app-tabs.tsx`, `src/app/(app)/(tabs)/_layout.tsx` | JavaScript tabs; layout hiện là wrapper, giữ nếu không cần đổi | 3 |
| `src/components/floating-tab-bar.tsx`, `src/hooks/use-tab-content-inset.ts` | Mới, thanh SVG và inset động | 3 |
| `src/components/empty-state.tsx`, `src/components/elder-tab.tsx`, năm file `src/app/(app)/(tabs)/{index,schedule,care,reports,profile}.tsx` | Inset tab, tránh dùng BottomTabInset cố định trong stack/nested state | 3 |
| `src/components/elder-card.tsx`, `elder-form.tsx`, `src/app/(app)/edit-profile.tsx`, `src/app/(app)/elder/new.tsx`, `elder/[id]/edit.tsx`, `elder/[id]/index.tsx`, `elder/[id]/invite.tsx`, `elder/[id]/members/[memberId].tsx` | Audit/chỉnh nhóm hồ sơ, giữ flow/permission | 4 |
| `src/components/notification-bell.tsx`, `src/components/elder-switcher-header.tsx`, `src/app/(app)/(tabs)/profile.tsx` | Mới NotificationBell tách từ header, dùng thêm ở Profile | 4 |
| `src/components/dose-row.tsx`, `medication-form.tsx`, `schedule-form.tsx`, `segmented-control.tsx`, `status-pill.tsx`, `list-card.tsx`, `src/app/(app)/(tabs)/schedule.tsx` | UI Thuốc/Lịch uống | 5 |
| `src/app/(app)/elder/[id]/medications/new.tsx`, `[medicationId]/edit.tsx`, `[medicationId]/index.tsx`, `[medicationId]/schedules/new.tsx`, `[medicationId]/schedules/[scheduleId].tsx` | Đọc/chỉnh màn thuốc và lịch uống dưới thư mục medications | 5 |
| `src/app/(app)/elder/[id]/medications/index.tsx` | Đọc; smoke route chưa có artboard | 5 |
| `src/components/appointment-pane.tsx`, `appointment-form.tsx`, `date-block.tsx`, `src/app/(app)/elder/[id]/appointments/new.tsx`, `appointments/[appointmentId]/edit.tsx`, `appointments/[appointmentId]/index.tsx` | UI lịch khám; không đổi request rules | 6 |
| `src/app/(app)/notifications.tsx`, `src/components/notification-banner.tsx`, `push-prompt.tsx`, `src/services/unread.ts`, `src/hooks/use-unread-count.ts` | Inbox và badge; đọc store chung | 7, 9, 10 |
| `src/app/(app)/notification-devices.tsx`, `src/services/push.ts`, `src/app/(app)/_layout.tsx`, `src/app/(app)/(tabs)/profile.tsx` | Route mới, export deviceId hiện có, gắn row/count sau route | 8 |
| `src/services/api.ts`, `src/services/elders.ts`, `src/hooks/use-elders.ts`, `src/hooks/use-paged-list.ts`, `src/utils/pager.ts` | Đọc contract/store/pager; API chỉ bổ sung ở các task có endpoint mới | 8–15 |
| `src/utils/home.ts`, `scripts/check-home.mjs`, `src/app/(app)/(tabs)/index.tsx` | Mới helper thuần/check và UI Home | 9 |
| `src/app/(app)/notifications/[id].tsx`, `src/utils/notifications.ts`, `src/services/notification-links.ts`, `scripts/check-notifications.mjs` | Route cảnh báo mới và điều hướng sau gate | 10 |
| `src/utils/reports.ts`, `scripts/check-reports.mjs`, `src/app/(app)/(tabs)/reports.tsx` | Mới rule/check Reports sau gate dữ liệu | 11 |
| `src/utils/ai-chat.ts`, `scripts/check-ai-chat.mjs`, `src/services/api.ts` | Mới rule/check AI và typed wrapper sau khi chốt contract | 13 |
| `src/app/(app)/ai/index.tsx`, `ai/new.tsx`, `ai/[conversationId].tsx`, `src/components/ai-chat.tsx`, `ai-composer.tsx`, `ai-message.tsx`, `ai-conversation-actions.tsx` | Route và component AI mới, giới hạn trong epic AI | 14 |
| `assets/images/mascot/mascot-avatar.png`, `mascot-wave.png`, `mascot-heart.png`, `mascot-care.png`, `src/app/(app)/(tabs)/care.tsx` | Chép nguyên file từ `docs/design/assets/mascot/`, UI Care hoàn chỉnh | 14–15 |
| `src/components/icon.tsx`, `button.tsx`, `text-field.tsx`, `choice-chips.tsx`, `confirm-dialog.tsx`, `skeleton.tsx`, `error-notice.tsx`, `enter.tsx` | Đọc/reuse; chỉ bổ sung prop/icon khi task có nhu cầu cụ thể | 1–15 |
| `src/utils/api-request.ts`, `format.ts`, `profile-form.ts`, `elder-form.ts`, `medication-form.ts`, `intakes.ts`, `appointments.ts`, `avatar.ts` | Đọc, giữ rule đã kiểm; nếu đổi logic phải mở rộng check tương ứng | 4–14 |
| `docs/design/api/openapi-2026-10-30.json`, ba handoff `.docx`, các plan epic cũ trong `docs/superpowers/plans/` | Đọc contract, quyết định đã chốt và blocker lịch sử | 8–14 |

## Kiểm tra bắt buộc K — áp dụng cuối mỗi task có code

Chạy `npx expo lint`, `npx tsc --noEmit` và toàn bộ check hiện có:

```powershell
npm run check:api
npm run check:format
npm run check:profile-form
npm run check:elder-form
npm run check:medication-form
npm run check:intakes
npm run check:pager
npm run check:avatar
npm run check:appointments
npm run check:notifications
```

Kỳ vọng mọi lệnh exit 0; chạy thêm `check:home`, `check:reports`, `check:ai-chat` khi đã được tạo. Các task chỉ audit/docs không cần chạy lại K nếu không đổi code kể từ lần K đã ghi nhận.

Mỗi màn thay đổi: development build Android, light/dark gần 390 px; loading, empty, lỗi và retry, tên dài, quyền OWNER/EDITOR/VIEWER phù hợp. Dùng UI dump đọc nhãn/bounds, screenshot so artboard; ảnh bằng chứng lưu ngoài asset runtime, báo đường dẫn và độ rộng thực tế. Không có phiên đăng nhập thì nhờ người dùng tự đăng nhập, không điền mật khẩu. Fixture chỉ dùng khi backend không tạo được trạng thái, tách khỏi dữ liệu production và nói rõ chưa E2E. Không coi lint/typecheck là visual pass.

## Giai đoạn A — Nền và các màn đã có

### Task 1: Khóa nguồn, baseline và token còn thiếu

**Files:** README design, plan này, `theme.ts`; đọc các primitive UI và `package.json`.

- [x] Đếm đủ 26 artboard, lập bảng sai khác theo màn: đã khớp / cần chỉnh / mới / chờ điều kiện. Sửa trạng thái README của các route đã có; ghi rõ mốc 02/11 và ba sai khác nguồn tại mục trên, không sửa artboard để che sai khác.
- [x] Chạy K làm baseline; ghi lỗi sẵn có riêng. Kiểm tra `adb devices`, development build và khả năng đăng nhập phục vụ QA; không chạy prebuild clean khi không có native change.
- [x] Thêm token còn thiếu cho tab/mascot: primitive màu tab light `#F1F3F4`, active `#00897A`, inactive `#6B7378`, dot `#14B8A0`, spark `#F2DC5D`; semantic `tabSurface`, `tabActive`, `tabInactive`, `tabIndicator`, `mascotSpark` cho cả light/dark. Đề xuất dark lần lượt tái dùng `backgroundElement`, `primary`, `textSecondary`, `primary`, màu spark; kiểm tương phản icon ≥3:1 trên tabSurface.
- [x] Khai báo component tokens `TabBar` (height 64, marginX 16, marginBottom 10, radius 24, notchWidth 68/depth 11, dotRadius 6/dotOffsetY -4, iconSize 26/strokeWidth 1.8, arcHeight 16, duration 500, iconDuration 400/iconDelay 150) và `WelcomeArt` (minHeight 230, waveHeight 218, mascot 180×124/left12/bottom86, delay300/duration1200/sparkDelay1400/twinkleDelay2400/twinkleDuration3000). Thêm bóng tab hai lớp và màu quầng vào theme, không copy hex sang component.
- [x] Audit token/typography có sẵn; không đổi hàng loạt Button/TextField nếu đã khớp. Chỉ mở rộng Radius/typography khi artboard đang triển khai cần giá trị chưa có.

**Interfaces:** `Colors` hai scheme có cùng key mới; `TabBar` và `WelcomeArt` là nguồn kích thước/timing cho Task 2–3. Không đổi public props component ở task này.

**Kiểm tra:** K, so dark token và màu tab. **Commit đề xuất:** `style(theme): add tokens for the updated mobile design`

### Task 2: Welcome — sóng và mascot

**Files:** `auth-header.tsx`, `welcome.tsx`, asset peek; root layout chỉ đọc trừ khi cần tín hiệu splash.

- [x] Đối chiếu `Main.dc.html`, ảnh `welcome-reference.webp` và mục timeline README. Chép peek sang asset runtime, không tạo ảnh mới hay dùng URL `/_blob/`.
- [x] Giữ auth actions và error handling. Vùng teal co giãn min230; sóng đúng path/viewBox README, mascot vẽ sau sóng, spark ba nét; màn thấp cuộn để luôn tới Google và dòng bảo mật.
- [x] Chạy timeline sau khi Welcome xuất hiện sau splash: mascot delay300/nảy1200, spark bật1400 rồi loop từ2400. Không sửa session restore để chạy animation. Reduce motion: hiện đầy đủ ngay, không twinkle; ảnh trang trí ẩn khỏi accessibility.
- [x] So Welcome light/dark ở chiều cao 844 và dưới770; kiểm bấm auth mở browser và cancel quay lại. Đã sửa Enter khi reduce motion; lỗi auth hiển thị có kiểm tra source nhưng chưa tạo được lỗi backend thật (xem kết quả 03/11).

**Interfaces:** giữ `AuthHeader()` và các prop Button/GoogleButton, `signIn(mode)` hiện có.

**Kiểm tra:** K + visual Welcome + reduce motion. **Commit:** `style(auth): match the welcome mascot and wave design`

### Task 3: Thanh tab nổi có khấc thật và khoảng cuộn an toàn

**Files:** AppTabs, FloatingTabBar mới, hook inset mới, theme, EmptyState/ElderTab và năm tab.

- [x] Chuyển AppTabs sang `Tabs` từ `expo-router/js-tabs`; header tab ẩn như hiện tại. `FloatingTabBar(props: BottomTabBarProps)` đọc index từ state; phát `tabPress`/`tabLongPress` bằng emitter và gọi `navigateToTab(route.key)` nếu event không bị chặn. Giữ route URL, protected stack, back và segment `schedule?view=appointments`.
- [x] Vẽ thanh SVG bằng Mask, khoét nhìn xuyên nội dung; không lấy miếng màu nền phủ lên. Ở width390: bar358, tâm `35.8 + 71.6*i`; ở màn khác tâm `(i+.5)*barWidth/5`. Icon SVG nét theo path của artboard, không thay bằng icon filled; đủ 5 nhãn accessibility và selected, hit area chia đều theo chiều ngang; vùng chạm cao53px nằm dưới dải khấc11px (điều chỉnh sau review để phần trong suốt xuyên chạm, vẫn ≥44px).
- [x] Khấc trượt500, chấm arc16, icon scale `.8→1.12→1` trong400 trễ150; lần đầu chỉ chấm rơi vào vị trí. Đổi tab nhanh lấy vị trí animation hiện tại, không queue nhiều lượt. Reduce motion đồng bộ ngay. Không setState từng frame.
- [x] Tạo `useTabContentInset(): number` = safe-area-bottom + bar64 + bottomGap10 + phần clearance phía trên26 + khoảng nội dung16. Chỉ tab tự áp dụng vào content cuối; stack screen dùng safe-area hiện tại. Bỏ `BottomTabInset` cố định khỏi EmptyState (parent tab chịu inset), cập nhật mọi tab consumer và nhánh ElderTab no-profile/loading/error; tránh đệm hai lần.
- [ ] Đặt thanh absolute với wrapper `pointerEvents` phù hợp: chỉ thanh/nút nhận chạm, vùng ngoài không chặn nội dung. Bàn phím mở thì ẩn thanh; stack screen phủ lên không có thanh. Cuộn dòng cuối vượt khỏi thanh; test bấm qua phần khấc và đổi theme/chiều ngang mà mask vẫn đúng.

**Interfaces:** `FloatingTabBar(BottomTabBarProps)`, `useTabContentInset(): number`; route names không đổi. Toàn bộ screen về sau dùng hook này nếu nằm trong tab.

**Kiểm tra:** K + năm tab light/dark, back/deep link/segment, nhấn liên tiếp, reduce motion, bàn phím và bottom safe area. **Commit:** `style(nav): add the floating notched tab bar`

### Task 4: Hồ sơ, biểu mẫu người thân và chuông dùng chung

**Artboards:** Profile, EditProfile, ElderNew, ElderEdit, ElderDetail, Invite, MemberEdit.

- [ ] Chụp từng màn hiện tại để ghi đúng phần lệch. Giữ phần đã có: progress 21/20 field, icon/badge section, BMI/tuổi, avatar88 và chọn ảnh, Họ/Tên cùng hàng, detail/role editing. Không viết lại các helper form.
- [x] Chỉnh spacing, card/typography, nội dung/bố cục theo 7 artboard trên. Tên dài xuống dòng, field trống ẩn đúng khối; lời mời có identity người thân, role cards có mô tả/icon. Giữ row Đổi mật khẩu đang hoạt động; artboard bỏ row này không tự coi là yêu cầu xóa tính năng.
- [x] Tách chuông từ ElderSwitcherHeader thành `NotificationBell()` dùng `useUnreadCount()` và `badgeText()`. Dùng thêm trong header Hồ sơ như artboard, badge0 ẩn/10 thành9+, label đọc số thật, vùng chạm48. Giữ elder switcher/store hiện tại.
- [x] Giữ detail/member đã có: OWNER quản lý thành viên/lưu trữ; EDITOR sửa hồ sơ; VIEWER ẩn thao tác. Không gắn row thiết bị trước Task8.

**Interfaces:** NotificationBell không tạo store hoặc polling mới; form/service APIs không đổi.

**Kiểm tra:** K + 7 màn/3 role, field400/409, tên dài và avatar lỗi; kiểm 0/1/10 notification. **Commit:** `style(profile): align profile screens with the revised design`

### Task 5: Lịch trình Thuốc, Chi tiết thuốc và hai form

**Artboards:** Schedule, MedicationDetail, MedicationForm, ScheduleForm.

- [x] Audit và sửa khác biệt card/timeline/segment/pill, header identity trên form, lịch sử uống, lịch uống và tóm tắt cuối form. Reuse DoseRow/ListCard/StatusPill/ChoiceChips, không đổi schema/request.
- [x] Giữ ghi nhận PENDING, ConfirmDialog ghi chú Bỏ qua, trạng thái đang gửi theo intake và xử lý code `MEDICATION_INTAKE_NOT_PENDING`. MISSED không giả thành TAKEN hoặc khẳng định người khác đã ghi.
- [x] Giữ create→schedule, restore/inactive/archive hiện có, các route sửa và quyền redirect. Chỉ bổ sung count “Lịch khám (n)” nếu đã đo được ý nghĩa số đếm; chưa chốt thì giữ nhãn không số theo plan lịch khám cũ và ghi sai khác.
- [x] Smoke route “Thuốc tạm ngừng và đã lưu trữ” với token mới; không tự tạo layout riêng vì không có artboard.

**Interfaces:** API và pure helper hiện tại không đổi; nếu thấy cần đổi quy tắc nghiệp vụ thì dừng, mô tả và thêm check trước.

**Kiểm tra:** K + bốn artboard/VIEWER, loading/error/history pagination, số liều dài, form focus/keyboard; BE-10 ghi chưa E2E. **Commit:** `style(medications): align dose and medication screens`

### Task 6: Lịch khám — list, detail và form

**Artboards:** Appointments, AppointmentDetail, AppointmentForm.

- [x] Đối chiếu DateBlock56, full card của lịch đầu chưa tới giờ, chip trạng thái, khối nơi khám/ghi chú/nhắc lịch, section form. Chỉ sửa phần lệch hình ảnh.
- [x] Giữ SCHEDULED đã qua giờ và pill warning; giữ mã loại khám, reminder past-offset, DELETE khi rỗng, timezone/giờ đã chốt trong plan E6. Nếu README và plan E6 còn khác cách hiển thị timezone thì ghi nhận để chốt riêng, không âm thầm thay trong redesign.
- [ ] Kiểm OWNER/EDITOR/VIEWER, SCHEDULED/COMPLETED/CANCELLED; complete/cancel hỏi ConfirmDialog, form busy/error không mất dữ liệu.

**Interfaces:** AppointmentPane/AppointmentForm và `utils/appointments.ts` giữ contract. **Kiểm tra:** K + visual ba artboard, fixtures trạng thái không tạo được; PATCH500 vẫn ghi blocker. **Commit:** `style(appointments): align appointment cards and forms`

### Task 7: Inbox và trạng thái thông báo đang có

**Artboard:** Notifications; đọc thêm Profile/Home để thống nhất row/badge.

- [x] So card, icon tile theo severity, nhóm ngày, dot chưa đọc, filter4 mục và header Đọc tất cả. Không thêm chip Khẩn cấp theo artboard cũ.
- [x] Giữ unread store, push prompt, banner, phân trang và mở appointment/intake hiện có. Tên/body dài không cắt; lỗi tải thêm không xóa trang cũ, retry tải đúng trang.
- [ ] Kiểm quyền đọc403, lỗi API và badge cập nhật từ inbox/header. Chưa thêm route FallAlert ở task này.

**Interfaces:** giữ notificationTarget/inboxSource/openNotification; Task10 mở rộng sau gate. **Kiểm tra:** K + visual inbox các filter và badge. **Commit:** `style(notifications): align the inbox with shared design tokens`

## Giai đoạn B — Màn mới dùng API hiện có

### Task 8: Thông báo & thiết bị, rồi gắn link ở Hồ sơ

**Artboard:** NotificationDevices; API `getPushSubscriptions`, `removePushSubscription` đã có.

- [x] Export `getOrCreateDeviceId(): Promise<string>` đang có trong `services/push.ts`, dùng cùng UUID SecureStore của đăng ký push; không tạo ID thứ hai và không đổi đăng ký/sign-out.
- [x] Tạo `notification-devices.tsx`, khai báo Stack title “Thông báo & thiết bị”. Đọc danh sách và deviceId đồng thời; nhóm thiết bị hiện tại trước, thiết bị khác sau; dùng thông tin server, không copy iPhone/tên/version mẫu. Không có subscription của máy này thì không dựng hàng ACTIVE giả.
- [x] Skeleton, EmptyState, ErrorNotice+retry và dữ liệu cũ khi refresh lỗi. ACTIVE thiết bị khác có “Ngừng nhận”, hỏi ConfirmDialog rồi DELETE/reload; INACTIVE mờ và không có nút. Không xóa máy thật khác chỉ để thử.
- [x] Sau khi route tồn tại, thêm row trong Profile với count ACTIVE. Count lỗi thì giữ link nhưng không hiện số0; lấy lại khi trở về từ màn thiết bị.

**Interfaces:** `getOrCreateDeviceId()` được tái sử dụng; API wrapper đã có, không thêm endpoint. **Kiểm tra:** Metro nếu cần sinh route, K + light/dark danh sách, active/inactive/null name, fixture revoke; E2E DELETE chỉ trên subscription kiểm thử. **Commit:** `feat(profile): add notification device management`

### Task 9: Home — dữ liệu hôm nay và các liên kết thật

**Artboard:** Home. Có thể làm bằng API hiện có; BE-01 vẫn là giới hạn hiệu năng cần ghi nhận.

- [x] Viết `scripts/check-home.mjs` trước, import helper mới từ `src/utils/home.ts`, thêm `check:home`. Kiểm `summarizeToday(intakes)` trả counts4 trạng thái (loại CANCELLED), next là PENDING sớm nhất, tất cả xong khi không còn PENDING, tổng0 không chia0; MISSED chỉ theo status, không suy từ giờ. Chạy thấy fail trước khi viết helper.
- [x] Implement helper thuần `summarizeToday(intakes: MedicationIntake[]): { total: number; taken: number; missed: number; skipped: number; pending: number; next?: MedicationIntake }`. Kiểm PENDING quá giờ vẫn PENDING, TAKEN thiếu takenAt vẫn đếm theo status, cùng giờ sắp ổn định theo intakeId.
- [x] Home giữ ElderTab. Đọc hết các trang thuốc ACTIVE; gọi `dosesBetween`/getIntakes cho từng thuốc với tối đa4 thuốc đồng thời, giữ giới hạn MAX_PAGES có báo lỗi. Không dùng trang100 đầu rồi coi là toàn bộ. Dữ liệu liều thiếu thì cả summary/next-dose báo lỗi và retry; nhánh appointment/notifications vẫn hoạt động.
- [x] Lịch khám gần nhất: GET SCHEDULED asc với cặp from/to hợp lệ cho tương lai; tái dùng cùng khoảng đã được xác nhận ở chi tiết hồ sơ, ghi rõ giới hạn10 năm hiện có. Notifications là 3 mới nhất của tài khoản (endpoint không có elder filter), không tự ghi là “của người thân” hoặc lọc3 phần tử rồi coi đầy đủ. Nếu muốn lọc riêng phải chốt backend trước.
- [x] Dựng đủ khối: segmented progress, next DoseRow, upcoming appointment (không có thì ẩn), recent notifications và Xem tất cả. Ghi PENDING qua wrapper có sẵn, skip ConfirmDialog, VIEWER không nút, chống double tap, refresh summary sau ghi. Dùng canEdit và unread store hiện tại.
- [x] Bỏ response cũ khi đổi elder/unmount; refresh khi focus, app foreground và qua ngày như Schedule. Empty hôm nay khác lỗi tải; chưa có thuốc khác đã hoàn tất liều. Không hard-code các số/tên/thời gian mẫu trong artboard.

**Interfaces:** helper summary trên chỉ phục vụ Home; reuse `dosesBetween`, không tạo global cache mới. **Kiểm tra:** `check:home` đỏ→xanh, K + toàn bộ Review Focus2/3, lỗi từng nhánh, OWNER/VIEWER và detail links. **Commit:** `feat: build the home overview from current care data`

## Giai đoạn C — Mở theo điều kiện, không gộp vào sửa style

### Task 10: Cảnh báo té ngã — gate trước route

**Artboard:** FallAlert. **Điều kiện mở:** trả lời D1–D2 bên dưới và có NotificationResponse mẫu; không cần API vitals/location để dùng các field sẵn có.

- [ ] Chốt trigger có phải chỉ FALL_ALERT/CRITICAL không, CRITICAL khác đi đâu, và chính sách đánh dấu đọc. Ghi câu trả lời vào plan; nếu chưa có thì task dừng trước code, inbox/banner vẫn theo Task7.
- [ ] Viết check trước trong `check-notifications`: payload thiếu/sai type giữ inbox, notificationId hợp lệ của loại đã chốt mở alert, APPOINTMENT/INTAKE giữ target cũ. Thêm id vào inboxSource khi cần. Chạy fail rồi mới sửa union `NotificationTarget`/resolver.
- [ ] Tạo route `notifications/[id].tsx` trong protected stack **trước** nối target. Đọc notification mới từ GET; đọc elder emergency contact khi có id/quyền. Hiện title/body/time/name từ server, không mặc định “té ngã” cho nội dung khác; thiếu contact ẩn nút gọi, không đưa số/tên mẫu vào.
- [ ] Nút gọi tel115 và contact theo artboard; “Đã xem, đóng cảnh báo” gọi markRead rồi refresh unread/đóng theo chính sách đã chốt. Không tự gọi điện để QA. Pulse1.6s chỉ khi chưa đọc, giảm motion tắt; lỗi GET403/404 có đường về, đánh dấu lỗi không đóng như thành công.
- [ ] Nối inbox/push/banner qua chung resolver; tránh mark read sớm tại openFromPush/inbox nếu gate chốt đọc khi đóng. Test đọc từ thiết bị khác và không stack hai alert khi double tap.

**Kiểm tra:** K + check-notifications đỏ→xanh + visual/reduce motion; payload/FCM chưa có thì ghi fixture-only. **Commit:** `feat(notifications): add the fall alert detail flow`

### Task 11: Reports — dữ liệu đủ trước thống kê

**Artboard:** Reports. **Điều kiện mở:** D3–D6 được chốt; BE-01 có endpoint đầy đủ hoặc backend xác nhận phương án đọc đủ lịch sử/thuốc với giới hạn chấp nhận được. Không dùng `dosesBetween` tối đa5 trang để công bố báo cáo30 ngày.

- [x] Ghi contract được chấp nhận: danh sách thuốc gồm ACTIVE/INACTIVE/ARCHIVED có lịch sử trong kỳ, khoảng ngày, paging/completeness, zone và ý nghĩa count lịch khám. Chưa có thì dừng, giữ EmptyState; không thêm endpoint suy đoán vào api.ts.
- [x] Viết `check-reports` trước cho `buildMedicationReport(intakes: MedicationIntake[], start: number, end: number)` trong `utils/reports.ts`: mẫu17TAKEN/2MISSED/1SKIPPED + PENDING + CANCELLED cho85%, denominator0 trả percentage undefined; khoảng `[start,end)`, không trùng intakeId, thuốc lưu trữ vẫn nằm trong lịch sử. Chạy đỏ→xanh. Màu/ngưỡng theo D3, không tự chốt80.
- [x] Đọc dữ liệu theo contract đã đo, quản lý response cũ khi đổi elder/kỳ; thiếu trang/nhánh báo lỗi, không vẽ tỷ lệ từ phần tải được. Chốt output chi tiết của helper (day cells, từng thuốc, liều lỡ/bỏ qua) ngay sau gate bằng schema thật trước khi code UI.
- [x] Dựng segment7/30, metric, counts, lưới liều, theo từng thuốc, liều lỡ/bỏ qua và appointment counts theo artboard. Lưới30 ngày chia nhóm tối đa7 ngày xếp dọc theo D6 đã chốt; dùng cùng ScrollView dọc của màn, không cuộn ngang hoặc nén30 cột vào358. Dùng View/SVG đã cài, có accessibilityLabel đọc số; không thêm chart library.
- [x] Count lịch khám bấm sang Schedule đúng filter đã chốt; mở detail từ item, giữ row không có permission action. Đổi filter qua URL chỉ khi cần và có check cho trạng thái hiện tại; không tự làm route mới cho Reports detail.

**Kiểm tra:** check-reports đỏ→xanh, K + hai kỳ/full-data-error/0denominator/archived medication; so light/dark và chữ lớn. **Commit:** `feat: add medication adherence and appointment reports`

### Task 12: Chốt hợp đồng Elly bằng backend, chưa dựng UI

**Nguồn:** 5 artboard AI, README AI, Media/AI handoff và Swagger. **Kết quả:** ghi bằng chứng vào “Việc cần hỏi backend”; không cần commit nếu chỉ trao đổi.

- [x] Người dùng tự đăng nhập trên emulator; thử bằng session của app, không in token. Dùng cuộc trò chuyện/nội dung “Kiểm thử …”; không đọc/sửa cuộc trò chuyện thật của người dùng để thử.
- [ ] Xác nhận query hay form cho3 scalar chat; đo text-only, ảnh-only, first prompt/next prompt và lỗi field. Ghi HTTP/code/schema, không đoán từ tên lỗi. Không tự thử gửi cả hai nơi để che hợp đồng chưa rõ.
- [ ] Xác nhận model đã hoạt động; answer plain text hay Markdown; giới hạn20MB là byte nào; retry first prompt khi mất response có được chống trùng conversation không; PROCESSING/conflict trả shape gì và khoảng retry phù hợp.
- [ ] Đo GET list/detail, PATCH title/version, DELETE/version, duplicate, expired attachment readUrl; ghi fallback lỗi/403/404. Lưu trữ các cuộc “Kiểm thử …” khi xong nếu endpoint hoạt động; ghi chưa dọn được nếu lỗi.
- [x] Ghi quyết định đủ rõ để Task13 có một contract; nếu backend chưa bật model hoặc scalar contract chưa chốt, giữ Task13–15 chờ và không gắn CTA giả ở Care.

**Kiểm tra:** bảng bằng chứng status/code/response cho từng bước; không tuyên bố E2E nếu chỉ đọc Swagger. **Commit nếu cập nhật tài liệu:** `docs: record the verified Elly API contract`

### Task 13: Logic thuần và typed API cho Elly

**Files:** `utils/ai-chat.ts`, `scripts/check-ai-chat.mjs`, package scripts, `services/api.ts`. **Phụ thuộc:** Task12 xong.

- [x] Viết check: trim/empty; message4000 hợp lệ/4001 lỗi; ảnh0–3/4 lỗi, JPG/PNG/WebP và tổng bytes theo contract; text rỗng+ảnh hợp lệ được gửi; title trim required/max200; retry giữ ID+nội dung+ảnh, prompt mới có ID mới; duplicate không append; errorCode→copy đúng bảng README. Chạy fail trước implementation.
- [x] Định nghĩa type theo schema `AiConversationResponse`, `AiConversationDetailResponse` (`conversation`+`messages`), `AiMessageResponse`, `AiMessageAttachmentResponse`, `AiChatResponse`. Reuse Page, api/json/multipart hiện có; không giữ token trong store AI, không đặt Content-Type FormData, không gửi ảnh base64.
- [x] Thêm wrapper `getAiConversations({page?,size?})`, `getAiConversation(id)`, `renameAiConversation(id,{title,version})`, `archiveAiConversation(id,version)`, `sendAiChat({conversationId?,clientMessageId,message,images})`, kiểu request/response theo Task12. List size20, tối đa50 theo Swagger; không thêm elderProfileId/guest flow.
- [x] Implement helper validate/build/retry theo check, chốt chữ theo README. ID_CONFLICT tạo ID mới/gửi lại tối đa1 lần chỉ theo contract đã xác minh; timeout/rate limit retry cùng ID, không tự loop gửi. PROCESSING chỉ GET reload có hủy khi blur/unmount.

**Interfaces:** xuất types/wrappers trên từ api.ts; pure helper không runtime import file khác. **Kiểm tra:** check-ai-chat đỏ→xanh + K + một request thật theo hợp đồng nếu backend sẵn sàng. **Commit:** `feat: add Elly chat rules and typed API requests`

### Task 14: Danh sách, cuộc mới, chat và sheet Elly

**Artboards:** AiConversations, AiChatNew, AiChat, AiChatError, AiChatActions. **Phụ thuộc:** Task13.

- [x] Tạo cả3 route `ai/index`, `ai/new`, `ai/[conversationId]` và Stack titles trước link. Components nội bộ epic: AiChat dùng chung new/detail, AiComposer, AiMessage, AiConversationActions; không dựng design system chat tổng quát. Chép avatar36/wave132 từ asset docs.
- [x] List usePagedList size20, title xuống dòng, group/time theo README, EmptyState “Hỏi Elly”, privacy copy. New hiện3 gợi ý gửi đúng câu và khối lưu ý; gửi đầu không conversationId, thành công replace sang detail. Giữ draft/failed prompt qua replace mà không gửi lại khi mount.
- [x] Composer có keyboard/safe-area, chọn ảnh nhiều còn slot, preview64/remove44, count3, char counter từ3600; gửi chỉ khi chữ hoặc ảnh hợp lệ. Loading khóa input/image/send, bubble USER bên phải và skeleton ASSISTANT3 dòng bên trái, không spinner. Scroll list không kéo người đang đọc tin cũ về cuối khi refresh không cần thiết.
- [x] Detail lấy messages theo sequenceNumber; dùng response GET sau gửi để hòa giải messageId/clientMessageId/duplicate, không nối answer hai lần. Retry lỗi giữ payload gốc; state PROCESSING reload theo Task12 khi focused, hủy timer/request state khi rời màn, không tự POST lại.
- [x] Hiện text/Markdown tối thiểu theo Task12, không render WebView/HTML. Ảnh180×220 theo artboard, readUrl lỗi thì lấy lại detail một lần theo lượt lỗi; không loop refetch vô hạn hoặc persist signed URL lâu.
- [x] Sheet rename200/version và archive ConfirmDialog, 409 tải lại + thông báo, archived ẩn composer, not-found xóa id khỏi state/quay list. Mọi state AI chỉ trong protected subtree để logout unmount sạch; nếu thật sự cần store shared thì phải có reset tại logout/đổi tài khoản và check riêng, không tự thêm persist.
- [ ] Review5 artboard light/dark, keyboard, TalkBack, retry/idempotency, long text/name và attachment lỗi; không hard-code câu trả lời y tế mẫu vào runtime.

**Interfaces:** route AI sẵn sàng cho Care; dùng wrappers Task13 và components chung hiện có cho state/dialog. **Kiểm tra:** Metro sinh typed routes, K + check-ai-chat + visual5 artboard và E2E theo contract. **Commit:** `feat: add Elly conversations and chat screens`

### Task 15: Care hoàn chỉnh với entry Elly và dịch vụ sắp ra mắt

**Artboard:** Care. **Phụ thuộc:** cả3 route AI đã có từ Task14; không thêm ElderTab vì AI thuộc tài khoản.

- [x] Chép mascot-heart72 và mascot-care120 sang asset runtime. Dựng thẻ “Trợ lý AI (Elly)”, nút “Hỏi Elly”→ai/new, row “Cuộc trò chuyện đã lưu”→ai/index; đọc `totalElements` size1, ẩn count0, lỗi count không vô hiệu link hoặc giả0.
- [x] Dựng phần “Sắp ra mắt”, tiêu đề/mô tả và3 tiện ích đúng artboard, reuse ListCard/ListRow/themed primitives. Phần giới thiệu là nội dung tĩnh, không thêm nút đặt dịch vụ/email.
- [x] Áp dụng inset tab của Task3, mọi chữ xuống dòng và mascot ẩn khỏi accessibility. Refresh count khi focus và sau archive; backend AI lỗi vẫn xem được nội dung Care/link tới state lỗi của màn AI.

**Kiểm tra:** K + Care light/dark, count0/>0/lỗi, đủ3 link hoạt động và cuộn cuối. **Commit:** `feat: connect Care to Elly and the revised service preview`

## Giai đoạn D — Nghiệm thu và cập nhật handoff

### Task 16: Review đủ26 artboard, regression và bằng chứng

- [ ] Duyệt theo bảng coverage bên dưới, ghi mỗi màn: width/theme/role/state/screenshot-path hoặc lý do chưa kiểm. Không coi một ảnh light của happy path là review đủ màn.
- [ ] Smoke login/cancel/logout/session restore, chọn elder giữa tab, Profile→edit/member/invite, medication→schedule, Schedule segment/filter/back, reminder error, notification→detail, push foreground/background/cold-start nếu có payload và device. Không thay data thật; mọi dữ liệu thử “Kiểm thử …”, dọn bằng archive theo API hỗ trợ.
- [ ] Kiểm reduce motion bằng `adb shell settings put global transition_animation_scale 0`, restart và so final state; khôi phục1. Dark mode kiểm xong khôi phục theo thiết lập trước phiên. Không gọi115 trong kiểm thử.
- [ ] Chạy K và mọi check mới, ghi output/exit; chỉ chạy expo-doctor nếu đổi dependency/config hoặc có nghi vấn native tương thích. Backend500, BE-10, push iOS và các gate còn đóng được báo riêng, không đánh dấu pass.
- [ ] Cập nhật README trạng thái màn theo code cuối, giữ câu hỏi chưa có đáp án; không sửa prototype/generated router types tay. Tick plan theo bằng chứng, liệt kê từng nhóm path và commit message. Để toàn bộ thay đổi chưa commit.

**Commit tài liệu đề xuất:** `docs: record UI redesign coverage and verification`

## Coverage của26 artboard

| Artboard | Task nghiệm thu | Điều kiện |
|---|---|---|
| Main | 2 | Welcome + motion + scroll |
| Profile, EditProfile, ElderNew, ElderEdit, ElderDetail, Invite, MemberEdit | 4 | 7 màn đã có, audit trước sửa |
| Schedule, MedicationDetail, MedicationForm, ScheduleForm | 5 | 4 màn, BE-10 giữ blocker nghiệp vụ |
| Appointments, AppointmentDetail, AppointmentForm | 6 | 3 màn, PATCH500 giữ blocker E2E |
| Notifications | 7 | 4 filter theo README hiện hành |
| NotificationDevices | 8 | Route mới, API sẵn có |
| Home | 9 | Dữ liệu hôm nay đầy đủ |
| FallAlert | 10 | Gate trigger/read/payload |
| Reports | 11 | Gate data completeness và quy tắc thống kê |
| AiConversations, AiChatNew, AiChat, AiChatError, AiChatActions | 14 | 5 màn, contract/model và Task13 |
| Care | 15 | Routes AI sẵn sàng |

## Kết quả Task 1 — 02/11/2026

- Đã bổ sung Palette → Colors semantic → TabBar/WelcomeArt, bóng tab và quầng sáng trong theme. Giữ nguyên primitive UI và public props, không thêm dependency hay đổi API Expo/RN.
- Đã kiểm kê 26/26 artboard và cập nhật README: detail/member, progress/BMI/avatar và Họ/Tên đã có; Welcome cần mascot mới; chip Khẩn cấp giữ ngoại lệ theo spec. Coverage bên trên là phân loại source: nhóm Task 2/4/5/6/7 cần audit visual, Task 8/9 là mới, Task 10/11/14/15 mới và có điều kiện. Chưa có màn nào được đánh dấu khớp visual nếu chưa chụp trên emulator.
- Baseline và sau sửa: expo lint, tsc --noEmit, cả 10 check Node exit 0. Kiểm tra trực tiếp token: cùng key giữa hai scheme; tương phản icon active/inactive trên tab light = 3,88/4,34:1; dark = 7,69/7,68:1 (đều ≥3:1). git diff --check không có lỗi whitespace.
- ADB cần chạy ngoài sandbox để khởi động daemon; chạy lại thành công nhưng danh sách thiết bị rỗng. Chưa kiểm development build, đăng nhập hay visual trên thiết bị. Task 1 mới chuẩn bị token, chưa gắn vào màn.
- Quyết định thực thi: giữ checkout nhánh feature/redesign-UI-UX hiện tại cùng file plan chưa commit, không tạo worktree khác. Task 1 chỉ đổi token/docs, không thêm test mô phỏng từng hằng số; kiểm tương phản trực tiếp và suite hiện có. Ledger theo dõi ngay trong plan, không tạo commit hay dùng script skill yêu cầu commit.
- Interface kế tiếp: Task 2 dùng Colors.mascotSpark và WelcomeArt; Task 3 dùng Colors.tab*, TabBar và ba helper bóng; các interface cũ giữ nguyên.
- Dừng tại Task 1 theo AGENTS.md; chưa bắt đầu Task 2.

## Việc cần hỏi backend

Chưa đo backend trong lượt lập plan. Các mục sau kế thừa README/handoff/AGENTS, không phải kết quả mới.

| ID | Quan sát / câu hỏi | Chặn |
|---|---|---|
| BE-01 | Intake list bắt buộc medicationId, không date filter; cần endpoint theo elder/from/to hoặc cam kết đọc đủ có paging để tổng hợp7/30 ngày, kể cả thuốc INACTIVE/ARCHIVED | Task11; Task9 giữ fan-out có giới hạn và lỗi rõ |
| BE-10 | MISSED taken/skip trả409 NOT_PENDING như intake đã ghi; cần contract riêng và hỗ trợ thao tác | Nghiệm thu hành vi MISSED, không chặn chỉnh UI Task5 |
| BE-APPT | PATCH/update/complete/cancel luôn500 tại31/10; đo lại, không coi redesign là đã sửa backend | E2E ghi lịch khám |
| BE-PUSH | Schema payload chính thức và dữ liệu mẫu FALL/SOS/CRITICAL, notification hay data-only; FID/token vẫn cần xác nhận theo E8 | Task10 E2E/cold-start |
| BE-AI-1 | Query scalar hay form scalar POST/chat? Giới hạn ảnh20MB tính chính xác theo bytes? | Task12–15 |
| BE-AI-2 | Model đã bật chưa, answer plain/Markdown, PROCESSING polling và retry prompt đầu chưa biết conversationId được dedup thế nào? | Task12–15 |
| BE-AI-3 | Attachment signedURL hết hạn, duplicate và version conflict có schema đúng Swagger không? | Task13–14 |

## Quyết định sản phẩm/design còn mở

Các mục này cần câu trả lời trước task tương ứng; chấp thuận “toàn bộ design” chưa phải chốt những chỗ tài liệu tự ghi là chưa chốt.

- **D1 (Task10):** chỉ FALL_ALERT/CRITICAL dùng FallAlert hay mọi CRITICAL? Nếu SOS/SYSTEM cũng dùng, cần copy/artboard phù hợp trước code.
- **D2 (Task10):** đánh dấu đọc lúc mở như inbox hiện tại, hay chỉ khi bấm “Đã xem, đóng cảnh báo” để pulse tồn tại khi đang xem? Một chính sách chung cho inbox/push/banner.
- **D3 (Task11, đã chốt 03/11/2026):** tỷ lệ TAKEN/(TAKEN+MISSED+SKIPPED), loại PENDING/CANCELLED; mẫu số0 hiện “Chưa có dữ liệu”. Warning khi dưới80%.
- **D4 (Task11, đã chốt 03/11/2026):** kỳ7/30 ngày gồm hôm nay, dùng giờ thiết bị; khoảng từ đầu ngày đầu kỳ tới đầu ngày sau hôm nay.
- **D5 (Task11, đã chốt 03/11/2026):** count lịch khám trong kỳ theo ngày hẹn; “Sắp tới” chỉ SCHEDULED trong tương lai và trong kỳ. Quyết định này không tự thay quy tắc segment Lịch trình ngoài Reports.
- **D6 (Task11, đã chốt 03/11/2026):** người dùng chọn cuộn dọc vì trải nghiệm trên điện thoại. Giữ lưới7 cột, chia30 ngày thành các nhóm tối đa7 ngày xếp dọc; nhóm cuối chỉ có các ngày còn lại. Các quy tắc D3–D5 giữ đề xuất theo câu trả lời chỉ điều chỉnh mục4.

## Kết quả lượt lập plan — 02/11/2026

- Đã đọc hướng dẫn repo, README/design artboard, API snapshot, cấu trúc route/component, các đoạn liên quan của ba handoff; đã kiểm version package và type tab đang cài.
- Đã xác minh `npx expo lint` exit0, `npx tsc --noEmit` exit0 và cả10 check hiện có PASS trên Node `v24.18.1` trong phiên này. Các check chạy bằng đúng Node arguments mà npm scripts khai báo.
- Đã tự rà plan: đủ26/26 artboard trong coverage,16 task liên tục,72 bước chưa tick; kiểm whitespace không có lỗi. Working tree chỉ thêm file plan này.
- Chưa sửa code UI, chưa cài package, chưa gọi backend, chưa chạy emulator/visual QA. Không có kết quả E2E hay screenshot để tuyên bố UI khớp design.
- Tài liệu kỹ thuật đã tra: [SDK58](https://docs.expo.dev/versions/v58.0.0/), [index corrections](https://docs.expo.dev/llms.txt), [Router UI SDK58](https://docs.expo.dev/versions/v58.0.0/sdk/router/ui/), [JavaScript tabs](https://docs.expo.dev/router/advanced/tabs/), [custom tabs](https://docs.expo.dev/router/advanced/custom-tabs/), [migration57→58](https://docs.expo.dev/router/migrate/sdk-57-to-58/). Guide tabs còn có ví dụ import cũ; entrypoint và props trong plan đã đối chiếu `expo-router58.0.29` cài tại repo.

**Commit chỉ cho tài liệu plan này:**

```text
docs: plan the UI redesign against the revised design handoff
```

## Kết quả Task 2 — 02/11/2026

- Đã thay sóng bằng path/viewBox của Main; header min230, mascot180×124 ở left12/bottom86, vẽ sau sóng. Asset runtime là bản sao nguyên vẹn (SHA-256 trùng docs). Welcome giữ ScrollView, auth actions và error handling; không đổi root/session.
- Timeline dùng withDelay/withSequence/withTiming để giữ chính xác các mốc 28→-6→2→0 trong1200ms; spark bật1400ms, twinkle từ2400ms chu kỳ3000ms. Đây là lựa chọn dùng sequence thay spring để kiểm soát các mốc của artboard. Kích thước/timing mới nằm trong WelcomeArt. Reduce motion hiển thị ngay final state, không tạo loop; cleanup hủy shared-value animation.
- Lượt kiểm cuối: npx expo lint và npx tsc --noEmit exit0; cả10 script logic PASS; git diff --check không có lỗi. Visual light/dark ở844px và màn thấp, auth browser/cancel và motion trên thiết bị chưa xác minh; checkbox nghiệm thu visual giữ nguyên chưa tick.
- Đã thử khởi động AVD ELCA_Pixel_8_API_36. SDK mặc định thiếu system image; chạy lại với ANDROID_HOME/ANDROID_SDK_ROOT chỉ cho tiến trình trỏ D:/Android/Sdk, ADB thấy emulator nhưng boot chưa có dịch vụ package. Không thay cấu hình SDK/AVD và không xóa data.
- Không thêm test kiểm lại từng dòng style hay keyframe; dùng typecheck/lint/check hiện có và nghiệm thu thiết bị. Task 3 chưa bắt đầu.

- Metro đã khởi động nhưng request bundle localhost bị sandbox chặn; thử lại ngoài sandbox bị timeout, chưa xác minh bundle Android. Lượt kiểm cuối không còn tiến trình emulator, nên chưa có screenshot hay kết quả motion.

## Bổ sung nghiệm thu Task 2 — 03/11/2026

- Emulator-5554 đã boot, development build com.elca.connect có sẵn. Chạy Metro ngoài sandbox và adb reverse: Android bundle 2040 modules thành công trong8184ms, app mở Welcome. Không cần build lại native.
- Đã kiểm gần390×844dp (wm1080×2337/density443) light/dark; màn thấp gần390×701dp (1080×1940) cuộn tới Google và dòng bảo mật. Asset/sóng/mascot và nền dark hiện đúng; nút Tools nổi là overlay development build, không thuộc design app. Bằng chứng: .superpowers/welcome-qa/light-final.png, dark-reduced-final.png, low-light-final.png.
- Regression trước sửa: transition_animation_scale=0 rồi force-stop/mở lại khiến chữ/nút trong Enter biến mất, trong khi mascot hiện. Đặt lại1 rồi mở lại: nội dung trở lại. Sửa Enter dùng chung: useReducedMotion bỏ entering khi bật; tương tự khối FadeIn lỗi Welcome. Sau sửa cold-start ở0: UI dump có tiêu đề/3 nút, cuộn xem được dòng bảo mật; ảnh dark-reduced-final xác nhận final state đầy đủ. Không thêm test mirror style; tái hiện và kiểm lại bằng cùng thao tác trên thiết bị.
- Bấm Đăng nhập mở Chrome custom tab tới elca-keycloak-production.up.railway.app; Back quay Welcome và cả3 nút hiện lại. Không nhập mật khẩu hoặc tạo tài khoản. Chưa kiểm đăng nhập thành công/backend-error vì không có bước đăng nhập người dùng; khối lỗi được review source và bỏ entering dưới reduce motion để tránh cùng lỗi.
- Kiểm sau sửa: npx expo lint và npx tsc --noEmit exit0; 10 check Node PASS. Logcat ReactNativeJS/AndroidRuntime sau cold-start không ghi lỗi. Không đo timing animation theo từng frame; đã kiểm layout và trạng thái reduce motion trên máy.
- Đã khôi phục emulator: kích thước1080×2400, density420, night=no, transition_animation_scale=1. Không sửa dữ liệu người dùng. Task 3 chưa bắt đầu theo quy tắc dừng cuối task.

## Phase A tiếp tục — 03/11/2026

Người dùng yêu cầu triển khai Task 3–7 trong cùng lượt, không dừng xin xác nhận giữa task. Giữ checkout feature/redesign-UI-UX, không commit/push.

### Task 3 — tiến độ

- Đã dùng Tabs từ expo-router/js-tabs, emitter/navigateToTab, SVG Mask khoét khấc thật, đường icon từ artboard, animation500ms + icon400ms, giảm chuyển động, keyboard hide và inset động của từng tab. Bỏ BottomTabInset khỏi EmptyState/theme; stack không bị cộng khoảng tab.
- Đã kiểm trên emulator light Home/dark Profile gần390px: mask/chấm, năm nút và selected hiện; đăng nhập thật đã có. Đã sửa quầng icon vuông từ boxShadow thành lớp nét SVG mờ để không có nền vuông trên icon.
- Kiểm tra Task3: expo lint, tsc --noEmit và 10 check Node PASS. QA chi tiết keyboard/reduce motion/đổi tab nhanh được tiếp tục cùng các màn ở Task4–7; chưa tick nghiệm thu đầy đủ.

### Task 4 — tiến độ

- Đã tách NotificationBell, dùng lại cùng unread store ở ElderSwitcherHeader và header Profile dính trên cùng (64px + safe area). Thẻ Mời có avatar/tên/tuổi/số thành viên thật và role icon; form chờ quyền OWNER, có skeleton/error/retry trước khi hiện nội dung. Không thêm link thiết bị trước Task8.
- Giữ form Họ/Tên, progress/BMI/avatar, elder detail, member permissions đã có. Profile/elder detail/ElderCard giữ dữ liệu cũ và hiện ErrorNotice khi refresh lỗi. Kiểm tra tĩnh đã pass sau khi sửa type narrowing icon.
- Đã mở thật Profile, EditProfile, Invite, MemberEdit, ElderDetail, ElderEdit; không lưu hoặc thay đổi quyền/dữ liệu. Các quyền EDITOR/VIEWER và backend400/409 chưa được đo với tài khoản khác; pure check/route guard giữ hiện có.
- Kiểm Task4: expo lint, tsc --noEmit và cả10 script logic PASS. Bằng chứng trong .superpowers/phase-a/ (profile-before-dark, edit-profile-dark, invite-light/dark, member-light, elder-detail-light, elder-edit-light). Tiếp tục QA còn thiếu trong lượt phaseA.

### Task 5 — tiến độ

- Lịch trình có date pill, segment icon, heading overline và khoảng khối16px theo Schedule. DoseRow giữ trạng thái/action nhưng dùng font/nhãn liều theo artboard. Form thuốc dùng identity một dòng và avatar36; form lịch uống dùng title16bold/caption12 và padding đúng mẫu. Header Chi tiết thuốc chỉ hiện name, hàm lượng vẫn ở subtitle để tránh lặp.
- Không đổi API/schema/validation/intake recording. Segment Lịch khám giữ không số theo D5 đang mở. Đã kiểm MISSED/PENDING thật bằng xem, không ghi liều vào dữ liệu người dùng; BE-10 vẫn chưa được giải quyết.
- Kiểm Task5: expo lint, tsc --noEmit và cả10 check Node PASS. Skeleton/timeline/list và các nút hiện trên emulator. Bổ sung ảnh và QA form bên dưới khi hoàn tất.

### Task 6 — kết quả

- Đã đối chiếu list/detail/form: giữ DateBlock56, warning cho SCHEDULED quá giờ, loại khám, nhắc lịch và quyền hiện có. Chỉ đổi căn hàng card, màu icon nơi khám/ghi chú, cho ghi chú xuống dòng đầy đủ và lề trên form8.
- Kiểm Task6: expo lint, tsc --noEmit và 10 check Node PASS. Đã mở list SCHEDULED thật, detail light/dark và form sửa mà không lưu. Không tạo/sửa lịch hay xác minh PATCH500 lại trên dữ liệu người dùng; trạng thái COMPLETED/CANCELLED và role khác chưa E2E.
- Sai khác tài liệu: README muốn hiển thị theo zoneId, trong khi E6 giữ giờ thiết bị và zoneId Asia/Ho_Chi_Minh khi tạo. Theo Task6 giữ hành vi E6, cần chốt timezone riêng trước khi đổi logic.

### Task 7 — kết quả

- Inbox giữ 4 filter, unread store/badge, prompt/banner, paging và mapping mở màn hiện hữu. Body không còn cắt2 dòng; icon/dot căn đầu hàng, lề trên8 theo artboard. Không thêm chip Khẩn cấp hoặc FallAlert.
- Kiểm Task7: expo lint, tsc --noEmit exit0 và10 check Node PASS. Đã mở Tất cả/Chưa đọc/Thuốc/Lịch khám, xem nhóm ngày, read/unread và badge thật ở light/dark; không bấm thông báo hoặc Đọc tất cả. Chưa đo403/API failure/push bằng payload thật. Source/pure check xác nhận pager giữ trang cũ khi tải thêm lỗi.

### Nghiệm thu cuối lượt Task 3–7

- Review độc lập phát hiện Pressable64px phủ khấc trong suốt. Đã sửa wrapper box-none, chừa dải11px trên cùng và giữ tâm icon: target53px. UI dump đo [242,2096]–[440,2242] ở density443, tương đương53px. Kéo từ x341/y2075 trong khấc đã cuộn được Schedule bên dưới. Đây là điều chỉnh nhỏ so với bước64px để đáp ứng xuyên chạm.
- Đã kiểm đổi liên tiếp cả5 tab, back từ stack, deep link elca://schedule?view=appointments mở đúng segment. Cold-start với transition_animation_scale=0 hiện đủ Home/Schedule, icon/chấm ở final state; sau đó trả1. Không đo timing theo từng frame.
- Cuộn cuối Schedule hiển thị toàn bộ row thuốc lưu trữ phía trên thanh; mở route đó đọc được thuốc INACTIVE/ARCHIVED. Profile cuộn cuối được tới Thêm người thân/Đăng xuất; Home/Care/Reports placeholder dùng inset động và có ScrollView. Stack forms không có tab; focus EditProfile xác nhận IME mInputShown=true, không sửa text. Chưa có input trong tab để kích hoạt trực tiếp nhánh keyboard hide của bar.
- Bằng chứng gần390×844dp trong .superpowers/phase-a/: care-light/dark, reports-light/dark, home-light, profile-light/profile-before-dark, schedule-dark/schedule-bottom-dark/tabs-reduced-dark; edit-profile-light/dark, invite-light/dark, elder-edit-light/dark, elder-new-light/dark, member-light, elder-detail-light; medication-form-light/dark, medication-detail-light, schedule-form-light; appointment-detail-light/dark, appointment-form-light/dark, appointments-dark; inbox-light/inbox-medication-dark/inbox-appointments-dark. Một số ảnh có Tools overlay của development build.
- Chưa đủ ma trận visual2theme cho mọi màn/state: còn MemberEdit/ElderDetail/MedicationDetail/ScheduleForm dark, Appointments/Schedule light; chưa thử font lớn/màn hẹp/3-button navigation, TalkBack, avatar lỗi, 3role và backend400/409/403. Không tick các bước QA chưa đủ bằng chứng; implementation đã có nhưng chưa tuyên bố phaseA nghiệm thu toàn bộ. Các trạng thái logic có pure checks/source review, không thay thế E2E.
- Lượt kiểm cuối sau sửa hit region: npx expo lint exit0, npx tsc --noEmit exit0, cả10 check logic PASS; git diff --check exit0 (chỉ cảnh báo LF→CRLF). Không thêm dependency, không sửa schema/API/service, không lưu/ghi liều/đổi quyền/đánh dấu đọc trong QA.
- Giữ các blocker BE-10 và BE-APPT; sai khác timezone ghi ở Task6. PhaseB/Task8 chưa bắt đầu.

- Đã trả wm size/density về1080×2400/420, night=no, transition_animation_scale=1. Khi đổi density lúc dev client đang chạy, log xuất hiện rootTag11 và lỗi multiple navigation containers. Source không tạo thêm NavigationContainer. Force-stop/cold-start tạo rootTag1; mở Home→Schedule→Profile không lặp lỗi, log ReactNativeJS/AndroidRuntime không có error trong lần kiểm mới. Chưa kết luận nguyên nhân native/dev-client; ghi giới hạn QA thay vì sửa navigator bằng phỏng đoán. Metro tiếp tục chạy để người dùng xem UI.

**Commit đề xuất cho lượt phase A này:** toàn bộ thay đổi hiện tại trong src/, docs/design/README.md và file plan này (không gồm ảnh/helper .superpowers đang ignore).

```text
style: align phase A screens with the revised design
```

## Phase B — 03/11/2026

Người dùng yêu cầu triển khai cả phaseB (Task8–9). Working tree sạch khi bắt đầu; dùng checkout hiện tại, không commit. Skill executing-plans/TDD/data-fetching áp dụng; tracking trong plan thay script tạo commit. Interface8→9 không phụ thuộc dữ liệu thiết bị; cả hai dùng wrapper/store hiện có.

### Task8 — triển khai và kiểm tra

- Export cùng getOrCreateDeviceId, route protected notification-devices và Stack title đã có trước link Profile. Đọc list/UUID đồng thời, tách current/other; không tạo subscription giả. ACTIVE khác có ConfirmDialog→DELETE→reload; local state đánh INACTIVE sau DELETE thành công để không hiện nút cũ nếu reload lỗi. Current không có nút thu hồi. INACTIVE dùng màu phụ, không có nút. Null name dùng platform thật. Profile đếm ACTIVE riêng, lỗi ẩn count, focus tải lại.
- Metro đã sinh route. npx expo lint exit0, npx tsc --noEmit exit0,10 check Node PASS. Emulator gần390×844dp light/dark hiện đúng thiết bị hiện tại ACTIVE; ảnh .superpowers/phase-b/devices-light.png và devices-dark.png. Chưa có thiết bị khác/INACTIVE/null-name trong tài khoản và không thu hồi máy thật để QA; fixture revoke/error chưa được chạy, chỉ review source. Không đổi API hoặc dữ liệu tài khoản.

### Task9 — triển khai và kiểm tra

- check-home viết trước; npm run check:home exit1 vì helper chưa có. Sau helper: PASS. Kiểm count4 trạng thái, CANCELLED bị loại, tổng0, không còn PENDING, PENDING quá giờ, TAKEN thiếu takenAt, tie theo intakeId, input không bị mutate; paging thuốc qua trang2, quá5 trang/lỗi trang, lỗi một nhánh liều và tối đa4 thuốc đồng thời.
- Bổ sung loadTodayDoses thuần ngay trong utils/home.ts để kiểm được orchestration: đọc đủ thuốc ACTIVE trước, tối đa5 trang×100, bỏ ID trùng; batch4 thuốc, từng thuốc dùng dosesBetween hiện có. Nếu một nhánh thiếu/lỗi thì summary/next-dose mất data và có retry, không hiển thị0 giả. Giới hạn5 trang liều×20 của dosesBetween giữ nguyên; BE-01 chưa được giải quyết.
- Home giữ ElderTab keyed theo elder và day.start; focus/foreground/midnight refresh, cleanup bỏ response cũ. Ghi PENDING dùng wrapper cũ, ref chặn doubletap và map giữ cập nhật mutation khi read cũ về. VIEWER không có2 nút. Bỏ qua qua ConfirmDialog/notes1000; lỗi NOT_PENDING tải lại, không đoán MISSED theo clock.
- UI gồm tổng/segmented progress, DoseRow overview theo Home (không đổi default Schedule), lịch khám SCHEDULED gần nhất trong cửa sổ tương lai10 năm với from/to và sort asc; không có thì ẩn. Ba thông báo mới nhất của tài khoản, không lọc riêng theo elder; mở qua resolver/push-read dùng chung. Mỗi nhánh tải/lỗi độc lập. Không thêm số mẫu hoặc API mới.
- Lượt đầu lint bắt setState đồng bộ trong effect: chuyển loading reset vào retry handler; focus refresh giữ data trong lúc đọc, kết quả thiếu xóa summary. Metro gặp unknown module sau thêm file/HMR; cold-start bundle mới hết lỗi. Không sửa config/dependency.
- Emulator gần390×844dp OWNER light/dark: tổng0/3,2MISSED, nextPENDING thật,3 thông báo khớp API; cuộn cuối không bị thanh tab che. Mở Lịch trình/Xem tất cả inbox bằng link; mở hộp thoại Bỏ qua rồi Hủy, không xác nhận gửi. Auto-review ban đầu chặn click mở modal do lo ghi liều; sau đọc handler chứng minh chỉ setState, cùng thao tác được phép và không gọi skipIntake. Không tạo/sửa/đọc thông báo như hành động người dùng trong QA.
- Mất mạng trên emulator: Home bỏ tổng/next, hiện3 ErrorNotice; notifications cũ giữ. Mạng bật lại, Profile Thử lại khôi phục data/count1; Devices mở lại hiển thị ACTIVE thật. Thiết bị đang mở→inbox→Back khi offline giữ card cũ và ErrorNotice, đúng refresh fallback. Wi-Fi/mobile data đều đã trả1. Ảnh home-light/dark, home-bottom-light, home-offline, devices-refresh-offline trong .superpowers/phase-b/.
- Chưa E2E ghi liều/DELETE thiết bị (không thay dữ liệu thật), VIEWER, nhanh A↔B (tài khoản chỉ1elder), foreground qua nửa đêm, empty/all-done, appointment tương lai (hiện không có), fixture ACTIVE-other/INACTIVE/null-name/revoke và lỗi API từng nhánh riêng. Pure checks/source review bao phủ rules tương ứng nhưng không thay thế QA runtime. Không tuyên bố nghiệm thu toàn bộ mọi trạng thái.
- Review độc lập phaseB không có finding correctness/regression cần sửa; reviewer cũng chạy check:home và check:intakes PASS. Source xác nhận remount/active/mounted, completeness, quyền và guard mutation.
- Lượt kiểm cuối sau chỉnh icon next-dose căn đầu: npx expo lint exit0, npx tsc --noEmit exit0, cả11 script check PASS; git diff --check exit0 (chỉ cảnh báo line endings). README đã cập nhật Home/Profile/NotificationDevices theo source.

**File cho commit phaseB:** src/app/(app)/notification-devices.tsx, src/app/(app)/_layout.tsx, src/app/(app)/(tabs)/{index,profile}.tsx, src/services/push.ts, src/components/{dose-row,icon}.tsx, src/constants/theme.ts, src/utils/home.ts, scripts/check-home.mjs, package.json, docs/design/README.md và file plan này. Working tree lúc bắt đầu sạch; tất cả thay đổi hiện tại thuộc phaseB. Giữ chưa commit.

```text
feat: implement phase B home and notification devices
```

- Kết thúc QA: đã trả size1080×2400/density420, night=no, transition_animation_scale=1, Wi-Fi/mobile data1; force-stop trước khi đổi density rồi cold-start để tránh lỗi nhiều root của dev client. Cold-start mới và Home→Lịch trình→Home không có ReactNativeJS/AndroidRuntime error. Metro vẫn chạy, app ở Home. Không bắt đầu phaseC.

## Reports/AI tiếp tục — 03/11/2026

- Người dùng yêu cầu tiếp tục cả Reports và AI. D3–D6 đã chốt;30 ngày cuộn dọc. Chuẩn bị pure Reports trước gate dữ liệu, không nối UI cho đến khi đo contract. Sau đó đã dùng session app qua native Hermes inspector (không đọc/in token) để đo API thật: ACTIVE2thuốc, INACTIVE1thuốc (0intake), ARCHIVED3thuốc; một thuốc ARCHIVED trả4MISSED có đủ schema. Reader Reports chấp nhận API hiện có sau bằng chứng này, đọc cả3 trạng thái và đầy đủ lịch sử theo trang, giới hạn100trang×100 mỗi list; chạm giới hạn/lỗi không công bố tỷ lệ. Không dùng cap5 của Home. Đây là ruling đọc đủ có lỗi rõ trong phạm vi user yêu cầu API hiện tại; backend vẫn nên có endpoint theo elder/date.
- Reports đã có pure helper/check đỏ→xanh, UI và links filter lịch khám; review phát hiện threshold rounded80 và from bị giữ sai khi đổi status, đã thêm check tái hiện rồi sửa. Range gốc truyền từ Reports, Pane tự tính from theo status, có nút bỏ lọc và reset khi rời tab. Đang QA, chưa tick nghiệm thu.
- AI contract đo: scalar QUERY + empty multipart body text-only200 trả answer OK, tạo conversation; GETdetail có USER/ASSISTANT COMPLETED. Retry có conversationId đúng trả duplicate=true. Retry câu đầu cùngclientMessageId khôngconversationId tạo conversation mới duplicate=false (lỗi backend). PATCH rename200 tăngversion, versioncũ409 AI_CONVERSATION_VERSION_CONFLICT. Hai cuộc Kiểm thử (96292eaf-878a-45c2-a948-793bd3fc9449,9d960e20-2cea-4c70-b8b6-673313c7520f) đã DELETE/archive thành công bằngversionmới. Không đọc/sửa cuộc thật.
- Người dùng đã chốt xử lý AI: vẫn triển khai; không tự retry câu đầu; gửi lại phải cảnh báo có thể tạo hội thoại mới. Bỏ gate idempotency câu đầu với giới hạn rõ này. Model hoạt động với prompt thử. PROCESSING, ảnh và expiry chưa đo;20MB chưa xác nhận bytes, dùng mức bảo thủ20.000.000 bytes phía client, ghi giới hạn thay vì khẳng định đã đo boundary. ID_CONFLICT không tự đổiID/gửi lại vì có thể gây trùng và chưa có contract đo; báo người dùng thay vì auto POST.

## Reports/AI — triển khai và nghiệm thu tiếp ngày04/11/2026

- Task11/13/14/15 đã triển khai trong checkout hiện tại. Đã tick bước code có bằng chứng; bước review đầy đủ5 artboard và các phép đo contract chưa đủ vẫn để mở. Task10/FallAlert không thuộc yêu cầu triển khai lượt này. Task12 mở theo quyết định người dùng dùng API hiện có và chính sách retry câu đầu nêu trên; không coi các phép đo còn thiếu là đã pass.
- Reports đọc cả3 trạng thái thuốc, giới hạn100 trang mỗi list, tối đa4 thuốc cùng lúc. Một nhánh lỗi/thiếu trang làm mất summary và có Thử lại. Tỷ lệ dùng raw threshold dưới80 trước khi làm tròn; PENDING/CANCELLED không vào mẫu số. Kỳ7/30 gồm hôm nay theo giờ thiết bị. Nhóm7 cột xếp dọc, ngày căn cùng hàng trong nhóm; nhóm cuối giữ độ rộng7 cột. Link count mở Schedule đúng kỳ/status; đổi chip tính lại from theo status. Rời tab bỏ scope để Schedule thông thường không bị giữ kỳ báo cáo.
- Kiểm thiết bị gần390×844dp, OWNER, session thật: Reports7/30 light/dark,30 ngày cuộn dọc tới cuối, lịch sử thuốc lưu trữ và các nhãn trạng thái tiếng Việt. Ngày04/11 kỳ30 đọc4TAKEN/35MISSED/1SKIPPED và2PENDING, tỷ lệ10%. Đã mở Đã khám từ Reports, thấy6/10–4/11 và empty đúng status; đổi Sắp tới, rời và mở lại Schedule thì không còn range caption và thấy các lịch quá giờ bình thường. Không ghi liều hay sửa lịch thật.
- Offline Reports khi đổi kỳ: summary/count mất data, hiện2 ErrorNotice, không có0/tỷ lệ từ dữ liệu thiếu. Bật mạng và Thử lại khôi phục4/40. Skeleton được quan sát trong lúc tải. Trường hợp0 denominator, latest duplicate, raw79,59% và completeness được kiểm bằng script; chưa có profile trống/VIEWER để E2E.
- AI có3 route, list paging20/group/time, lời chào3 gợi ý, composer chữ/ảnh, optimistic USER, skeleton ASSISTANT, GET reconciliation, retry cùng payload, polling PROCESSING chỉ khi focused, sheet rename/version/archive. Ảnh lỗi chỉ refresh một lần theo attachmentId trong lần mở màn, kể cả backend cấp URL mới vẫn lỗi; không có vòng GET vô hạn. Archived ẩn composer và retry. Không persist health text/signed URL; transfer draft một lần trong RAM qua replace và reset khi signed-in layout unmount. Check mới bao phủ transfer không trộn conversation và reset đăng xuất.
- Review độc lập phát hiện mất draft qua replace và await reload trong catch409 có thể reject. Đã sửa, thêm check đỏ→xanh cho giữ draft B/ảnh/failed prompt khác qua thành công câu A. Đã bắt riêng refresh lỗi trong catch409; field title400 hiện dưới ô. POST thành công nhưng GET lỗi chỉ báo tải lại, không đánh dấu gửi thất bại hoặc yêu cầu POST lại.
- E2E AI bằng UI: offline gửi “Kiểm thử UI: Chỉ trả lời OK.” giữ lỗi/câu hỏi, không tự retry. Nhập “Kiểm thử bản nháp B chưa gửi”, bấm Thử lại thấy cảnh báo tạo hội thoại mới; xác nhận gửi lại A, nhận OK và replace sang detail, B còn nguyên chưa gửi. Đổi tên thành “Kiểm thử UI Elly đã đổi tên” thành công; archive qua ConfirmDialog thành công, list trở về empty. Đã kiểm new/detail/sheet/empty/Care light/dark; native photo picker mở và hủy đúng, album emulator trống. Bằng chứng trong .superpowers/phase-c/: ai-new-light/dark, ai-detail-light/dark, ai-actions-light/dark, ai-first-retry-warning-light, ai-offline-light, ai-archive-dark, ai-empty-light/dark, care-light/dark, reports-30-light/dark, reports-bottom-light, reports-offline-light. Ảnh có Tools overlay của dev build.
- Multipart SDK58 có lỗi thực tế với URI-object cũ (Unsupported FormDataPart implementation); RN Blob cũng không nhận ArrayBuffer. Sửa transport chung dùng expo-file-system File cho URI local, Blob cho URL retry; JSON part vẫn tên data và application/json. Không đặt Content-Type của request. Khai báo trực tiếp expo-file-system~58.0.13 bằng expo install, đúng bản đã có transitive nên không đổi native module đang chạy. Đã đo image-only200 (PNG142970 bytes, có answer/readUrl), create elder có avatar200 bằng wrapper chung; cả conversation và profile Kiểm thử đều đã archive trong finally. check:api kiểm JSON MIME/content và file name/bytes.
- Backend còn cần xác nhận: endpoint Reports theo elder/date hoặc cam kết completeness khi thuốc thay đổi trong lúc paging; byte boundary20MB; PROCESSING/provider timeout/rate-limit thực; thời hạn và refresh signed URL;403 tài khoản khác. Bug retry câu đầu không conversationId vẫn tạo trùng, UI chỉ giảm rủi ro theo lựa chọn người dùng. Chưa đo lại backend appointment PATCH500/MISSED recording.
- Chưa nghiệm thu toàn bộ: TalkBack thực, font lớn/màn hẹp/iOS, VIEWER và đổi elder nhanh, PROCESSING/expired URL thật, chọn/gửi ảnh qua picker (đã đo wrapper image-only), list nhiều trang trên backend thật, conflict409 rồi GET lỗi và reduce motion của các modal mới trên thiết bị. Các guard có source review/check logic nhưng không thay thế E2E. Task14 review checkbox giữ mở vì ma trận này.
- Kiểm ngày04/11: cả13 check Node PASS; lint và tsc --noEmit PASS. Expo Doctor chạy ngoài sandbox đạt19/20, exit1 do8 package cũ hơn khuyến nghị hiện tại (expo58.0.22, @expo/ui58.0.26, auth-session58.0.16, constants58.0.14, linking58.0.15, router58.0.29, splash-screen58.0.12, safe-area5.10.1). Không tự nâng các native dependency trong epic này. git diff --check không lỗi whitespace, chỉ LF→CRLF.

**Commit đề xuất:** toàn bộ thay đổi hiện tại thuộc Reports/AI và sửa multipart bắt buộc: src/app/(app)/(tabs)/{care,reports,schedule}.tsx, src/app/(app)/_layout.tsx, src/app/(app)/ai/, src/components/{ai-*,appointment-pane,icon}.tsx, src/services/{api,ai-draft}.ts, src/utils/{reports,ai-chat,api-request}.ts, src/constants/theme.ts, scripts/check-{reports,ai-chat,api-request}.mjs, assets/images/mascot/mascot-{avatar,care,heart,wave}.png, package.json/package-lock.json, docs/design/README.md và plan này. Không gồm scratch/ảnh .superpowers đang ignore; không commit/push.

- Kết thúc QA04/11: đã xóa hai file ảnh probe tự tạo trong app files/local tmp, trả size/density về mặc định1080×2400/420, night=no, transition_animation_scale=1, Wi-Fi/mobile data bật. Force-stop trước khi reset density rồi mở lại dev build; Metro tiếp tục chạy.

```text
feat: implement reports and Elly chat flows
```
