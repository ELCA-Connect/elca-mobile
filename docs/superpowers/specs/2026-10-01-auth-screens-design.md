# Spec: Màn Auth ELCA Connect (Chào mừng, Đăng nhập, Đăng ký)

- Ngày: 2026-10-01
- Nhánh: `feature/AuthScreen`
- Trạng thái: chờ duyệt

## 1. Mục tiêu

Thiết kế lại và dựng 3 màn auth cho app ELCA Connect (người nhà): **Chào mừng**, **Đăng nhập**, **Đăng ký**. Bố cục lấy cảm hứng từ mẫu "sóng" do người dùng cung cấp, chỉnh theo design system Clinic Warmth v2.

Bản này thay thế hai màn "Đăng nhập - ELCA Connect" và "Đăng ký - ELCA Connect" hiện có trong Stitch, vốn có bố cục kiểu web, phần tử đè nhau và lệch token.

## 2. Phạm vi

**Trong phạm vi**

- 3 màn UI, chạy trên iOS, Android và web, cả light và dark.
- Cổng auth: chưa đăng nhập thì thấy màn auth, đăng nhập rồi thì thấy tab app.
- Kiểm tra dữ liệu phía client và trạng thái đang gửi.
- Dữ liệu mock thay cho API (mục 10): danh sách tài khoản mẫu trong bộ nhớ, đăng nhập sai báo lỗi, đăng ký trùng báo lỗi.
- Port token Clinic Warmth vào `src/constants/theme.ts`, nạp font Lexend.

**Ngoài phạm vi**

- Gọi API thật. Chưa có API, mọi yêu cầu auth đi qua lớp mock.
- Lưu phiên đăng nhập và tài khoản. Cả hai chỉ nằm trong bộ nhớ: tải lại app là về màn Chào mừng và tài khoản vừa đăng ký mất.
- Đăng nhập Google thật. Nút Google đi qua lớp mock và luôn thành công.
- Màn "Quên mật khẩu", OTP, điều khoản. Các link này hiển thị nhưng chưa dẫn đi đâu.
- Giao diện riêng cho người cao tuổi (chữ ≥ 18px, vùng chạm 56px).

## 3. Quyết định đã chốt

| Hạng mục | Quyết định |
| --- | --- |
| Bố cục | Vùng teal phía trên có đường sóng, nội dung trên nền mint phía dưới |
| Họa tiết vùng teal | Kết hợp chữ thập y tế và trái tim, nét viền trắng mờ |
| Input | Dạng khung, bo 8 |
| Logo | Biểu tượng từ file ảnh, chữ "ELCA Connect" viết bằng Lexend |
| Logo Google | Cắt từ bộ asset chính thức của Google |
| Font | Lexend. Design system v2 ghi Outfit, nhưng Outfit không có chữ tiếng Việt; người dùng chọn Lexend ngày 2026-10-02 |
| Dữ liệu | Mock trong `src/services/auth.ts`, chưa có API |
| Trường đăng ký | Họ và tên, Email, Số điện thoại, Mật khẩu |
| Bỏ so với mẫu | "Remember me", "Confirm password" |

## 4. Điều hướng

### Cấu trúc route

```
src/app/
  _layout.tsx          ThemeProvider, nạp font, SessionProvider, Stack + Stack.Protected
  (auth)/welcome.tsx
  (auth)/sign-in.tsx
  (auth)/sign-up.tsx
  (app)/_layout.tsx    render <AppTabs /> (chuyển từ root xuống)
  (app)/index.tsx      (chuyển từ src/app/index.tsx)
  (app)/explore.tsx    (chuyển từ src/app/explore.tsx)
```

Root layout dùng `Stack.Protected` của Expo Router (SDK 53 trở lên):

- `guard={!signedIn}` bọc 3 màn auth, khai báo `welcome` đầu tiên.
- `guard={signedIn}` bọc nhóm `(app)`.
- Mọi màn auth đặt `headerShown: false`.

Khi `signedIn` đổi, Expo Router tự chuyển về màn đầu tiên còn truy cập được và xóa lịch sử của các màn vừa bị khóa.

