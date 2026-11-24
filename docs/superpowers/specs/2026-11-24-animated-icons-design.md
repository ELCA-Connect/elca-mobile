# Icon Tabler có chuyển động: spec

Lập ngày 24/11/2026, viết lại cùng ngày. Kế hoạch thực thi: `docs/superpowers/plans/2026-11-24-animated-icons.md`.

## Mục tiêu

Thay toàn bộ icon trong app (SF Symbols / Material Symbols qua `expo-symbols`, và 5 icon vẽ tay của tab bar) bằng **Tabler Icons** (MIT, nét 2px bo tròn, khung 24). Icon đứng yên; chỉ 6 chỗ có tương tác thì icon chuyển động một lần, làm bằng Reanimated.

## Lịch sử quyết định

Bản đầu (sáng 24/11) chọn icon động icons8 dạng Lottie. Khi tải, `api-img.icons8.com` trả 403 `RESOURCE_CONSUMING_NOT_ALLOWED` cho 27/35 icon động và cả 3 SVG với tài khoản của người dùng (chỉ icon nhãn "Free" tải được; gói miễn phí còn bắt ghi "Icon by Icons8"). Lordicon bản miễn phí (134 icon System Outline) thiếu dấu cộng, đóng, chevron, thuốc, điện thoại, chat, gửi, nhóm người. Người dùng chọn Tabler + chuyển động tự làm.

## Phạm vi

| Phần | Nội dung | Nơi |
|---|---|---|
| Dữ liệu icon | Path của 38 icon Tabler, kèm giấy phép MIT | `src/components/icon-paths.ts` (sinh bởi `scripts/icon-paths.mjs`) |
| Component `Icon` | Vẽ bằng `react-native-svg`; giữ props `name`, `size`, `color`; thêm `play`, `playOnMount` | `src/components/icon.tsx` |
| Token chuyển động | Thời lượng và biên độ 4 kiểu chuyển động | `src/constants/theme.ts` (`IconMotion`) |
| Tab bar | Path vẽ tay → path Tabler; giữ nguyên nảy, notch, quầng sáng, độ dày nét | `src/components/floating-tab-bar.tsx` |
| Chỗ chạy chuyển động | 5 chỗ ngoài tab bar, xem Quyết định 5 | các component liệt kê ở đó |
| Thư viện | Bỏ `expo-symbols`; **không thêm dependency** | `package.json` |
| Kiểm tra | `npm run check:icons` | `scripts/check-icons.mjs` |

**Ngoài phạm vi:** hình minh họa `auth-header.tsx`; biểu đồ `adherence-bars.tsx`, `adherence-summary.tsx`; mascot; icon ứng dụng và splash.

## Nguồn

- Trang chọn icon: `docs/design/tabler-preview.html` (server `design-docs` trong `.claude/launch.json`, mở `http://localhost:4173/tabler-preview.html`). Người dùng chốt các ô đề xuất ngày 24/11/2026.
- Tabler Icons 3.52.0: `https://cdn.jsdelivr.net/npm/@tabler/icons@3.52.0/icons/outline/<tên>.svg`, giấy phép `https://cdn.jsdelivr.net/npm/@tabler/icons@3.52.0/LICENSE` (MIT, "Copyright (c) 2020-2026 Paweł Kuna").
- `docs/design/README.md` mục tab bar và "Tương tác và chuyển động"; AGENTS.md mục "Animation (Reanimated)".

## Đã xác minh khi viết spec

- Cả 38 tên Tabler ở Quyết định 10 có trên jsDelivr bản 3.52.0. Mỗi file outline chỉ gồm `<path>`: một path khung `M0 0h24v24H0z` (`stroke="none"`, bỏ đi) và các path nét. Không có `circle`, `rect`, `line`, `polyline`, `g`.
- File Tabler: `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`. Tab bar hiện tại vẽ cùng khung 24, nét tròn.
- `expo-symbols` chỉ được import ở `src/components/icon.tsx`; `app.json` không có plugin của nó.
- `<Icon` được gọi 70 lần trong 39 file, chỉ với `name`, `size`, `color`. `IconName` được import ở 10 file.
- `react-native-svg 15.16.0` và Reanimated 4 đã cài; không cần build lại development build (bỏ `expo-symbols` chỉ để lại module native thừa trong build cũ).

## Quyết định đã chốt

