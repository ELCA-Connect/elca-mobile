# E5 Theo dõi uống thuốc: spec

Lập ngày 25/10/2026. Kế hoạch thực thi: `docs/superpowers/plans/2026-10-25-medication-intakes.md`.

## Mục tiêu

Người thân mở tab Lịch trình là thấy ngay hôm nay người lớn tuổi phải uống những liều nào, liều nào đã uống, bị lỡ hay bỏ qua, ai ghi nhận; và ghi "Đã uống" / "Bỏ qua" ngay trên từng liều. Chi tiết thuốc hiện lịch sử uống có tên người ghi nhận.

## Phạm vi

| Task | Nội dung | Màn |
|---|---|---|
| T-050 | Liều hôm nay của mọi thuốc ACTIVE, sắp theo giờ; thẻ cảnh báo khi có MISSED | Lịch trình: Thuốc |
| T-051 | Đã uống (PENDING) và Đã uống muộn (MISSED) | Lịch trình: Thuốc |
| T-052 | Bỏ qua liều kèm ghi chú tùy chọn (tối đa 1000 ký tự) | Lịch trình: Thuốc |
| T-053 | Lịch sử uống của một thuốc: ngày giờ, trạng thái, giờ uống thật, người xác nhận | Chi tiết thuốc |
| T-054 | Người xác nhận (tên thành viên) và nguồn (vòng tay, hệ thống) | Lịch trình, Chi tiết thuốc |

**Ngoài phạm vi:** Trang chủ (T-090, E9; sẽ dùng lại phần "liều hôm nay"), báo cáo tuân thủ và dòng "7 ngày: x/y liều" (T-100, E10), push nhắc thuốc (E8), hoàn tác một lần ghi nhận (không có API).

## Nguồn

- Artboard `docs/design/artboards/Schedule.dc.html` (khối cảnh báo, "Hôm nay", `DoseRow`), `MedicationDetail.dc.html` (lịch sử uống).
- `docs/design/README.md` mục "Lịch trình: Thuốc", "Trạng thái chung", "Trợ năng".
- BR-25 (mỗi liều được xác nhận đã uống hoặc bỏ qua, ghi người và nguồn), BR-26 (liều quá giờ chuyển MISSED), BR-21 (VIEWER chỉ xem).
- Swagger snapshot `docs/design/api/openapi-2026-10-30.json`: `MedicationIntakeResponse`, `MedicationMarkTakenRequest` (`takenAt?`, `notes?`), `MedicationSkipIntakeRequest` (`notes?`). Cả taken và skip yêu cầu JSON requestBody; các field trong body là tùy chọn. Kết quả backend thật ghi ở Task 0 của plan ngày 30/10.

## Ràng buộc từ backend

- **Chưa có BE-01.** `GET /medication-intakes` bắt buộc `medicationId`, không lọc được theo ngày; chỉ có `status`, `page`, `size`, `sort`.
- Vì vậy "liều hôm nay" = với **mỗi** thuốc ACTIVE, đọc các trang `sort=scheduledAt,desc` (đã xác nhận ở E4 là backend nhận sort này) cho tới khi trang chạm qua nửa đêm đầu ngày, rồi giữ các liều trong ngày. Tối đa 5 trang × 20 liều mỗi thuốc. Vượt giới hạn thì báo lỗi rõ thay vì hiện thiếu liều.
- Task 0 ngày 30/10: ngay sau tạo lịch chưa có liều; khoảng một phút sau thấy hai liều hôm nay và một liều ngày mai. Chưa xác minh được khoảng sinh liều tối đa hay ngưỡng chuyển MISSED; liều quá một giờ vẫn PENDING trong khoảng quan sát. App dùng trạng thái backend, không tự chuyển MISSED theo giờ máy. Đây là quan sát Task 0 ban đầu. Đo bổ sung vòng Task 4/6 ngày 30/10 thấy MISSED thật/source SYSTEM, nhưng cả taken và skip đều trả 409 `MEDICATION_INTAKE_NOT_PENDING`, không đổi MISSED. BE-10 yêu cầu hỗ trợ/làm rõ ghi nhận MISSED và mã lỗi phân biệt với ghi trùng; T-051/T-052 Chờ backend, không coi tiêu chí MISSED đã đạt.
- Ghi taken lại hoặc skip trên TAKEN trả 409 `MEDICATION_INTAKE_NOT_PENDING`. Taken không body trả 400 `MALFORMED_JSON`, gửi `{}` thành công.
- PENDING taken `{}` và skip có/không ghi chú đã được kiểm thử backend thật, đều 200. Cùng mã 409 `MEDICATION_INTAKE_NOT_PENDING` hiện còn dùng cho MISSED bị từ chối, nên không chứng minh liều đã được ai khác ghi; frontend dùng nguyên câu kiểm tra thông tin có sẵn của app và đọc lại, không suy ra tác nhân hay đọc thành công.
- Không có API hoàn tác Đã uống / Bỏ qua.