### Luồng

- Chào mừng → "Bắt đầu" → `router.push('/sign-in')`.
- Đăng nhập ↔ Đăng ký: `router.replace`, để hai màn không chồng lên nhau trong lịch sử.
- Từ Đăng nhập, thao tác quay lại của hệ thống đưa về Chào mừng. Không có nút quay lại trên màn.
- Lớp mock trả về thành công → `signIn()` → cổng mở, hiện tab app.

### Phiên đăng nhập

`src/hooks/use-session.tsx` cung cấp `SessionProvider` và `useSession()` trả về `{ signedIn, signIn, signOut }`. Trạng thái giữ bằng `useState`, không lưu xuống máy.

### Cần xác minh khi lập plan

Tài liệu Expo chưa nói rõ một layout lồng (`(app)/_layout.tsx` render `NativeTabs`) có chạy đúng bên trong `Stack.Protected` hay không. Bước đầu của plan là dựng khung route và kiểm tra trên web và một nền tảng native. `AppTabs` có hai biến thể (`app-tabs.tsx`, `app-tabs.web.tsx`), cả hai phải chạy sau khi chuyển.

`app.json` đang đặt `web.output: "static"`. Theo tài liệu Expo, bản build tĩnh không sinh file HTML cho route được bảo vệ. Điều này không ảnh hưởng khi chạy dev server, nhưng cần kiểm tra lại nếu sau này xuất bản web.

## 5. Token

Giữ 5 key đang có trong `Colors` (các màn starter và `AppTabs` đang dùng) và đổi giá trị sang ELCA. Thêm 8 key mới.

Stitch chỉ có light. Cột dark là giá trị suy ra từ nhóm token `inverse-*` và `*-fixed` của Stitch; các ô ghi "suy ra" không có token gốc.

| Key | Light | Dark | Ghi chú |
| --- | --- | --- | --- |
| `background` | `#F4FAF9` | `#0B213F` | mint-canvas / suy ra |
| `text` | `#001B3C` | `#ECF1FF` | on-surface / inverse-on-surface |
| `textSecondary` | `#3D4947` | `#BCC9C6` | on-surface-variant / outline-variant |
| `backgroundElement` | `#FFFFFF` | `#183153` | giữ cho màn starter |
| `backgroundSelected` | `#E0F2EF` | `#22406B` | giữ cho màn starter, suy ra |
| `surface` | `#FFFFFF` | `#183153` | nền input và thẻ |
| `primary` | `#00685D` | `#6FD8C8` | primary / inverse-primary |
| `onPrimary` | `#FFFFFF` | `#00201C` | on-primary / on-primary-fixed |
| `outline` | `#6D7A77` | `#879391` | viền input; dark suy ra |
| `border` | `rgba(42,157,143,0.12)` | `rgba(111,216,200,0.16)` | viền thẻ, đường kẻ |
| `error` | `#BA1A1A` | `#FFB4AB` | lỗi nhập liệu; dark suy ra |
| `placeholder` | `#6C757D` | `#8F9B99` | slate-support; dark nâng lên để đạt 4.5:1 trên `#183153` |
| `authHeader` | `#00685D` | `#005048` | vùng teal |

Hằng số không đổi theo theme: chữ và họa tiết trên vùng teal là `#FFFFFF`.

**Khác mockup đã duyệt:** viền input dùng `outline` (xám xanh đậm) thay cho teal nhạt 30%. Teal nhạt chỉ đạt tương phản khoảng 1.6:1 trên nền trắng, dưới mức 3:1 mà WCAG 1.4.11 yêu cầu cho viền ô nhập.

**Màu lỗi:** dùng `error` `#BA1A1A`. Không dùng đỏ khẩn cấp `#E63946`, màu đó chỉ dành cho SOS, té ngã và chỉ số bất thường.

**Bo góc và khoảng cách:** input 8, nút 12, thẻ 16. Lề ngang màn auth là 24 (token `gutter` của Stitch, `Spacing.four`).

## 6. Typography

Chỉ dùng Lexend, 3 độ đậm: 400, 500, 700.