1. **Tabler Icons outline 3.52.0**, chép path vào repo (một file sinh tự động), không cài package `@tabler/icons*`. Đầu file có nguyên văn giấy phép MIT.
2. **Icon đứng yên mặc định.** Chỉ chuyển động ở 6 chỗ của Quyết định 5, mỗi lần một lượt.
3. **Chuyển động bằng Reanimated, chỉ `transform`**, đúng AGENTS.md. Không vẽ nét (`strokeDashoffset`), không Lottie.
4. **4 kiểu chuyển động** (token `IconMotion`, giá trị ở Quyết định 9):

   | Kiểu | Chuyển động | Icon |
   |---|---|---|
   | `pop` | scale 0,8 → 1,12 → 1 | `check`, `check-circle` |
   | `wiggle` | xoay 0 → −14° → 12° → −8° → 0 | `notifications` |
   | `blink` | scaleY 1 → 0,1 → 1 | `visibility` |
   | `nudge` | dịch xuống 0 → 3 → 0 px | `expand-more` |

   Icon khác không có kiểu nào: truyền `play` cho chúng không làm gì.
5. **Chỗ chạy chuyển động:**

   | Icon | Chạy khi | Nơi |
   |---|---|---|
   | 5 icon tab | Tab được chọn: **hiệu ứng nảy sẵn có** của tab bar, không thêm kiểu mới | `floating-tab-bar.tsx` |
   | `check-circle` | Liều vừa được ghi đã uống khi dòng đang hiện (không chạy với liều đã uống sẵn lúc tải) | `dose-row.tsx` |
   | `check` | Chip vừa được chọn bằng tay (không chạy với chip đã chọn sẵn lúc mở form) | `choice-chips.tsx` (`ChoiceChips`, `CheckChips`) |
   | `visibility` | Vừa bấm hiện/ẩn mật khẩu | `text-field.tsx` |
   | `expand-more` | Dropdown, thẻ hoặc sheet chọn được mở (vẫn lật 180° bằng style như hiện tại) | `elder-card.tsx`, `elder-form.tsx`, `elder-switcher-header.tsx` |
   | `notifications` | Số chưa đọc tăng, kể cả lần đọc đầu sau đăng nhập nếu có thông báo chưa đọc (store bắt đầu từ 0). Không chạy khi giảm, không chạy khi chuông gắn lại ở tab khác | `notification-bell.tsx` |

   Icon của từng lựa chọn trong chip (vd. `visibility` / `edit` ở màn Mời thành viên) không chạy. Dấu tick trong sheet chọn người thân không chạy (chọn xong sheet đóng).
6. **API của `Icon`:**
   - `name: IconName`, `size?: number` (mặc định 20), `color: ColorValue`: như cũ, 70 chỗ gọi không đổi.
   - `play?: unknown`: mỗi lần đổi sau lần render đầu **sang một giá trị truthy**, icon chạy kiểu của nó một lần. `play={open}` chạy khi mở, không chạy khi đóng; `play={count}` chạy khi bộ đếm tăng.
   - `playOnMount?: boolean`: chạy một lần khi gắn; đọc một lần lúc gắn. Cho icon chỉ xuất hiện do tương tác.
   - Đổi `name` thì phần trong gắn lại (`key={name}`), nên icon mới xuất hiện cũng tính là "gắn".
   - Vẫn `aria-hidden`; nhãn trợ năng nằm ở nút chứa icon như hiện tại.
7. **Nét vẽ:** `strokeWidth` 2 trên khung 24 (chuẩn Tabler), `fill="none"`, đầu và góc nét tròn, màu `color`. Tab bar giữ độ dày riêng (`TabBar.strokeWidth` 1,8, `activeStrokeWidth` 2,3) và quầng sáng.
8. **Reduce motion:** khi `useReducedMotion()` là true thì không chạy; mọi `withTiming` có `reduceMotion: ReduceMotion.System`. Trạng thái nghỉ của cả 4 kiểu là transform đơn vị, nên dừng giữa chừng vẫn về đúng hình.
9. **Token `IconMotion`** (trong `theme.ts`): `popDuration: 300`, `popFrom: 0.8`, `popPeak: 1.12`; `wiggleDuration: 500`, `wiggleAngle: 14`; `blinkDuration: 240`, `blinkScale: 0.1`; `nudgeDuration: 240`, `nudgeDistance: 3`. Easing `Easing.out(Easing.quad)`.
10. **Bảng icon** (tên trong app → tên Tabler):

    | Tên | Tabler | Tên | Tabler |
    |---|---|---|---|
    | `add` | `plus` | `group` | `users` |
    | `arrow-forward` | `send` | `health-and-safety` | `shield-heart` |
    | `assessment` | `chart-bar` | `history` | `history` |
    | `calendar-month` | `calendar` | `home` | `home` |
    | `call` | `phone` | `location-on` | `map-pin` |
    | `chat` | `message-circle` | `lock` | `lock` |
    | `check` | `check` | `mail` | `mail` |
    | `check-circle` | `circle-check` | `medical-information` | `report-medical` |
    | `chevron-right` | `chevron-right` | `medication` | `pill` |
    | `close` | `x` | `monitor-heart` | `heart-rate-monitor` |
    | `contact-emergency` | `ambulance` | `more` | `dots` |
    | `desktop` | `device-desktop` | `notes` | `notes` |
    | `directions-walk` | `walk` | `notifications` | `bell` |
    | `edit` | `pencil` | `open-in-full` | `arrows-maximize` |
    | `expand-more` | `chevron-down` | `person` | `user` |
    | `photo-camera` | `camera` | `priority-high` | `exclamation-mark` |
    | `remove` | `minus` | `schedule` | `clock` |
    | `smartphone` | `device-mobile` | `visibility` | `eye` |
    | `visibility-off` | `eye-off` | `warning` | `alert-triangle` |

    Tab bar: `index` → `home`, `schedule` → `calendar-month`, `care` → `health-and-safety`, `reports` → `assessment`, `profile` → `person`.