## Hành vi

### Tab Lịch trình, segment Thuốc

Thứ tự từ trên xuống (như artboard):

1. **Thẻ cảnh báo** (chỉ khi hôm nay có MISSED): nền `warningSoft`, viền `warning`, icon cảnh báo `warningStrong`. Tiêu đề "n liều bị lỡ hôm nay", dòng dưới "Vitamin tổng hợp lúc 12:30 chưa được xác nhận." (nhiều liều: "A lúc 07:00, B lúc 12:00 và C lúc 20:00 …"). Không dùng màu `emergency`.
2. **Hôm nay**: tiêu đề `cardTitle`, mỗi liều một `DoseRow`, sắp theo `scheduledAt`.
   - Dòng phụ (`detail`): TAKEN "Uống lúc 07:12 • Nguyễn Văn Nam"; SKIPPED "Nguyễn Văn Nam • ghi chú"; PENDING và MISSED: `instructions` của thuốc.
   - Nút: PENDING "Đã uống" + "Bỏ qua"; MISSED "Đã uống muộn" + "Bỏ qua"; TAKEN, SKIPPED không có nút. VIEWER không thấy nút nào.
   - Không có liều: caption "Hôm nay không có liều nào."
   - Lỗi tải liều (kể cả của một thuốc): `ErrorNotice` "Không tải được liều hôm nay." + Thử lại; danh sách thuốc bên dưới vẫn hiện.
   - Đang tải lần đầu: skeleton (đang có của "Thuốc đang dùng").
3. **Thuốc đang dùng** như E4.

Khối 1–2 ẩn hẳn khi người thân chưa có thuốc ACTIVE (lúc đó hiện `EmptyState` của E4).

### Ghi nhận

- **Đã uống / Đã uống muộn:** một chạm, gọi `markIntakeTaken(id)` để gửi `POST /medication-intakes/{id}/taken` với JSON `{}` (không gửi `takenAt`/`notes`, backend tự lấy giờ hiện tại). Trong lúc gửi, hai nút của liều đó bị khóa (`DoseRow busy`); chặn đồng bộ gửi lặp cùng id, các liều khác có busy riêng. Thành công: thay liều đó bằng response, không tải lại cả danh sách. Nếu một lần đọc cũ đang chạy, phủ response mutation thành công trong chính lần đọc đó; lần đọc sau vẫn có thể cập nhật trạng thái mới từ backend. Đây là điều chỉnh concurrency đã duyệt khi triển khai Task 4.
- **Bỏ qua:** mở hộp thoại trong app (`ConfirmDialog` có thêm ô ghi chú): tiêu đề "Bỏ qua liều 12:30?", câu "Vitamin tổng hợp sẽ được ghi là bỏ qua.", ô "Ghi chú (không bắt buộc)" nhiều dòng, tối đa 1000 ký tự, nút "Bỏ qua liều" (màu chính, không phải đỏ) và "Hủy". Ghi chú rỗng thì không gửi field `notes`.
- **Không ghi nhận được với mã `MEDICATION_INTAKE_NOT_PENDING`** (`ApiError.code`, đã đo HTTP 409): hiện nguyên câu có sẵn của app "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại." và đọc lại danh sách. Không suy ra tác nhân hay khẳng định đọc lại đã xong; nếu GET lỗi vẫn dùng `ErrorNotice`/Thử lại. Không nhận diện chỉ bằng HTTP status; 400 `MALFORMED_JSON` và các lỗi khác dùng `errorMessage()`.
- Lỗi khác: câu của `errorMessage()` phía trên danh sách liều (Đã uống) hoặc trong hộp thoại (Bỏ qua).

### Chi tiết thuốc, Lịch sử uống

Giữ như E4 (phân trang 10, "Xem thêm"), dòng phụ dùng chung quy tắc với tab: TAKEN có tên người xác nhận, SKIPPED có người + ghi chú, PENDING "Chưa đến giờ". Không làm màn chi tiết một liều: danh sách đã có đủ field (`GET /medication-intakes/{id}` không dùng).

### Người xác nhận