Design system Clinic Warmth v2 trong Stitch ghi font là Outfit. Outfit trên Google Fonts chỉ có bộ chữ Latin và Latin mở rộng: thiếu `ơ`, `ư` và gần như toàn bộ chữ có dấu hỏi, ngã, nặng và dấu kép, nên các chữ đó hiện bằng font dự phòng khác hẳn. Lexend có dáng hình học gần Outfit, có đủ chữ tiếng Việt và được thiết kế để dễ đọc. Khi đọc thiết kế từ Stitch, coi "Outfit" là Lexend.

- Cài `@expo-google-fonts/lexend` bằng `npx expo install`.
- Nạp bằng `useFonts` trong root layout, giữ splash đến khi font xong. Cách này chạy được trên Expo Go và web.
- `Fonts` trong `theme.ts` đổi thành một object dùng chung mọi nền tảng: `regular: 'Lexend_400Regular'`, `medium: 'Lexend_500Medium'`, `bold: 'Lexend_700Bold'`.
- Chọn độ đậm bằng `fontFamily`, không dùng `fontWeight` kèm font tùy biến (Android sẽ tự làm đậm giả).
- `ThemedText` đổi các kiểu có sẵn sang `fontFamily` tương ứng và đổi màu `linkPrimary` sang token `primary`. Kiểu `code` chuyển sang Lexend Medium (design system v2 không dùng font mono), để các màn starter vẫn biên dịch được.
- `src/global.css` giữ nguyên. Các biến font web trong đó không còn được `Fonts` dùng tới.

| Vai trò | Font | Cỡ / dòng |
| --- | --- | --- |
| Tiêu đề màn | Bold | 28 / 34 |
| Nội dung | Regular | 16 / 26 |
| Nhãn field | Medium | 16 / 22 |
| Chữ trong input | Regular | 16 / 22 |
| Gợi ý, lỗi | Regular | 14 / 20 |
| Nhãn nút | Medium | 17 / 22 |
| Dòng chân trang | Regular, phần link Medium | 15 / 22 |
| Chữ logo | Bold | 16 (trên teal), 20 (màn Chào mừng) |

## 7. Component

Tất cả nằm trong `src/components/`, đọc màu qua `useTheme()`.

### `auth-header.tsx`

`AuthHeader({ height, showBrand })`

- Nền `authHeader`, tràn lên dưới status bar. `overflow: hidden`.
- **Họa tiết:** một danh sách cố định các phần tử `{ shape, x, y, size, rotate }` vẽ bằng `react-native-svg`. Nét viền trắng, độ mờ 0.22, không tô nền.
  - Tỉ lệ khoảng 2 chữ thập : 1 trái tim. Kích thước 32 đến 80. Góc xoay trong khoảng ±20°.
  - `x` tính theo % chiều rộng, `y` theo pt từ mép trên. Header thấp hơn thì phần dưới bị cắt.
  - Khi `showBrand` bật, bỏ các phần tử nằm trong vùng logo (góc trên trái).
  - Path trên lưới 24: chữ thập `M9 3h6v6h6v6h-6v6H9v-6H3V9h6z`; trái tim `M12 20.5C5.5 15.5 3 12.3 3 8.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 9 1.8c0 3.5-2.5 6.7-9 11.7z`.
- **Sóng:** một dải SVG cao 120 ở đáy header, `viewBox="0 0 390 120"`, `preserveAspectRatio="none"`, tô màu `background`. Path: `M0 33 C72 4 144 19 202 66 C264 113 336 109 390 77 V120 H0 Z`.
- **Logo (khi `showBrand`):** biểu tượng một màu tô trắng cao 28 và chữ "ELCA Connect" trắng, đặt tại lề trái 24, cách mép an toàn trên 12.
- Toàn bộ họa tiết và sóng ẩn khỏi trình đọc màn hình. Logo có nhãn "ELCA Connect".

### `text-field.tsx`

`TextField({ label, icon, error, helper, secure, ...TextInputProps })`