11. **Thêm icon về sau:** thêm một dòng vào bảng trong `scripts/icon-paths.mjs`, chạy lại script, thêm tên vào `scripts/check-icons.mjs`. Ghi điều này vào AGENTS.md.
12. **Không commit ngoài các commit theo task** (CLAUDE.md, "Commits when carrying out a plan").

## Kiến trúc

- `scripts/icon-paths.mjs`: chứa bảng Quyết định 10 và phiên bản `3.52.0`; tải từng SVG và `LICENSE` từ jsDelivr, lấy mọi `d` của `<path>` trừ `M0 0h24v24H0z`, báo lỗi nếu gặp phần tử khác `svg`/`path`, ghi `src/components/icon-paths.ts`. Chạy tay (`node scripts/icon-paths.mjs`), cần mạng; không chạy lúc build app.
- `src/components/icon-paths.ts` (thuần, file sinh): comment giấy phép MIT + `export const ICON_PATHS = { add: ['M12 5l0 14', 'M5 12l14 0'], … } as const;`.
- `src/components/icon.tsx`:
  - `export type IconName = keyof typeof ICON_PATHS;`
  - `const MOTION: Partial<Record<IconName, 'pop' | 'wiggle' | 'blink' | 'nudge'>>` theo Quyết định 4.
  - `Icon` → `<MovingIcon key={name} … />` → `Animated.View` (`aria-hidden`, style từ một shared value tiến trình `p`, nghỉ ở 1, chạy 0 → 1) bọc `Svg` 24 với các `Path`.
- `floating-tab-bar.tsx`: `TabIcon` vẽ `ICON_PATHS[TAB_ICONS[name]]` trong `Svg` sẵn có (giữ `G` quầng sáng và độ dày nét); xóa hằng `ICONS` và các `Rect`/`Circle` riêng của icon.
- `scripts/check-icons.mjs` (`npm run check:icons`): `ICON_PATHS` có đúng 38 tên; mỗi tên có ít nhất một path, mỗi path bắt đầu bằng `M`/`m`, không có path khung; đầu `icon-paths.ts` có "MIT License" và "Paweł Kuna"; `icon.tsx` không còn `expo-symbols`.

## Lỗi và trạng thái biên

- Tên icon sai: lỗi `tsc` (`IconName`).
- `play` đổi liên tục khi đang chạy: `cancelAnimation` rồi chạy lại từ đầu.
- Đổi theme khi đang chạy: màu đổi ngay (prop `stroke`), chuyển động không chạy lại.
- Icon trong `FlatList` tái sử dụng: đổi `name` thì gắn lại, về trạng thái nghỉ.

## Kiểm tra

- `npx expo lint`, `npx tsc --noEmit`, mọi `npm run check:*`, thêm `npm run check:icons`.
- Máy ảo Android (Metro reload, không cần build lại): các màn có icon, light và dark; icon đúng màu token và cỡ tương đương trước; 6 chỗ ở Quyết định 5 chạy đúng một lần, không chạy lúc mở màn.
- Reduce motion: `adb shell settings put global transition_animation_scale 0`, khởi động lại app, không icon nào chuyển động; đặt lại `1`.
- Cuộn danh sách thuốc và tab Hồ sơ: không giật.

## Việc cần hỏi

Không có.