- `resolutionSource` DEVICE → "Vòng tay", SYSTEM → "Hệ thống".
- Ngược lại `resolvedByUserId` đổi thành tên thành viên (`displayName`, họ trước) từ `GET /elder-profiles/{id}/members`, gồm cả thành viên đã bị thu hồi. Không tìm thấy → "Thành viên khác". Đọc thành viên lỗi thì dùng cùng nhãn dự phòng khi có `resolvedByUserId`, không báo lỗi tải tên; DEVICE/SYSTEM vẫn hiện nguồn.

### Ngày

"Hôm nay" là nửa đêm tới nửa đêm theo giờ của máy. Người dùng ở Việt Nam, lịch uống đặt theo `Asia/Ho_Chi_Minh`, nên hai cái trùng nhau. Đọc lại khi tab được focus và khi app trở về active trong lúc tab được chọn. Timer tới nửa đêm địa phương cập nhật cả khi tab vẫn focus. Header dùng cùng ngày với biên lọc liều; khi đổi ngày, remount khối thuốc để bỏ liều và dialog của ngày cũ trước fetch mới. Cùng ngày giữ busy/overlay mutation khi đọc lại. Listener/timer được dọn khi mất focus; không suy ra MISSED từ đồng hồ.

## Quyết định

1. "Đã uống" không có ô ghi chú (artboard ghi nhận một chạm; tiêu chí T-051 "ghi chú tùy chọn" coi như đáp ứng ở API, chưa có UI). Muốn có ghi chú thì dùng lại hộp thoại của Bỏ qua.
2. "Đã uống muộn" lấy giờ hiện tại, không cho chọn giờ uống thật.
3. Phần đọc liều nằm ngay trong `schedule.tsx`. Trang chủ (E9) sẽ tách ra hook khi cần dùng lần thứ hai.
4. Khi có BE-01, thay vòng lặp trang bằng một lời gọi theo người thân và ngày; các hàm còn lại giữ nguyên.
5. Phạm vi MISSED là hành vi yêu cầu, hiện bị backend chặn BE-10; giữ nút frontend theo thiết kế đã duyệt và ghi rõ trạng thái Chờ backend, không giả lập thành công hay đổi MISSED theo giờ máy.

## Trợ năng

- Nút trong `DoseRow` đọc kèm tên thuốc và giờ: "Đã uống Amlodipine lúc 20:00", "Bỏ qua Amlodipine lúc 20:00" (thêm `accessibilityLabel` cho `Button`).
- Thẻ cảnh báo là một khối `accessible` đọc tiêu đề + câu.
- Hộp thoại Bỏ qua: tiêu đề là `header`, ô ghi chú có nhãn. Dialog giới hạn theo chiều cao khả dụng, nội dung và nút cuộn được khi có tên thuốc 200 ký tự/lỗi; `KeyboardAvoidingView` tránh bàn phím, `keyboardShouldPersistTaps="handled"` giữ nút bấm được khi nhập. Busy không hủy được; mặc định danger và skip primary giữ nguyên. Fade tắt dưới reduce motion theo `useReducedMotion()` như Skeleton.

## Kiểm thử

- Check thuần `scripts/check-intakes.mjs` (`npm run check:intakes`): đọc trang tới hết hôm nay, bỏ CANCELLED, lỗi khi vượt giới hạn trang, người xác nhận, dòng phụ, thẻ cảnh báo, ghi chú.
- Playwright web 390 px, light và dark, trên backend thật: tab có liều hôm nay, Đã uống, Đã uống muộn, Bỏ qua có và không có ghi chú, lịch sử ở chi tiết có tên người ghi. Tài khoản VIEWER nếu có.
- Không kiểm tra được trên web: native, vòng tay (DEVICE).

## Trạng thái thực thi 30/10/2026

Task 1–5 đã có code. Backend/web thật xác nhận khối hôm nay/cảnh báo ở 390 px light/dark và các thao tác PENDING; MISSED taken/skip thất bại 409 (BE-10). T-050/T-053/T-054 Xong theo code; T-051/T-052 Chờ backend. Browser lịch sử có tên/phân trang, hai tab thật cùng ghi liều và các trạng thái UI kiểm soát đã pass; dialog tên 200 ký tự/note 1000/lỗi tại 390×300 light/dark cuộn được. Review cuối và scoped re-review đã chốt 3 Important; 7 check scripts, typecheck/lint và regression harness cuối pass. Thuốc/hồ sơ kiểm thử đã lưu trữ, app.json kiểm thử tạm đã hoàn nguyên. Native keyboard/screen reader, quyền VIEWER/EDITOR thật và DEVICE chưa xác minh. Xem mục Kết quả thực thi trong plan để biết giới hạn bằng chứng, không coi spec này là chứng nhận toàn bộ E5 đã pass.