- Nhãn phía trên, cách input 6.
- Input cao 52, bo 8, nền `surface`, viền 1 `outline`, lề ngang 14. Icon đầu dòng cỡ 20 màu `textSecondary`, cách chữ 10.
- Focus: viền 2 `primary`. Lỗi: viền 2 `error`.
- `secure`: thêm nút mắt bên phải, vùng chạm 44×44, đổi giữa hiện và ẩn mật khẩu.
- Dưới input 4: dòng lỗi (màu `error`) hoặc dòng gợi ý (màu `textSecondary`). Lỗi thay thế gợi ý.
- Khoảng cách giữa hai field: 16.

### `button.tsx`

`Button({ label, onPress, loading })`

- Cao tối thiểu 52, bo 12, nền `primary`, chữ `onPrimary`. Ở cỡ chữ mặc định nút cao đúng 52; khi người dùng bật cỡ chữ hệ thống lớn, nút tự cao thêm để nhãn không bị cắt.
- Nhấn: độ mờ 0.9. `loading`: khóa nút, độ mờ 0.85 (đủ để nhãn đạt tương phản AA), nhãn đổi sang dạng "Đang…". Không dùng spinner.

### `google-button.tsx`

Theo quy định thương hiệu của Google cho nút tự dựng:

| | Light | Dark |
| --- | --- | --- |
| Nền | `#FFFFFF` | `#131314` |
| Viền 1px | `#747775` | `#8E918F` |
| Chữ | `#1F1F1F` | `#E3E3E3` |

- Cao tối thiểu 52 (tự cao thêm theo cỡ chữ hệ thống như nút chính), bo 12. Chữ "G" 20×20, cách nhãn 10. Nhãn "Tiếp tục với Google" (Google cho phép dịch).
- Chữ "G" là ảnh cắt từ bộ asset chính thức (mục 9), không đổi màu, không đổi tỉ lệ.
- **Lệch có chủ đích:** Google quy định font Google Sans Medium 14/20. Nút dùng Lexend Medium 17 theo design system ELCA. Cần xem lại trước khi gửi xác minh OAuth với Google.

### `icon.tsx`

`Icon({ name, size, color })` bọc `SymbolView` của `expo-symbols` (đã có trong repo) bằng một bảng `name → { ios, android, web }`.

- 7 icon: `person`, `lock`, `mail`, `call`, `visibility`, `visibility-off`, `arrow-forward`.
- iOS dùng SF Symbols. Android và web dùng Material Symbols, cùng bộ icon mà Stitch đang dùng.
- Không cài `@expo/vector-icons`: tài liệu Expo ghi gói này sắp bị loại bỏ và không khuyến nghị dùng.

### `auth-form.tsx`

`AuthForm({ headerHeight, title, error, actions, children })` là khung chung của Đăng nhập và Đăng ký: status bar, xử lý bàn phím, `ScrollView`, `AuthHeader`, tiêu đề có thanh gạch, vùng field, dòng lỗi chung của form (`error`) và vùng nút ghim đáy. Cùng file có `AuthFooterLink({ prompt, label, onPress })` cho dòng chân trang.

Trạng thái form (giá trị, lỗi từng field, lỗi chung, đang gửi) nằm trong hook `src/hooks/use-auth-form.ts`, dùng chung cho hai màn. Hook nhận hàm gửi yêu cầu từ lớp mock và gọi `signIn()` khi kết quả thành công.

## 8. Chi tiết từng màn

Cả ba màn: nền `background`, status bar chữ sáng (`expo-status-bar`, `style="light"`), nội dung nằm trong `ScrollView` có `flexGrow: 1` để nút ghim đáy khi đủ chỗ và cuộn được khi màn thấp hoặc bàn phím mở. Field đang nhập phải luôn nằm trên bàn phím (`KeyboardAvoidingView` của React Native, không thêm thư viện).

### Chào mừng

- `AuthHeader` chiếm phần còn lại phía trên (`flex: 1`), không hiện logo trong header.
- Khối nội dung phía dưới, lề 24:
  1. Logo: biểu tượng cao 40 và chữ "ELCA" (màu `text`) "Connect" (màu `primary`).
  2. Tiêu đề: "Kết nối chăm sóc, gắn kết yêu thương".
  3. Mô tả: "Theo dõi sức khỏe, thuốc và cảnh báo của người thân ở một nơi."
  4. Cách 32, hàng căn phải: nhãn "Bắt đầu" và nút tròn 56 nền `primary` có mũi tên 24. Cả hàng là một vùng bấm.
