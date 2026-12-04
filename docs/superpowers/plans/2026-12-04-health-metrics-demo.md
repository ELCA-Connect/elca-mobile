# Kế hoạch triển khai chỉ số sức khỏe mô phỏng trên mobile

> Bản mobile hiện tập trung vào số đo mới nhất. Phần lịch sử đã được bỏ theo yêu cầu review. Thiết kế vòng theo màu và hiệu ứng vẽ nét được mô tả trong [ghi chú Trang chủ](../../design/README.md#trang-chủ-home). Tài liệu bên dưới ghi lại phạm vi của đợt triển khai trước đó.

**Mục tiêu.** Khi người nhà mở Trang chủ, simulator tự sinh số đo mới cho cả bốn chỉ số. Chạm vào vòng để xem lịch sử tiếp tục cập nhật. Lần review đầu trên Android cần thể hiện được một lần đổi số trên vòng, một lần có điểm mới khi đang xem biểu đồ và thao tác quay lại.

**Thiết kế tham chiếu.** [Trang chủ và dữ liệu mẫu](../../design/artboards/Home.dc.html), [quy ước thiết kế](../../design/README.md), [mẫu cảnh báo té ngã](../../design/artboards/FallAlert.dc.html). Bố cục và nội dung đã được duyệt. Chuyển động dưới đây là đề xuất để thử trên máy. Prototype hiện dùng cùng hiệu ứng mờ dần và dịch lên 8 px cho cả vòng chỉ số, hộp thoại và biểu đồ.

## Quyết định đã chốt

| Chỉ số | Mốc tham chiếu cho bộ sinh | Nhãn trước giờ đo | Các kỳ trên biểu đồ, theo thứ tự |
|---|---|---|---|
| Nhịp tim | 76 bpm | Vòng đeo | 24 giờ, 7 ngày, 30 ngày |
| SpO₂ | 98% | Vòng đeo | 24 giờ, 7 ngày, 30 ngày |
| Huyết áp | 120/80 mmHg | Cập nhật | 7 ngày, 30 ngày, 90 ngày |
| Đường huyết | 104 mg/dL | Cập nhật | 7 ngày, 30 ngày, 90 ngày |

Giữ lưới 2×2 dưới bộ chọn người thân, nhãn **Dữ liệu mô phỏng**, icon tương ứng ở vòng và tiêu đề lịch sử, danh sách các lần đo. Huyết áp có hai đường tâm thu và tâm trương, phân biệt bằng màu, kiểu nét và chú giải. Vòng là hình chứa số đo, không biểu diễn phần trăm mục tiêu hay kết luận lâm sàng.

**Giả định cho bản demo.** Dùng app đã đăng nhập và hồ sơ đang chọn trong `ElderTab`. Đề xuất bật bằng `EXPO_PUBLIC_HEALTH_DEMO=true` ở bản trình diễn, mặc định tắt. Bộ mẫu chạy cục bộ, có thể trình diễn lại với cùng kết quả. Đăng nhập và tải danh sách người thân vẫn cần backend. Phần cảnh báo té ngã được xếp sau luồng chỉ số.

## Cách simulator chạy

- **Nhịp trình diễn đề xuất:** nhịp tim mỗi 3 giây, SpO₂ mỗi 5 giây, huyết áp mỗi 15 giây, đường huyết mỗi 30 giây. Đây là tốc độ dành cho buổi demo. Hiển thị giờ địa phương của mẫu mới nhất theo HH:mm:ss. Hai giá trị huyết áp dùng chung một lần đo.
- **Diễn biến:** dùng hàm thuần theo mã hồ sơ, loại chỉ số và thời điểm lấy mẫu. Kết hợp hai dao động chậm có độ lệch pha riêng, làm tròn theo đơn vị rồi giới hạn biên độ của kịch bản quanh mốc tham chiếu. Cho phép các mẫu liên tiếp bằng nhau, đặc biệt với SpO₂. Chọn biên độ nhỏ và kiểm bằng đồng hồ giả để thấy cả đoạn tăng, giảm và ổn định. Các biên độ phục vụ mô phỏng. Số sinh ra không kích hoạt cảnh báo té ngã.
- **Lịch sử và bộ nhớ:** dùng cùng hàm sinh để dựng cả lịch sử trước lúc mở app. Mỗi kỳ lấy tối đa 120 lần đo đại diện trải đều theo thời gian, căn về thời điểm đo hợp lệ, bỏ trùng và luôn giữ mẫu cuối. Danh sách ghi rõ đây là các lần đo mẫu. Khi có lượt mới của chỉ số đang mở, số trên vòng, tiêu đề, điểm cuối và dòng mới nhất lấy từ cùng một snapshot. Dùng phần tử có kích thước cố định cho số để các chữ số đổi không làm xô bố cục.
- **Vòng đời:** chỉ dùng một bộ hẹn giờ cho lưới và modal, hẹn tới lần đo kế tiếp. Khi tab mất focus hoặc app vào nền, dừng timer. Khi quay lại, tính trực tiếp tại giờ hiện tại, không chạy bù từng tick. Đổi hồ sơ thì đổi seed, đăng xuất thì dọn subscription. Khi cờ tắt hoặc chưa có hồ sơ, timer không chạy.

## Bản đồ file

| File | Trách nhiệm |
|---|---|
| `src/app/(app)/(tabs)/index.tsx`, `src/components/elder-tab.tsx` | Gắn khối demo trước phần thuốc trong cùng vùng cuộn. Dùng vòng đời theo hồ sơ sẵn có của ElderTab. |
| `src/constants/env.ts`, `.env.example` | Cờ bật demo tùy chọn. |
| `src/utils/health-metrics.ts` (mới), `scripts/check-health-metrics.mjs` (mới), `package.json` | Bộ sinh theo thời điểm, lịch lấy mẫu từng chỉ số, truy vấn lịch sử có giới hạn, kiểm tra bằng Node với đồng hồ giả. |
| `src/hooks/use-health-simulator.ts` (mới) | Chủ sở hữu timer duy nhất cho Home. Cấp snapshot cho cả lưới và lịch sử. |
| `src/components/health-metrics.tsx`, `src/components/health-metric-history.tsx` (mới) | Lưới vòng và lựa chọn hiện tại. Modal lịch sử chứa nhóm chọn kỳ, biểu đồ SVG và danh sách. |
| `src/constants/theme.ts`, `src/components/icon.tsx`, `src/components/segmented-control.tsx` | Token màu, kích thước, motion. Tái sử dụng Icon và SegmentedControl. |
| `scripts/icon-paths.mjs`, `src/components/icon-paths.ts`, `scripts/check-icons.mjs` | Bổ sung glyph Tabler còn thiếu qua generator. |
| `docs/design/README.md` | Ghi thông số motion đã duyệt trên thiết bị và cách bật bản demo. |

## Motion đề xuất để review

| Thao tác | Diễn biến | Tiêu chí khi xem trên điện thoại |
|---|---|---|
| Vào Trang chủ | Giá trị và nhãn nằm sẵn ở vị trí cuối. Viền vòng hiện từ mờ đến rõ, scale 0,94 → 1 trong 180 ms, mỗi vòng bắt đầu cách nhau 25 ms theo thứ tự đọc. | Trong khoảng 255 ms cả lưới ổn định. Có thể đọc và bấm ngay từ đầu. Tải lại thuốc, cuộn hoặc đóng lịch sử không phát lại. |
| Bấm một vòng | Vòng thu còn 0,97 khi nhấn, trả về 1 khi nhả hoặc hủy. Chạm hợp lệ mở modal ngay. Icon của vòng xuất hiện cạnh tên chỉ số. | Phản hồi ngay dưới ngón tay. Kéo để cuộn qua vòng không mở modal. |
| Mở lịch sử | Lớp nền mờ dần trong 150 ms, khung xuất hiện từ scale 0,98 → 1 trong 180 ms. Trục, đơn vị, chú giải đứng yên. Chỉ vùng nét dữ liệu được hé từ trái sang phải trong 240 ms. | Người xem nhận ra chỉ số đã chọn trước khi theo dõi nét vẽ. Hai đường huyết áp xuất hiện đồng thời, các số đo giữ đúng giá trị mẫu trong mọi khung hình. |
| Đổi kỳ | Dùng chuyển động của SegmentedControl. Trục thời gian và các nhãn cập nhật cùng bộ dữ liệu mới. Nét mới hiện dần trong 150 ms. | Khung biểu đồ giữ nguyên vị trí và chiều cao. Bấm liên tiếp ba kỳ thì lần cuối quyết định biểu đồ, chú giải và danh sách đọc được. |
| Có số đo mới | Cập nhật số, giờ và nét biểu đồ tại chỗ. Giữ focus, kỳ đang chọn và trạng thái mở của danh sách. | Không phát lại hiệu ứng vào màn hoặc vẽ lại từ trái sang phải mỗi lần có mẫu. TalkBack đọc số hiện tại khi người dùng chọn chỉ số, không thông báo tự động từng tick. |
| Đóng hoặc Android Back | Thu nhẹ khung và làm mờ lớp nền trong 140 ms. Trả focus về đúng vòng vừa bấm. | Giữ vị trí cuộn. Bấm Back trong lúc mở vẫn đóng được bằng một lần bấm. |

Khi bật giảm chuyển động, hiển thị ngay trạng thái cuối, kể cả nét thứ hai của huyết áp. Dùng Reanimated 4, Worklets và react-native-svg đã cài. Dùng transform và opacity của phần tử, hoặc mặt nạ SVG cho vùng nét. Không đếm số từ 0, pulse liên tục hay kích hoạt cập nhật React mỗi khung hình.

## Task 1 — Bộ sinh số đo và vòng đời simulator

- [x] Đọc `AGENTS.md`, toàn bộ plan và các file trong bảng. Đối chiếu Expo SDK 58, AppState, Reanimated và SVG với tài liệu.
- [x] Viết `check:health-metrics` trước. Với đồng hồ giả, kiểm ngay trước và tại ranh giới mỗi chu kỳ, giá trị lặp lại với cùng seed và thời điểm, hồ sơ có chuỗi riêng. Trong 2 phút demo, cả bốn chỉ số có thay đổi. Kiểm bước nhịp tim ≤ 3 bpm, SpO₂ ≤ 1 điểm %, mỗi số huyết áp và đường huyết ≤ 3 đơn vị. Tâm thu luôn lớn hơn tâm trương. Lần chạy đầu fail vì thiếu module.
- [x] Tạo `readingAt(elderId, metricId, nowMs)` và `historyAt(elderId, metricId, period, nowMs)`. Kiểm đủ 12 tổ hợp kỳ, qua nửa đêm, nhảy đồng hồ 90 ngày, tối đa 120 điểm và mẫu cuối khớp số mới nhất.
- [x] Tạo hook dùng một timer. Dùng đồng hồ giả kiểm dừng khi vào nền, khi mất focus hoặc unmount, lấy lại giờ hiện tại khi quay lại và không nhân đôi timer. Kiểm luồng thực từ Home qua modal trong Task 2 khi có UI.
- [x] Thêm cờ trong env và ví dụ cấu hình. Dữ liệu sinh cục bộ. Task 2 gắn hook trong phần có hồ sơ của ElderTab để dùng trạng thái tải, lỗi/thử lại và chưa có người thân hiện có.

**Kiểm tra** — chạy `npm run check:health-metrics` đỏ rồi xanh, `npx tsc --noEmit`. Commit gợi ý `feat(home): add demo health metric readings`.

## Task 2 — Làm trọn luồng nhịp tim để duyệt motion trước

- [x] Trong bản demo, gắn một vòng nhịp tim ở đúng ô đầu của lưới. Dùng token trong theme, ThemedText, Icon `monitor-heart` và Modal native chứa khung lịch sử. Chỉ mở một modal khi bấm nhanh nhiều lần. Cả OWNER, EDITOR và VIEWER đều xem được.
- [x] Dựng đủ vòng → lịch sử → đổi kỳ → đóng cho nhịp tim. Mở ở kỳ 24 giờ. Dùng một nguồn dữ liệu cho đường vẽ, giá trị, đơn vị và danh sách. Thực hiện các chuyển động trong bảng bằng token dùng chung cho bốn chỉ số. Đóng bằng nút, Android Back hoặc đổi người thân đều dọn trạng thái và animation đang chạy.
- [ ] Trên Android development build đã đăng nhập, quay luồng ở tốc độ thật. Để vòng nhịp tim chạy ít nhất ba lượt, mở lịch sử qua hai lượt đo rồi đóng. Đối chiếu giá trị và giờ mới nhất ở cùng thời điểm. Thử kéo để cuộn, đổi kỳ nhanh và Back giữa chuyển cảnh. Bật giảm chuyển động, khởi động lại app và xác nhận số vẫn cập nhật khi hiệu ứng đã tắt.

**Điểm duyệt** — xem bản quay để quyết định nhịp vào, phản hồi chạm và tốc độ vẽ nét trước khi áp dụng cho ba chỉ số còn lại. **Kiểm tra** — lint, typecheck, `check:home`, `check:health-metrics` và thao tác trên máy. Commit gợi ý `feat(home): add interactive heart rate history to the demo`.

Metro đã đóng gói Android và mở app đến màn đăng nhập. Lint, typecheck, `check:home` và `check:health-metrics` đạt. Bản quay motion cần phiên Keycloak có hồ sơ người thân.

## Task 3 — Hoàn thiện bốn chỉ số

- [x] Điền ba ô còn lại, áp dụng thông số motion trong bảng. Chọn glyph Tabler, dùng cùng glyph ở vòng và tiêu đề. Thêm ba glyph bằng generator và dùng icon `close` có sẵn cho nút đóng.
- [x] Chuyển metric và kỳ theo bảng. Mỗi lần mở đặt lại đúng kỳ mặc định. Huyết áp dùng chung trục và thời điểm cho hai đường, giữ nét đứt trong lúc vẽ. Gắn nhãn đọc riêng tâm thu và tâm trương.
- [ ] Kiểm tra cỡ 390 px, cỡ chữ hệ thống lớn, light/dark, vùng chạm ≥ 44 px và giảm chuyển động. Thử cả bốn chỉ số, cả 12 tổ hợp kỳ, đổi người thân và quay về tab khi phần thuốc tải lại. Khi cờ tắt, Home dùng dữ liệu và lối điều hướng hiện có.
- [x] Lint, typecheck, toàn bộ 15 script kiểm tra và Expo export Android đạt. Bundle xuất ra có biểu đồ, dữ liệu mẫu và icon mới. Thông số motion triển khai được ghi trong ghi chú thiết kế.

**Nghiệm thu** — chạy demo trên Android ít nhất 2 phút để thấy cả bốn chỉ số đổi theo nhịp riêng. Đổi kỳ đúng lúc có mẫu mới, đưa app vào nền rồi quay lại, chuyển hồ sơ A → B → A. Đối chiếu vòng với lịch sử cùng thời điểm, kiểm cả hai số huyết áp và bảo đảm nhịp cập nhật không tăng gấp đôi. Commit gợi ý `feat(home): complete the four health metric demo flows`.

Emulator Pixel 8 mở app đến màn đăng nhập. Kiểm bố cục, TalkBack, giảm chuyển động và quay clip cần phiên Keycloak có hồ sơ.

## Tiếp theo — Cảnh báo té ngã

Kịch bản đề xuất cho đợt sau là chủ động kích hoạt một sự kiện mẫu → nhận banner → mở FallAlert → xác nhận đã xem → mở lại từ hộp thư. Dùng [artboard FallAlert](../../design/artboards/FallAlert.dc.html) và đối chiếu [Task 10 của kế hoạch thông báo](2026-11-02-ui-redesign.md). Khi lập task này, cần chốt chỗ đặt thao tác kích hoạt và thời điểm đánh dấu đã đọc. Với sự kiện mô phỏng, nút liên hệ mô phỏng phản hồi tại máy và trạng thái đọc chỉ thuộc phiên demo.

## Việc cần hỏi backend

- Với chỉ số thật, cần contract về loại phép đo, đơn vị, timestamp/múi giờ, nguồn đo và quy tắc lấy lịch sử theo kỳ.
- Với té ngã thật, cần payload FALL_ALERT mẫu, quy tắc phân biệt với SOS, và xác nhận lúc ghi nhận đã đọc. Các câu hỏi này không chặn Task 1–3.

Khi triển khai, làm từng task theo thứ tự, đánh dấu bước đã xong và báo kết quả theo AGENTS.md. Commit theo từng task khi người dùng yêu cầu.
