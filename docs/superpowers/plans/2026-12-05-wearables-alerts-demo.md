# Wearables, alerts and health demo implementation plan

**Mục tiêu.** Trình diễn 13 thao tác Frontend trong luồng đăng nhập hiện tại, dùng hồ sơ đang chọn và dữ liệu mô phỏng cục bộ. Bật `EXPO_PUBLIC_HEALTH_DEMO=true` trước khi khởi động Metro. Dữ liệu vòng tay và cảnh báo được giữ trong phiên đăng nhập và khởi tạo lại khi mở mới ứng dụng.

**Thiết kế.** Trang chủ đưa người dùng vào hai danh sách **Vòng tay** và **Cảnh báo thiết bị**, ngay dưới các vòng **Chỉ số sức khỏe**. Danh sách và form dùng bố cục thẻ của ứng dụng. Chi tiết cảnh báo dựa trên [FallAlert](../../design/artboards/FallAlert.dc.html), với các nút phù hợp quy trình trong bảng yêu cầu. Lịch sử mở trong hộp thoại trên [Trang chủ](../../design/artboards/Home.dc.html), dùng cùng số đo với các vòng. Mọi dữ liệu trong luồng được ghi rõ là mô phỏng.

**Quy tắc demo.** OWNER và EDITOR có quyền thay đổi. VIEWER được xem danh sách, chi tiết và lịch sử. Mã vòng tay chỉ gồm chữ cái ASCII, chữ số và dấu gạch ngang, được chuẩn hóa và duy nhất trong hồ sơ. Cấp token mới thay token hiện tại. Thu hồi hủy token và khóa các thao tác về sau. Cảnh báo mới có thể được tiếp nhận hoặc đánh dấu nhầm. Cảnh báo đã tiếp nhận có thể được xử lý hoặc đánh dấu nhầm. Hai trạng thái cuối giữ lại trong danh sách.

## Bản đồ file

| File | Trách nhiệm |
|---|---|
| `src/utils/wearable-demo.ts`, `scripts/check-wearable-demo.mjs`, `package.json` | Dữ liệu mẫu, kiểm tra form và quy tắc chuyển trạng thái theo hồ sơ. |
| `src/components/wearable-demo.tsx`, `src/app/(app)/_layout.tsx` | Phạm vi phiên đăng nhập, kiểm tra hồ sơ và cấu hình title/guard. |
| `src/app/(app)/elder/[id]/wearables/{index,new,device/[deviceId]}.tsx` | Danh sách, form tên và mã, chi tiết và các xác nhận. |
| `src/app/(app)/elder/[id]/device-alerts/{index,[alertId]}.tsx` | Danh sách SOS/té ngã, chi tiết, trạng thái xử lý. |
| `src/app/(app)/(tabs)/index.tsx`, `src/components/health-metrics.tsx`, `src/components/health-metric-history.tsx` | Điểm vào trên Trang chủ và lịch sử theo chỉ số. |
| `src/utils/health-metrics.ts`, `scripts/check-health-metrics.mjs`, `src/constants/theme.ts` | Lấy mẫu lịch sử từ simulator hiện có, kiểm tra đồng nhất và token biểu đồ. |

## Các bước

- [x] Viết kiểm tra thất bại cho mã trùng, thay token, thu hồi, chuyển trạng thái cảnh báo, tách hồ sơ và dữ liệu lịch sử trùng số đo mới nhất.
- [ ] Cài đặt trạng thái mô phỏng và đưa các màn vòng tay vào signed-in stack. Cả danh sách lẫn chi tiết phải phản ánh thao tác ngay.
- [ ] Bổ sung hai màn cảnh báo và dùng cùng trạng thái trên danh sách lẫn chi tiết.
- [ ] Gắn hai lối vào ở Trang chủ và mở lịch sử từ mỗi vòng. Chọn kỳ theo artboard, có hai đường cho huyết áp.
- [ ] Chạy kiểm tra mới, toàn bộ `check:*`, lint, typecheck và Android export. Kiểm tra trên Android nếu có development build và phiên đã đăng nhập.

## Kịch bản trình diễn

1. Đăng nhập như bình thường, chọn hồ sơ có quyền chỉnh sửa rồi mở **Trang chủ**.
2. Vào **Vòng tay** → **Đăng ký vòng tay**. Nhập `Vòng tay của bà` và `ELCA-101`. Lưu và đối chiếu token trên màn chi tiết. Cấp token mới, tạm ngừng rồi thu hồi. Quay lại danh sách để xem trạng thái.
3. Vào **Cảnh báo thiết bị**. Tiếp nhận rồi xử lý SOS. Đánh dấu cảnh báo té ngã là cảnh báo nhầm. Quay lại danh sách để xem hai kết quả.
4. Chạm một vòng sức khỏe trên **Trang chủ**, đổi kỳ và mở các lần đo mẫu. Dùng huyết áp để thấy hai đường tâm thu và tâm trương.

## Việc cần hỏi backend

- Hợp đồng thật cho đăng ký, cấp lại token, tạm ngừng/thu hồi thiết bị, quyền thay đổi và quy trình xử lý SOS/té ngã.
- Hợp đồng thật cho loại phép đo, đơn vị, múi giờ và lịch sử theo kỳ.