- Light dùng biểu tượng màu `splash-icon.png`. Dark dùng biểu tượng một màu tô `primary`, vì phần navy của biểu tượng màu chìm vào nền tối.

### Đăng nhập

- `AuthHeader` cao 240, có logo.
- Tiêu đề "Đăng nhập" kéo lên 32 để nằm ở phần lõm bên trái của sóng. Dưới tiêu đề 6 là thanh gạch 36×4 bo 2 màu `primary`, rồi cách 20. Tiêu đề giới hạn `maxFontSizeMultiplier={1.3}` để không tràn sang vùng teal.
- Field "Email hoặc số điện thoại", icon `person`, placeholder "0901 234 567".
- Field "Mật khẩu", icon `lock`, có nút mắt.
- Link "Quên mật khẩu?" căn phải, vùng chạm cao 44.
- Phần ghim đáy: nút "Đăng nhập", cách 12 là nút Google, cách 16 là dòng "Chưa có tài khoản? **Đăng ký**".

### Đăng ký

- `AuthHeader` cao 160, có logo.
- Tiêu đề "Đăng ký" và thanh gạch như màn Đăng nhập.
- 4 field: "Họ và tên" (`person`, "Nguyễn Văn A"), "Email" (`mail`, "ten@email.com"), "Số điện thoại" (`call`, "0901 234 567"), "Mật khẩu" (`lock`, có nút mắt, gợi ý "Ít nhất 8 ký tự").
- Phần ghim đáy: nút "Tạo tài khoản", cách 16 là dòng "Đã có tài khoản? **Đăng nhập**".
- Không có nút Google ở màn này. Người dùng Google đi qua màn Đăng nhập.

### Thuộc tính bàn phím

| Field | Thuộc tính |
| --- | --- |
| Email hoặc số điện thoại | `autoCapitalize="none"`, `keyboardType="email-address"`, `autoComplete="username"`, `textContentType="username"` |
| Mật khẩu (đăng nhập) | `autoComplete="current-password"`, `textContentType="password"` |
| Họ và tên | `autoCapitalize="words"`, `autoComplete="name"`, `textContentType="name"` |
| Email | `autoCapitalize="none"`, `keyboardType="email-address"`, `autoComplete="email"` |
| Số điện thoại | `keyboardType="phone-pad"`, `autoComplete="tel"` |
| Mật khẩu (đăng ký) | `autoComplete="new-password"`, `textContentType="newPassword"` |

Phím Enter chuyển sang field kế tiếp. Ở field cuối, Enter gửi form.

## 9. Asset

| File | Nguồn | Dùng ở |
| --- | --- | --- |
| `assets/images/splash-icon.png` | đã có, nền trong suốt | Chào mừng (light): giữ màu gốc. Logo trên teal và Chào mừng (dark): tô một màu bằng `tintColor` của `expo-image` |
| `assets/images/google-g-light.png`, `@2x`, `@3x` | đã cắt từ bộ asset chính thức của Google, bản `Light`, `Show text=No, Shape=Square` | nút Google (light) |
| `assets/images/google-g-dark.png`, `@2x`, `@3x` | như trên, bản `Dark` | nút Google (dark) |

`tintColor` tô mọi điểm ảnh không trong suốt, nên biểu tượng màu trở thành hình một màu cùng dáng. Không cần file biểu tượng một màu riêng.

**Cách cắt chữ "G":** ô gốc 40×40, chữ "G" nằm đúng vùng 20×20 ở giữa (x, y từ 10 đến 30, nhân theo mật độ). Nền ảnh cắt là `#FFFFFF` (light) và `#131314` (dark), khớp với nền nút.

**Vì sao không dùng SVG của bộ asset:** chữ "G" mới dùng mask và bộ lọc làm mờ để tạo gradient; `react-native-svg` và bộ giải mã SVG trên iOS không dựng đúng các bộ lọc này.

**Vì sao không dùng bản "Show text=Yes":** chữ trong ảnh là tiếng Anh, không dịch được.

`elca-connect-logo.png` không dùng trong 3 màn này: chữ "ELCA" màu navy chìm trên nền teal và nền tối, và file có sẵn khẩu hiệu tiếng Anh.

**Đã dọn (2026-10-01):** 6 file chữ "G" đã cắt xong và thư mục `assets/images/signin-assets/` (132 file, 1.5MB) đã chuyển vào Thùng rác theo yêu cầu của người dùng.

## 10. Kiểm tra dữ liệu và trạng thái

Hàm kiểm tra là hàm thuần trong `src/utils/auth-validation.ts`.

| Field | Quy tắc | Thông báo lỗi |
| --- | --- | --- |
| Email hoặc số điện thoại | bắt buộc | "Nhập email hoặc số điện thoại" |
| | là email hợp lệ hoặc số điện thoại hợp lệ | "Email hoặc số điện thoại chưa đúng" |
| Mật khẩu (đăng nhập) | bắt buộc | "Nhập mật khẩu" |
| Họ và tên | ít nhất 2 ký tự sau khi bỏ khoảng trắng đầu cuối | "Nhập họ và tên" |
| Email | đúng dạng `a@b.c` | "Email chưa đúng định dạng" |
| Số điện thoại | sau khi bỏ dấu cách: 10 chữ số, bắt đầu bằng 0 | "Số điện thoại gồm 10 chữ số, bắt đầu bằng 0" |
| Mật khẩu (đăng ký) | ít nhất 8 ký tự | "Mật khẩu cần ít nhất 8 ký tự" |

- Kiểm tra khi bấm gửi. Sau lần gửi đầu, field đang lỗi được kiểm tra lại mỗi khi người dùng sửa.
- Khi có lỗi, con trỏ nhảy vào field lỗi đầu tiên, kể cả khi người dùng gửi bằng phím Enter ở field cuối. Bàn phím chỉ đóng khi form hợp lệ và đang được gửi.
- Lỗi luôn có chữ, không chỉ dựa vào màu.
- Đang gửi: nhãn nút đổi thành "Đang đăng nhập…" hoặc "Đang tạo tài khoản…", nút và các field bị khóa.
- Yêu cầu bị lỗi thì form mở khóa lại và hiện dòng lỗi chung, để người dùng thử lại được. Lớp mock hiện không bao giờ lỗi; quy tắc này dành cho lúc thay bằng API thật.

### Dữ liệu mock

Chưa có API. `src/services/auth.ts` đứng thay API và là nơi duy nhất màn hình gọi tới để đăng nhập, đăng ký.

- Ba hàm bất đồng bộ, mỗi hàm trả lời sau 800ms: `signIn(identifier, password)`, `signUp(values)`, `signInWithGoogle()`.
- Kết quả có dạng `{ ok: true }` hoặc `{ ok: false, field?, message }`. Khi có API thật, chỉ cần thay phần thân ba hàm này và giữ nguyên chữ ký, màn hình không phải sửa.
- Tài khoản nằm trong một mảng trong bộ nhớ, khởi tạo với một tài khoản mẫu:

  | Họ và tên | Email | Số điện thoại | Mật khẩu |
  | --- | --- | --- | --- |
  | Nguyễn Văn A | `demo@elca.vn` | `0901234567` | `elca1234` |

- Đăng nhập khớp theo email (không phân biệt hoa thường) hoặc số điện thoại (bỏ dấu cách), cùng với mật khẩu.
- Đăng ký thành công thì thêm tài khoản vào mảng, sau đó đăng nhập được bằng tài khoản đó cho đến khi tải lại app.
- `signInWithGoogle()` luôn thành công.

| Tình huống | Hiển thị | Thông báo |
| --- | --- | --- |
| Đăng nhập sai email, số điện thoại hoặc mật khẩu | dòng lỗi chung của form | "Email, số điện thoại hoặc mật khẩu chưa đúng" |
| Đăng ký với email đã có | lỗi dưới field Email | "Email này đã có tài khoản" |
| Đăng ký với số điện thoại đã có | lỗi dưới field Số điện thoại | "Số điện thoại này đã có tài khoản" |
| Yêu cầu bị lỗi (mất mạng, máy chủ không trả lời) | dòng lỗi chung của form | "Không kết nối được. Vui lòng thử lại." |

- Dòng lỗi chung nằm ngay trên nút chính, căn giữa, màu `error`, được trình đọc màn hình đọc lên khi xuất hiện. Nó biến mất khi người dùng sửa bất kỳ field nào hoặc gửi lại.
- Thông báo đăng nhập sai không nói rõ sai email hay sai mật khẩu, để không lộ tài khoản nào đang tồn tại.
- Mật khẩu mẫu là dữ liệu giả để chạy thử, không phải thông tin thật. Khi có API thật, xóa mảng tài khoản khỏi mã nguồn.

## 11. Khả năng tiếp cận

- Mỗi `TextInput` có `accessibilityLabel` trùng nhãn field. Lỗi được đọc lên khi xuất hiện (`accessibilityLiveRegion="polite"` trên Android, `role="alert"`).
- Nút mắt có nhãn "Hiện mật khẩu" hoặc "Ẩn mật khẩu".
- Mọi vùng bấm cao ít nhất 44. Nút chính và nút tròn cao 52 và 56.
- Không tắt phóng chữ của hệ thống, trừ giới hạn 1.3 cho tiêu đề trên sóng.
- Tương phản chữ và viền input đạt WCAG AA ở cả hai theme.

## 12. Thư viện thêm mới

Cài bằng `npx expo install`:

- `react-native-svg`: sóng và họa tiết. Có sẵn trong Expo Go, chạy trên web.
- `@expo-google-fonts/lexend`: font. `expo-font` đã có trong repo.

Không thêm thư viện nào khác.

## 13. Kiểm thử

- Repo không có test runner và spec này không thêm Jest.
- `scripts/check-auth-validation.mjs`: một file `assert` cho các quy tắc ở mục 10, chạy bằng `node scripts/check-auth-validation.mjs` (Node 24 import thẳng được file TypeScript).
- `scripts/check-auth-mock.mjs`: một file `assert` cho phần khớp tài khoản và đăng ký trùng của lớp mock.
- `npx expo lint` và `npx tsc --noEmit` phải sạch.
- Playwright CLI trên bản web, rộng 390px, light và dark: chụp 3 màn, thử gửi form rỗng, gửi form hợp lệ, chuyển qua lại Đăng nhập và Đăng ký, kiểm tra cổng mở sang tab app.
- Hành vi bàn phím, vùng an toàn và status bar phải kiểm tra trên máy thật hoặc trình giả lập, bản web không thể hiện được.

## 14. Đồng bộ Stitch

Sau khi 3 màn chạy đúng, tạo lại 3 màn tương ứng trong dự án Stitch "Hệ thống ELCA" với design system `assets/5b1af7239e13494188b2297d98189d6e`, để Stitch tiếp tục là nguồn tham chiếu. Stitch sinh từ mô tả nên có thể không tái hiện đúng đường sóng và họa tiết; khi lệch nhau thì spec này là chuẩn cho 3 màn auth.

## 15. File thay đổi

**Thêm:** `src/app/(auth)/welcome.tsx`, `sign-in.tsx`, `sign-up.tsx`, `src/app/(app)/_layout.tsx`, `src/components/auth-header.tsx`, `auth-form.tsx`, `text-field.tsx`, `button.tsx`, `google-button.tsx`, `icon.tsx`, `src/hooks/use-session.tsx`, `use-auth-form.ts`, `src/utils/auth-validation.ts`, `src/services/auth.ts`, `scripts/check-auth-validation.mjs`, `scripts/check-auth-mock.mjs`, 6 file ảnh chữ "G" ở mục 9 (đã có).

**Sửa:** `src/app/_layout.tsx`, `src/constants/theme.ts`, `src/components/themed-text.tsx`, `package.json`.

**Chuyển:** `src/app/index.tsx` và `src/app/explore.tsx` vào `src/app/(app)/`.
