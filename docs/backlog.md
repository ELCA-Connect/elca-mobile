# Backlog ELCA Mobile

Chia task theo endpoint backend và business rule (BR) trong [doc EXE101](https://docs.google.com/document/d/1YaoUWr8BnGj6rBe6-cuv0dhl8erijF-uG4wsCfPhLTM/edit). Lập ngày 23/10/2026.
Bản xem và cập nhật hằng ngày là Google Sheet "Backlog ELCA Mobile"; file này là bản chụp để đọc cùng code.

Nguồn: doc EXE101 (các phần CP1, Các tính năng, IOT-device, Gói dịch vụ, Tech Stack, Thẻ 21), Swagger `docs/design/api/openapi-2026-10-30.json` (bản `openapi-2026-10-23.json` giữ lại để so sánh), tài liệu bàn giao "ELCA Connect Media và AI Chatbot" của backend (29/10/2026), mã nguồn nhánh `dev`. Thiết kế màn hình: [`docs/design/README.md`](design/README.md).

Cập nhật 30/10/2026: backend thêm API chatbot (E12) và ảnh đại diện người thân; `POST` / `PATCH /elder-profiles` đổi sang `multipart/form-data` (T-026).

## Tổng quan

| Trạng thái | Số task |
|---|---|
| Xong | 33 |
| Cần làm | 28 |
| Chờ backend | 16 |
| Để sau | 5 |

Story point: 158 tổng, 82 đã xong. Task backend (BE) và để sau (L) chưa ước lượng.

Trạng thái: **Xong** đã có trong code; **Cần làm** đủ API để làm; **Chờ backend** cần một yêu cầu BE trước; **Để sau** chưa có API.

Rà mã nguồn ngày 30/10/2026: cập nhật T-023, T-024, T-025, T-032, T-033, T-034 đã được triển khai từ E2/E3 (+14 SP). Typecheck, lint và 6 check hiện có pass; chưa kiểm thử lại toàn bộ luồng backend, native, VIEWER/EDITOR hay đối chiếu artboard của E2/E3 trong lần rà này. E5 đã triển khai Task 1–5: liều hôm nay, ghi nhận và tên người xác nhận. T-050/T-053/T-054 Xong theo mã nguồn (+8 SP); T-051/T-052 Chờ backend BE-10 vì MISSED bị từ chối, dù luồng PENDING đã kiểm thử thật. Kiểm thử web 390 px light/dark đã thấy cảnh báo MISSED, Đã uống và Bỏ qua trên PENDING; lịch sử có tên/phân trang qua 3 trang, hai tab thật và các trạng thái UI kiểm soát đã pass. Sau review đã sửa foreground/đổi ngày, thông báo NOT_PENDING và dialog cuộn được; 7 check scripts, typecheck/lint và regression harness pass. Dữ liệu kiểm thử đã lưu trữ; chưa xác minh native và tài khoản VIEWER/EDITOR thật. Không suy ra toàn bộ E5 đã hoàn tất; kết quả kiểm tra cuối được ghi trong plan E5.

## Backlog

### E0 Nền tảng

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-001 | Thêm token semantic (secondary, success, warning, emergency, neutralSoft) và kiểu chữ metric vào theme.ts, có giá trị dark | Tất cả |  | BR-35 | Không màn nào dùng hex thô cho các màu này; dark mode đọc được; màu emergency chỉ xuất hiện ở thành phần khẩn cấp. | P0 | 2 |  | Xong | Bảng token trong docs/design/README.md |
| T-002 | Component dùng chung: SegmentedControl, StatusPill, DateBlock, ListCard, DoseRow | Nhiều màn |  | BR-35 | Dùng được ở ít nhất 2 màn; có accessibilityRole/State; đủ light/dark. | P0 | 3 | T-001 | Xong |  |
| T-003 | Store người thân đang xem + ElderSwitcherHeader (avatar, tên, tuổi, vai trò, chuông) | Các tab | GET /elder-profiles | BR-12 | Mặc định hồ sơ ACTIVE đầu tiên; đổi người thì mọi tab tải lại; nhớ lựa chọn sau khi mở lại app; không có hồ sơ thì hiện EmptyState kèm nút Thêm người thân. | P0 | 3 | T-001 | Xong | Chuông thêm cùng T-070/T-071. |
| T-004 | Khai báo các route stack mới trong Stack.Protected (signed-in) |  |  | BR-01 | Mọi route mới chỉ vào được khi đã đăng nhập. | P0 | 1 |  | Xong |  |
| T-005 | Hàm gọi API + type cho medications, schedules, intakes, appointments, reminders, notifications, push-subscriptions |  |  |  | Type khớp Swagger; dùng chung api() (bearer, refresh 1 lần khi 401, ApiError). | P0 | 5 |  | Xong | Snapshot: docs/design/api/openapi-2026-10-23.json |
| T-006 | Phân trang dùng chung (page, size, sort) cho các danh sách |  |  |  | Tải trang tiếp khi cuộn hoặc bấm Xem thêm; không tải trùng. | P1 | 2 | T-005 | Xong |  |

### E1 Xác thực & tài khoản

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-010 | Đăng nhập, đăng ký, Google qua Keycloak (PKCE, trình duyệt hệ thống) | Welcome | POST /users/me/bootstrap | BR-01, BR-02, BR-05 | Không có ô mật khẩu trong app; bootstrap thành công mới vào app. | P0 | 5 |  | Xong |  |
| T-011 | Gọi bootstrap khi mở lại app sau khi refresh token |  | POST /users/me/bootstrap | BR-03 | Mở lại app: refresh → bootstrap → cập nhật user → vào Trang chủ; lỗi mạng thì giữ phiên và cho thử lại. | P0 | 2 |  | Cần làm |  |
| T-012 | Màn chờ "Đang đăng nhập…" khi khởi động và khi bootstrap | Welcome |  | BR-04 | Không thấy Trang chủ trước khi bootstrap xong. | P1 | 1 | T-011 | Cần làm |  |
| T-013 | Xử lý tài khoản INACTIVE/BLOCKED |  |  | BR-07 | Khi backend báo tài khoản bị khóa: hiện lý do, đăng xuất, về Welcome. | P1 | 2 | BE-06 | Chờ backend |  |
| T-014 | Đăng xuất (thu hồi Keycloak, xóa token) | Hồ sơ |  | BR-06 | Sau đăng xuất mở lại app phải đăng nhập lại. | P0 | 2 |  | Xong |  |
| T-015 | Đổi / quên mật khẩu mở trang Keycloak | Hồ sơ |  | BR-10 | Bấm mở trang tài khoản Keycloak trong trình duyệt hệ thống. | P2 | 2 |  | Cần làm | Cần URL account console của realm elca. |
| T-016 | Xem và sửa thông tin cá nhân | Thông tin cá nhân | GET /users/me<br>PATCH /users/me | BR-09 | Sửa họ, tên, SĐT; email chỉ đọc; lỗi field hiện dưới ô. | P0 | 3 |  | Xong |  |
| T-017 | Cập nhật bố cục Thông tin cá nhân theo design | Thông tin cá nhân |  | BR-09 | Thẻ tên ở đầu; Họ và Tên cùng một hàng; dùng card section. | P2 | 1 | T-001 | Cần làm | Artboard EditProfile |

### E2 Hồ sơ người thân

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-020 | Danh sách người thân và ElderCard trên tab Hồ sơ | Hồ sơ | GET /elder-profiles<br>GET /elder-profiles/{id}/members | BR-12 | Chỉ hồ sơ ACTIVE; mở thẻ đầu tiên; tải lại khi quay về tab. | P0 | 3 |  | Xong |  |
| T-021 | Thêm người thân | Thêm người thân | POST /elder-profiles | BR-11, BR-16 | Chỉ bắt buộc họ tên; người tạo thành OWNER. | P0 | 3 |  | Xong |  |
| T-022 | Sửa hồ sơ người thân | Sửa hồ sơ | GET /elder-profiles/{id}<br>PATCH /elder-profiles/{id} | BR-14 | Chỉ gửi field thay đổi kèm version; 409 hiện câu hướng dẫn mở lại. | P0 | 3 |  | Xong |  |
| T-023 | Bổ sung UI form hồ sơ theo design (đã điền x/y, icon và đếm section, tuổi, BMI) | Thêm người thân, Sửa hồ sơ |  | BR-16 | Số mục đã điền đúng với field khác rỗng; BMI = kg / m². | P2 | 2 | T-001 | Xong | Đã có tiến độ hồ sơ, đếm section, tuổi và BMI trong elder-form.tsx; check:elder-form pass ngày 30/10. |
| T-024 | Màn chi tiết hồ sơ người thân | Chi tiết hồ sơ | GET /elder-profiles/{id} | BR-13, BR-39 | Ẩn dòng và khối rỗng; nút Sửa chỉ cho OWNER/EDITOR; có lối tắt Thuốc và Lịch khám. | P0 | 3 | T-004 | Xong | Đã có elder/[id]/index.tsx: ẩn khối rỗng, phân quyền Sửa, lối tắt Thuốc/Lịch khám và câu tham khảo y tế. |
| T-025 | Lưu trữ hồ sơ người thân | Chi tiết hồ sơ | DELETE /elder-profiles/{id} | BR-15 | Chỉ OWNER thấy nút; xác nhận trong app trước khi gửi; gửi kèm version; hồ sơ biến khỏi danh sách. | P1 | 2 | T-024 | Xong | Đã có xác nhận trong app, chỉ OWNER, DELETE kèm version và loadElders() sau lưu trữ. |
| T-026 | Gửi tạo / sửa hồ sơ dạng multipart | Thêm người thân, Sửa hồ sơ | POST /elder-profiles<br>PATCH /elder-profiles/{id} | BR-11, BR-14 | Body là `multipart/form-data`: part JSON `data` (CreateElderProfileRequest / UpdateElderProfileRequest) + part `avatar` tùy chọn; không tự đặt header Content-Type; thêm và sửa hồ sơ chạy lại trên backend thật. | P0 | 2 |  | Xong | Đổi sang multipart ngày 30/10/2026 (`multipart()` trong src/services/api.ts). Đã thử trên web với backend thật: tạo 201, sửa 200, part JSON tên `data`. Chưa thử trên điện thoại. |
| T-027 | Ảnh đại diện người thân | Thêm người thân, Sửa hồ sơ, Chi tiết hồ sơ, Hồ sơ, header các tab | POST /elder-profiles<br>PATCH /elder-profiles/{id}<br>GET /elder-profiles/{id} | BR-46 | Chọn ảnh JPG / PNG / WebP gửi qua part `avatar`; chỉ OWNER/EDITOR đổi được; `Avatar` hiện `avatarUrl`, không có thì giữ chữ cái; không lưu `avatarUrl` lâu dài (signed URL hết hạn sau 10 phút, đọc lại hồ sơ để lấy URL mới). | P1 | 3 | T-026 | Cần làm | Cần `npx expo install expo-image-picker`. ElderProfileResponse có thêm `avatarMediaFileId`, `avatarUrl`. |

### E3 Nhóm chăm sóc

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-030 | Xem nhóm chăm sóc | Hồ sơ | GET /elder-profiles/{id}/members | BR-12 | Chỉ thành viên ACTIVE; đánh dấu "Bạn". | P0 | 2 |  | Xong |  |
| T-031 | Mời người cùng theo dõi | Mời người cùng theo dõi | POST /elder-profiles/{id}/members | BR-17 | Chỉ OWNER; email + quyền VIEWER/EDITOR + quan hệ; lỗi 404/409 hiện dưới ô email. | P0 | 3 |  | Xong |  |
| T-032 | Màn Quyền thành viên: đổi quyền và quan hệ | Quyền thành viên | PATCH /elder-profiles/{id}/members/{memberId} | BR-18 | Chỉ OWNER vào được; chỉ chọn VIEWER/EDITOR; gửi kèm version. | P1 | 3 | T-004 | Xong | Đã có members/[memberId].tsx: chặn người không phải OWNER, không sửa OWNER, PATCH kèm version. |
| T-033 | Thu hồi quyền thành viên | Quyền thành viên | DELETE /elder-profiles/{id}/members/{memberId} | BR-19 | Không có nút cho OWNER; xác nhận trước khi gửi; thành viên biến khỏi nhóm. | P1 | 2 | T-032 | Xong | Đã có ConfirmDialog và DELETE kèm version; không cho thu hồi OWNER. |
| T-034 | Ẩn/hiện hành động theo vai trò OWNER / EDITOR / VIEWER trên mọi màn | Nhiều màn |  | BR-14, BR-17, BR-21 | VIEWER không thấy nút sửa, ghi nhận, xóa; không hiện nút bị khóa. | P0 | 2 |  | Xong | Đã có canEdit, guard route và ẩn hành động theo vai trò trên các màn đã xây dựng; màn mới tiếp tục áp dụng. Chưa kiểm thử phiên VIEWER/EDITOR trong lần rà này. |

### E4 Thuốc & lịch uống

Đã triển khai T-040–T-048. Kiểm tra logic, typecheck, lint và luồng chính trên backend thật ở 390 px light/dark đã pass (OWNER). Chưa kiểm tra native, VIEWER/EDITOR, đổi người thân và lịch sử có dữ liệu. Chi tiết trong docs/superpowers/plans/2026-10-24-medications.md.

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-040 | Danh sách thuốc đang dùng | Lịch trình: Thuốc | GET /elder-profiles/{id}/medications | BR-21 | Lọc status=ACTIVE; dòng phụ: dạng thuốc, công dụng, lịch tóm tắt; trống thì EmptyState + Thêm thuốc. | P0 | 2 | T-003, T-005 | Xong |  |
| T-041 | Form thêm thuốc | Thêm thuốc | POST /elder-profiles/{id}/medications | BR-21 | Tên bắt buộc (200); hàm lượng ≥ 0,01 và phải có đơn vị khi điền; giới hạn ký tự theo schema; lưu xong mở form lịch uống. | P0 | 3 | T-005 | Xong |  |
| T-042 | Sửa thuốc | Thêm thuốc | PATCH /elder-profiles/{id}/medications/{medicationId} | BR-22 | Chỉ gửi field thay đổi; không gửi ARCHIVED. | P0 | 2 | T-041 | Xong |  |
| T-043 | Chi tiết thuốc | Chi tiết thuốc | GET /elder-profiles/{id}/medications/{medicationId} | BR-21 | Hiện cách dùng, bác sĩ kê đơn, ghi chú, lịch uống, lịch sử uống. | P0 | 2 | T-005 | Xong |  |
| T-044 | Tạm ngừng / dùng lại thuốc | Chi tiết thuốc | PATCH /elder-profiles/{id}/medications/{medicationId} | BR-22 | Đổi status ACTIVE ↔ INACTIVE; danh sách đang dùng cập nhật. | P1 | 1 | T-043 | Xong |  |
| T-045 | Lưu trữ và khôi phục thuốc | Chi tiết thuốc | DELETE /elder-profiles/{id}/medications/{medicationId}<br>POST /elder-profiles/{id}/medications/{medicationId}/restore | BR-22, BR-23 | Xác nhận trước khi lưu trữ; khôi phục xong thuốc ở trạng thái INACTIVE. | P1 | 2 | T-043 | Xong | Xem ở màn Thuốc tạm ngừng và đã lưu trữ. |
| T-046 | Danh sách lịch uống của một thuốc | Chi tiết thuốc | GET /medications/{medicationId}/schedules<br>GET /medications/{medicationId}/schedules/{scheduleId} | BR-24 | Mỗi lịch hiện giờ, liều, kiểu lặp, ngày bắt đầu/kết thúc. | P0 | 1 | T-043 | Xong |  |
| T-047 | Form thêm lịch uống | Thêm lịch uống | POST /medications/{medicationId}/schedules | BR-24 | DAILY hoặc WEEKLY; WEEKLY bắt buộc ít nhất 1 ngày; zoneId Asia/Ho_Chi_Minh; câu tóm tắt đọc lại lựa chọn. | P0 | 3 | T-005 | Xong | Backend nhận/trả HH:mm; chờ cập nhật Swagger (BE-03). |
| T-048 | Sửa và lưu trữ lịch uống | Thêm lịch uống | PATCH /medications/{medicationId}/schedules/{scheduleId}<br>DELETE /medications/{medicationId}/schedules/{scheduleId} | BR-24 | Xóa ngày kết thúc bằng clearEndDate; lưu trữ cần xác nhận. | P1 | 2 | T-047 | Xong |  |

### E5 Theo dõi uống thuốc

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-050 | Danh sách liều hôm nay của người thân | Lịch trình: Thuốc | GET /medication-intakes | BR-25, BR-26 | Gộp liều mọi thuốc ACTIVE trong ngày, sắp theo giờ; trạng thái PENDING / TAKEN / MISSED / SKIPPED; thẻ cảnh báo khi có MISSED. | P0 | 5 | T-040 | Xong | Gọi theo từng thuốc tới khi có BE-01. Đã có khối Hôm nay, sắp giờ và cảnh báo MISSED; đã kiểm thử backend thật ở 390 px light/dark. |
| T-051 | Đánh dấu đã uống | Lịch trình: Thuốc, Trang chủ | POST /medication-intakes/{intakeId}/taken | BR-25 | Áp dụng cho PENDING và MISSED (uống muộn); ghi chú tùy chọn (1000); cập nhật ngay trên danh sách. | P0 | 2 | T-050, BE-10 | Chờ backend | Frontend một chạm và PENDING → TAKEN đã triển khai/kiểm thử (JSON {}). MISSED → taken trả 409 MEDICATION_INTAKE_NOT_PENDING, không đổi trạng thái (BE-10). Ghi chú TAKEN tùy chọn có ở API, UI E5 không có ô ghi chú theo quyết định đã chốt; Trang chủ thuộc E9. |
| T-052 | Bỏ qua liều | Lịch trình: Thuốc, Trang chủ | POST /medication-intakes/{intakeId}/skip | BR-25 | Ô ghi chú tùy chọn (1000); liều chuyển SKIPPED. | P0 | 1 | T-050, BE-10 | Chờ backend | Frontend và PENDING → SKIPPED có/không ghi chú đã triển khai/kiểm thử. MISSED → skip trả 409 MEDICATION_INTAKE_NOT_PENDING, vẫn MISSED (BE-10). Trang chủ thuộc E9. |
| T-053 | Lịch sử uống của một thuốc | Chi tiết thuốc | GET /medication-intakes | BR-25 | Phân trang; mỗi dòng: ngày giờ, trạng thái, giờ uống thật, người xác nhận. | P1 | 2 | T-043, T-006 | Xong | Đã dùng intakeDetail và tên thành viên, giữ phân trang 10/Xem thêm từ E4. Check intakes, typecheck/lint pass ở Task 5; đã kiểm thử browser thật 390 px light/dark: tên/giờ uống/ghi chú và Xem thêm qua 3 trang. Không dùng endpoint chi tiết liều trong production. |
| T-054 | Hiện người xác nhận và nguồn xác nhận | Lịch trình: Thuốc, Chi tiết thuốc |  | BR-25 | Đổi resolvedByUserId thành tên thành viên; nguồn DEVICE/SYSTEM ghi rõ. | P2 | 1 | T-050 | Xong | resolverName/intakeDetail hiện tên thành viên (kể cả REVOKED), DEVICE/Vòng tay, SYSTEM/Hệ thống và nhãn dự phòng. Tên người ghi nhận trên liều TAKEN đã thấy ở tab; nguồn DEVICE mới kiểm tra bằng fixture, chưa có thiết bị thật. |

### E6 Lịch khám

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-060 | Danh sách lịch khám theo trạng thái | Lịch trình: Lịch khám | GET /appointments | BR-28, BR-30 | Lọc Sắp tới / Đã khám / Đã hủy; theo người thân đang xem; phân trang. | P0 | 3 | T-003, T-005 | Cần làm | Gửi `from` thì phải gửi kèm `to`: thiếu `to`, backend trả 400 `MEDICAL_APPOINTMENT_DATE_RANGE_INVALID` (đã gặp ở nút tắt Chi tiết hồ sơ, 30/10). |
| T-061 | Form thêm lịch khám | Thêm lịch khám | POST /appointments | BR-28 | Tên và ngày giờ bắt buộc; thời lượng 5 đến 1440 phút; giới hạn ký tự theo schema. | P0 | 3 | T-005 | Cần làm |  |
| T-062 | Sửa lịch khám | Thêm lịch khám | PATCH /appointments/{appointmentId} | BR-28 | Chỉ gửi field thay đổi; xóa thời lượng bằng clearEstimatedDuration. | P1 | 2 | T-061 | Cần làm |  |
| T-063 | Chi tiết lịch khám | Chi tiết lịch khám | GET /appointments/{appointmentId} | BR-28 | Hiện bác sĩ, lý do, nơi khám (gọi được), ghi chú, nhắc lịch. | P0 | 2 | T-005 | Cần làm |  |
| T-064 | Đánh dấu đã khám | Chi tiết lịch khám | PATCH /appointments/{appointmentId}/complete | BR-30 | Chỉ khi SCHEDULED; chuyển sang Đã khám. | P1 | 1 | T-063 | Cần làm |  |
| T-065 | Hủy lịch khám kèm lý do | Chi tiết lịch khám | PATCH /appointments/{appointmentId}/cancel | BR-30 | Chỉ khi SCHEDULED; lý do tối đa 500 ký tự; xác nhận trong app. | P1 | 1 | T-063 | Cần làm |  |
| T-066 | Cấu hình nhắc lịch khám | Thêm lịch khám, Chi tiết lịch khám | GET /appointments/{appointmentId}/reminders<br>PUT /appointments/{appointmentId}/reminders<br>DELETE /appointments/{appointmentId}/reminders | BR-29 | Chọn nhiều mốc (1 tuần, 1 ngày, 3 giờ, 1 giờ, 30 phút); PUT sau khi tạo lịch; hiện Đã gửi / Sẽ gửi. | P0 | 2 | T-061 | Cần làm |  |

### E7 Thông báo & cảnh báo

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-070 | Màn Thông báo | Thông báo | GET /notifications | BR-31, BR-37 | Lọc Tất cả / Chưa đọc / Thuốc / Lịch khám / Khẩn cấp; nhóm theo ngày; màu theo severity; phân trang. | P0 | 3 | T-004, T-005 | Cần làm |  |
| T-071 | Badge số thông báo chưa đọc trên header | Các tab | GET /notifications/unread-count | BR-37 | Ẩn khi 0; quá 9 hiện 9+; cập nhật khi quay lại tab. | P0 | 1 | T-003 | Cần làm |  |
| T-072 | Đánh dấu đã đọc từng thông báo và tất cả | Thông báo | PATCH /notifications/{notificationId}/read<br>PATCH /notifications/read-all | BR-37 | Mở thông báo là đánh dấu đã đọc; nút Đọc tất cả cập nhật badge. | P0 | 1 | T-070 | Cần làm |  |
| T-073 | Mở thông báo đi tới màn liên quan | Thông báo | GET /notifications/{notificationId} | BR-31 | Theo sourceType: liều thuốc → Lịch trình, lịch khám → Chi tiết lịch khám, té ngã/SOS → Cảnh báo. | P1 | 2 | T-070 | Cần làm |  |
| T-074 | Màn cảnh báo té ngã / SOS (severity CRITICAL) | Cảnh báo té ngã | GET /notifications/{notificationId}<br>PATCH /notifications/{notificationId}/read | BR-31, BR-32, BR-35 | Màu đỏ khẩn cấp; gọi 115 và gọi người liên hệ khẩn cấp; accessibilityRole alert; pulse tắt khi reduce motion. | P0 | 3 | T-070 | Cần làm | "Đã xử lý" chờ BE-02. |
| T-075 | Mở màn cảnh báo khi nhận push CRITICAL lúc app đang mở | Cảnh báo té ngã |  | BR-32 | Nhận push FALL_ALERT/SOS_ALERT thì mở ngay màn cảnh báo, kể cả đang ở màn khác. | P1 | 3 | T-074, T-080 | Cần làm |  |

### E8 Thông báo đẩy

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-080 | Cài expo-notifications, xin quyền, lấy FCM token (dev build) |  |  | BR-27, BR-36 | Có token trên Android và iOS dev build; từ chối quyền thì app vẫn chạy. | P0 | 3 |  | Cần làm | Expo Go không đủ, cần eas build --profile development. |
| T-081 | Đăng ký thiết bị nhận push sau đăng nhập và khi token đổi |  | POST /push-subscriptions | BR-36 | Gửi deviceId, firebaseInstallationId, platform, appVersion; gọi lại không tạo trùng. | P0 | 2 | T-080 | Cần làm |  |
| T-082 | Màn Thông báo & thiết bị | Thông báo & thiết bị | GET /push-subscriptions<br>DELETE /push-subscriptions/{deviceId} | BR-36 | Thiết bị này lên đầu; Ngừng nhận cho thiết bị khác ACTIVE; INACTIVE hiện mờ. | P1 | 2 | T-081 | Cần làm |  |
| T-083 | Ngừng nhận push trên thiết bị này khi đăng xuất |  | DELETE /push-subscriptions/{deviceId} | BR-06, BR-36 | Sau đăng xuất thiết bị không nhận thông báo của tài khoản cũ. | P1 | 1 | T-081 | Cần làm |  |

### E9 Trang chủ

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-090 | Trang chủ: thuốc hôm nay, liều tiếp theo, lịch khám sắp tới, thông báo gần đây | Trang chủ | GET /medication-intakes<br>GET /appointments<br>GET /notifications | BR-25, BR-26, BR-28, BR-37 | Đã uống / Bỏ qua ngay trên thẻ liều tiếp theo; khối rỗng thì ẩn; loading là skeleton. | P0 | 5 | T-050, T-060, T-070 | Chờ backend | Phụ thuộc BE-01 cho phần thuốc. |

### E10 Báo cáo

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-100 | Báo cáo tuân thủ thuốc 7 / 30 ngày | Báo cáo | GET /medication-intakes | BR-38 | Tỷ lệ = đã uống / (đã uống + lỡ + bỏ qua); theo từng thuốc; danh sách liều lỡ và bỏ qua kèm ghi chú. | P1 | 5 | T-050 | Chờ backend | Cần BE-01; ngưỡng tô cam 80% cần chốt. |
| T-101 | Thống kê lịch khám và số cảnh báo trong kỳ | Báo cáo | GET /appointments<br>GET /notifications | BR-38 | Đếm Sắp tới / Đã khám / Đã hủy; đếm cảnh báo FALL/SOS/DEVICE trong kỳ. | P2 | 2 | T-060, T-070 | Cần làm |  |
| T-102 | Ghi chú "chỉ để tham khảo, không thay thế bác sĩ" | Báo cáo, Chi tiết hồ sơ |  | BR-39 | Hiện ở chân báo cáo và khối lưu ý y tế. | P1 | 1 |  | Cần làm |  |

### E11 Chăm sóc

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-110 | Tab Chăm sóc "Sắp ra mắt" theo design | Chăm sóc |  | BR-43 | Icon, tiêu đề, 3 tiện ích sắp có; không có form vì chưa có API. | P2 | 1 |  | Cần làm |  |

### E12 Trợ lý AI

Chưa có artboard: cần thiết kế màn Trợ lý AI (Stitch) trước khi code. Tab bar đã đủ 5 tab, nên lối vào đặt ở Trang chủ hoặc tab Hồ sơ. Mọi màn sau Welcome đều cần đăng nhập, nên app luôn gửi token; luồng khách (không token, `conversationId` null) không dùng.

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| T-120 | Màn chat với Trợ lý AI | Trợ lý AI | POST /ai/chat | BR-39, BR-45, BR-47 | Prompt đầu không gửi `conversationId`, giữ ID trả về cho các prompt sau; mỗi prompt một `clientMessageId` mới, giữ nguyên khi thử lại; tối đa 4000 ký tự; tin nhắn có trạng thái đang gửi / xong / lỗi; xử lý các mã lỗi `AI_*` theo tài liệu bàn giao; có câu "chỉ để tham khảo, không thay thế bác sĩ"; đăng xuất thì xóa hội thoại đang mở. | P1 | 5 | BE-08 | Chờ backend | Backend chưa bật model Groq nên chưa chat được (BE-08). |
| T-121 | Gửi ảnh trong chat | Trợ lý AI | POST /ai/chat | BR-46, BR-47 | Chọn tối đa 3 ảnh JPG / PNG / WebP, tổng tối đa 20 MB, chặn trước khi gửi; ảnh đã gửi hiện từ `attachments[].readUrl`. | P2 | 3 | T-120, T-027 | Cần làm | Dùng chung bộ chọn ảnh với T-027. |
| T-122 | Danh sách và mở lại hội thoại | Trợ lý AI | GET /ai/conversations<br>GET /ai/conversations/{id} | BR-47 | Danh sách hội thoại ACTIVE, phân trang; mở một hội thoại hiện toàn bộ tin nhắn theo `sequenceNumber`; `AI_CONVERSATION_NOT_FOUND` thì bỏ ID và về danh sách. | P1 | 3 | T-120 | Cần làm |  |
| T-123 | Đổi tên và lưu trữ hội thoại | Trợ lý AI | PATCH /ai/conversations/{id}<br>DELETE /ai/conversations/{id} | BR-47 | Đổi tên gửi `title` + `version`; lưu trữ hỏi xác nhận rồi gửi `?version=`; `AI_CONVERSATION_VERSION_CONFLICT` thì tải lại rồi cho thử lại; hội thoại đã lưu trữ không gửi thêm tin. | P2 | 2 | T-122 | Cần làm |  |

### EB Yêu cầu backend

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| BE-01 | API liều uống thuốc theo người thân và khoảng ngày |  |  | BR-26, BR-38 | Ví dụ GET /elder-profiles/{id}/medication-intakes?from=&to= trả mọi liều của mọi thuốc trong khoảng. | P0 |  |  | Chờ backend | GET /medication-intakes vẫn bắt buộc medicationId. Đo E5 ngày 30/10: liều không xuất hiện ngay sau tạo lịch, có sau khoảng 1 phút; chưa xác minh được thời điểm chuyển MISSED và khoảng sinh liều tối đa. Đo bổ sung thấy MISSED thật, nhưng chưa chốt ngưỡng chuyển. App đã đọc theo từng thuốc; MISSED không ghi nhận được là BE-10 riêng. Xem lịch sử Task 0 và kết quả thực thi trong plan E5. |
| BE-02 | API xác nhận đã xử lý cảnh báo khẩn cấp |  |  | BR-32 | Người thân bấm Đã xử lý; ghi người xử lý và thời điểm; các thành viên khác thấy trạng thái. | P0 |  |  | Chờ backend | Hiện chỉ có đánh dấu đã đọc. |
| BE-03 | Bổ sung Swagger: định dạng scheduledTime, mã lỗi khi thêm thành viên |  |  | BR-17, BR-24 | Ghi rõ HH:mm hay HH:mm:ss; 404 khi email chưa có tài khoản, 409 khi đã trong nhóm. | P1 |  |  | Chờ backend |  |
| BE-04 | API nhịp tim và cảnh báo nhịp tim cao / thấp |  |  | BR-31, BR-34, BR-38 | Lịch sử nhịp tim theo người thân; type cảnh báo nhịp tim riêng. | P1 |  |  | Chờ backend |  |
| BE-05 | API quản lý vòng tay IoT |  |  | BR-44 | Gán vòng tay cho người lớn tuổi, pin, trạng thái online/offline. | P2 |  |  | Chờ backend |  |
| BE-06 | Mã lỗi riêng cho tài khoản INACTIVE / BLOCKED |  |  | BR-07 | App phân biệt được tài khoản bị khóa với lỗi quyền thường. | P1 |  |  | Chờ backend |  |
| BE-07 | Schema cho NotificationResponse.data |  |  | BR-31, BR-32 | Mô tả dữ liệu đi kèm cảnh báo (vị trí, nhịp tim lúc ngã) để app hiển thị. | P2 |  |  | Chờ backend |  |
| BE-08 | Bật model Groq và hoàn tất E2E chatbot |  |  | BR-45 | Model `qwen/qwen3.8-27b` được bật cho organization Groq; E2E khách và người dùng đã đăng nhập đều qua. | P1 |  |  | Chờ backend | Theo tài liệu bàn giao 29/10: Direct Groq API "đang bị chặn quyền model". |
| BE-09 | Thống nhất Swagger với tài liệu bàn giao media / AI |  |  | BR-46, BR-47 | Tên part JSON khi tạo / sửa hồ sơ (`data` trong Swagger, `request` trong tài liệu); `conversationId`, `clientMessageId`, `message` của POST /ai/chat là form field (tài liệu) hay query param (Swagger); HTTP status đi kèm mỗi mã lỗi `AI_*`; giới hạn dung lượng và loại file của avatar; GET /appointments chỉ có `from` (không `to`) trả 400 `MEDICAL_APPOINTMENT_DATE_RANGE_INVALID`: nên coi thiếu `to` là không giới hạn, hoặc ghi rõ `to` bắt buộc. | P1 |  |  | Chờ backend |  |
| BE-10 | Hỗ trợ hoặc làm rõ ghi nhận liều MISSED và mã lỗi riêng | Lịch trình: Thuốc | POST /medication-intakes/{intakeId}/taken<br>POST /medication-intakes/{intakeId}/skip | BR-25 | Chốt contract cho MISSED → TAKEN (uống muộn) / SKIPPED theo tiêu chí T-051/T-052; hỗ trợ hai chuyển trạng thái hoặc thống nhất lại yêu cầu. Tách mã lỗi cho MISSED không cho ghi khỏi trường hợp liều đã được ghi ở nơi khác; bổ sung Swagger status/code và JSON body bắt buộc. | P0 |  |  | Chờ backend | Đo backend thật 30/10: cả taken và skip trên MISSED trả 409 MEDICATION_INTAKE_NOT_PENDING; liều vẫn MISSED, resolutionSource SYSTEM. PENDING taken {} và skip có/không ghi chú đều 200. Mã hiện tại trùng với TAKEN đã ghi nên frontend không thể phân biệt nguyên nhân; không coi đây là ghi trùng thành công. |

### EL Để sau (chưa có API)

| ID | Task | Màn hình | Endpoint | BR | Tiêu chí chấp nhận | Ưu tiên | SP | Phụ thuộc | Trạng thái | Ghi chú |
|---|---|---|---|---|---|---|---|---|---|---|
| L-01 | Caregiver: danh sách, lọc khu vực, đặt lịch, thanh toán, check-in/out, nhật ký, đánh giá | Chăm sóc |  | BR-43 |  | P2 |  |  | Để sau | Doc ghi "update sau". |
| L-02 | Gói dịch vụ và thanh toán subscription |  |  | BR-41, BR-42 |  | P2 |  |  | Để sau |  |
| L-03 | Chỉ số sinh tồn từ vòng tay (nhịp tim, SpO2, giấc ngủ, vận động) | Trang chủ, Báo cáo |  | BR-34, BR-38 |  | P2 |  | BE-04 | Để sau | Đã có trong Stitch, đã bỏ khỏi design vì chưa có API. |
| L-04 | App / chế độ cho người lớn tuổi (chữ to, nút SOS trên app) |  |  | BR-40 |  | P2 |  |  | Để sau | App hiện chỉ cho người thân. |
| L-05 | Blog chia sẻ kiến thức |  |  | BR-45 |  | P2 |  |  | Để sau | Trợ lý AI đã có API, chuyển sang E12. |

## Business rules

| ID | Nhóm | Quy tắc | Nguồn | Trạng thái trong app | Task | Ghi chú |
|---|---|---|---|---|---|---|
| BR-01 | Xác thực | Đăng nhập, đăng ký và Google Sign-In đều đi qua Keycloak bằng Authorization Code + PKCE trong trình duyệt hệ thống. Không có ô mật khẩu trong app, không dùng WebView tự tạo. | Doc EXE101 › Tech Stack | Đã đáp ứng | T-004, T-010 | src/services/session.ts |
| BR-02 | Xác thực | Sau khi đăng nhập, đăng ký hoặc Google Sign-In thành công, app tự gọi POST /users/me/bootstrap trước khi vào màn chính. Người dùng không bấm nút đồng bộ. Gọi lại nhiều lần không tạo trùng (idempotent theo keycloak_subject). | Doc EXE101 › Thẻ 21; Swagger | Đã đáp ứng | T-010 |  |
| BR-03 | Xác thực | Khi mở lại app: đọc token trong secure storage, refresh nếu cần, gọi lại bootstrap rồi cập nhật thông tin người dùng hiện tại trước khi vào Trang chủ. | Doc EXE101 › Thẻ 21 | Chưa | T-011 | restore() hiện chỉ đọc refresh token, chưa gọi bootstrap. |
| BR-04 | Xác thực | Không vào Trang chủ ngay khi nhận token. Hiện trạng thái "Đang đăng nhập" trong lúc chờ bootstrap. | Doc EXE101 › Thẻ 21 | Một phần | T-012 | Nút đổi nhãn "Đang đăng nhập…"; chưa có màn chờ khi mở lại app. |
| BR-05 | Xác thực | Refresh token chỉ lưu trong Keychain (iOS) / Keystore (Android). Không lưu trong AsyncStorage, Redux persist, log, Sentry breadcrumb. | Doc EXE101 › Thẻ 21 | Đã đáp ứng | T-010 | expo-secure-store; web giữ trong bộ nhớ. |
| BR-06 | Xác thực | Đăng xuất: thu hồi phiên Keycloak, xóa access/refresh/ID token, xóa thông tin người dùng trong app, về màn đăng nhập. | Doc EXE101 › Thẻ 21 | Đã đáp ứng | T-014, T-083 |  |
| BR-07 | Xác thực | Tài khoản INACTIVE hoặc BLOCKED bị backend từ chối mọi API được bảo vệ. App phải báo rõ lý do và đưa người dùng ra màn đăng nhập. | Swagger › PATCH /users/{userId}/status | Chưa | T-013, BE-06 | Cần backend chốt mã lỗi (BE-06). |
| BR-08 | Phạm vi | App mobile chỉ dành cho người thân (FAMILY_MEMBER). Admin dùng web dashboard riêng. | Doc EXE101 › Tech Stack | Đã đáp ứng |  | PATCH /users/{userId}/status là API của admin, app không gọi. |
| BR-09 | Tài khoản | Người dùng tự sửa họ, tên, số điện thoại. Email đăng nhập, mật khẩu, MFA do Keycloak quản lý, không sửa trong app. | Swagger › PATCH /users/me | Đã đáp ứng | T-016, T-017 | src/app/(app)/edit-profile.tsx |
| BR-10 | Tài khoản | Đổi và quên mật khẩu làm trên trang Keycloak, app chỉ mở trang đó. | Doc EXE101 › Các tính năng; Swagger | Chưa | T-015 |  |
| BR-11 | Hồ sơ người thân | Người tạo hồ sơ người lớn tuổi tự động là OWNER, có toàn quyền với hồ sơ đó. | Swagger › POST /elder-profiles | Đã đáp ứng | T-021 |  |
| BR-12 | Hồ sơ người thân | Danh sách hồ sơ gồm mọi hồ sơ người dùng có quyền OWNER, EDITOR hoặc VIEWER. App chỉ hiện hồ sơ ACTIVE. | Swagger › GET /elder-profiles | Đã đáp ứng | T-003, T-020, T-030 |  |
| BR-13 | Hồ sơ người thân | Xem chi tiết hồ sơ phải là thành viên đang hoạt động của hồ sơ. | Swagger › GET /elder-profiles/{id} | Đã đáp ứng | T-024 | Đã có màn chi tiết hồ sơ, đọc qua API có kiểm tra quyền thành viên. |
| BR-14 | Hồ sơ người thân | Sửa hồ sơ: chỉ OWNER hoặc EDITOR. PATCH chỉ đổi trường được gửi, kèm version; 409 khi có người khác vừa lưu. | Swagger › PATCH /elder-profiles/{id} | Đã đáp ứng | T-022, T-034 |  |
| BR-15 | Hồ sơ người thân | Lưu trữ hồ sơ là xóa mềm (ARCHIVED), chỉ OWNER, kèm version. | Swagger › DELETE /elder-profiles/{id} | Đã đáp ứng | T-025 |  |
| BR-16 | Hồ sơ người thân | Hồ sơ lưu thông tin sức khỏe, bệnh nền, dị ứng, sinh hoạt và một người liên hệ khẩn cấp. | Doc EXE101 › Các tính năng; Swagger | Đã đáp ứng | T-021, T-023 | Field theo CreateElderProfileRequest. |
| BR-17 | Nhóm chăm sóc | Chỉ OWNER thêm thành viên, qua email. Chỉ cấp EDITOR hoặc VIEWER. Người được thêm phải đã có tài khoản (app_user). | Swagger › POST /elder-profiles/{id}/members | Đã đáp ứng | T-031, T-034, BE-03 |  |
| BR-18 | Nhóm chăm sóc | Đổi quyền hoặc quan hệ của thành viên: chỉ OWNER, không cấp OWNER qua API này, kèm version. | Swagger › PATCH .../members/{memberId} | Đã đáp ứng | T-032 |  |
| BR-19 | Nhóm chăm sóc | Thu hồi quyền: chỉ OWNER, không thu hồi chính OWNER. Thành viên chuyển REVOKED (không xóa), kèm version. | Swagger › DELETE .../members/{memberId} | Đã đáp ứng | T-033 |  |
| BR-20 | Nhóm chăm sóc | Nhiều người thân cùng theo dõi một người lớn tuổi. | Doc EXE101 › Gói dịch vụ (Family Basic) | Đã đáp ứng |  | Giới hạn theo gói chưa có API. |
| BR-21 | Thuốc | Tạo, sửa, lưu trữ thuốc: OWNER hoặc EDITOR. VIEWER chỉ xem. | Swagger › medications | Đã đáp ứng | T-034, T-040, T-041, T-043 |  |
| BR-22 | Thuốc | PATCH thuốc chỉ đổi ACTIVE/INACTIVE, không dùng để lưu trữ. Lưu trữ dùng DELETE (xóa mềm, có thể khôi phục). | Swagger › PATCH/DELETE medications | Đã đáp ứng | T-042, T-044, T-045 |  |
| BR-23 | Thuốc | Khôi phục thuốc ARCHIVED chuyển về INACTIVE để lịch uống cũ không tự chạy lại. | Swagger › POST .../restore | Đã đáp ứng | T-045 |  |
| BR-24 | Thuốc | Lịch uống: liều + đơn vị, giờ uống, lặp DAILY hoặc WEEKLY (chọn ngày trong tuần), ngày bắt đầu, ngày kết thúc tùy chọn, múi giờ. | Swagger › MedicationScheduleCreationRequest | Một phần | T-046, T-047, T-048, BE-03 | Đã xác minh backend nhận/trả HH:mm. Chờ cập nhật Swagger (BE-03). |
| BR-25 | Uống thuốc | Mỗi liều được xác nhận đã uống hoặc bỏ qua (kèm ghi chú). Hệ thống ghi người xác nhận và nguồn: người thân, thiết bị hoặc hệ thống. | Doc EXE101 › Các tính năng; Swagger › MedicationIntakeResponse | Một phần | T-050, T-051, T-052, T-053, T-054, T-090, BE-10 | Đã có danh sách, người/nguồn và ghi nhận PENDING; MISSED → TAKEN/SKIPPED bị backend từ chối (BE-10). Trang chủ thuộc E9; DEVICE chưa kiểm thử thật. |
| BR-26 | Uống thuốc | Liều không được xác nhận đúng giờ chuyển MISSED và người thân được thông báo. | Doc EXE101 › CP1 Pain point 2; Swagger (MISSED, MEDICATION_REMINDER) | Một phần | T-050, T-090, BE-01 | App đã hiện MISSED thật và thẻ cảnh báo; dùng trạng thái backend, không tự đổi theo đồng hồ. BE-01 còn cần cho một lời gọi theo người thân; thông báo/Trang chủ chưa triển khai, chưa đo được ngưỡng chuyển MISSED. |
| BR-27 | Uống thuốc | Nhắc thuốc qua thông báo đẩy trên app và qua vòng tay (âm thanh, rung). | Doc EXE101 › Các tính năng; IOT-device | Chưa | T-080 | Phần app phụ thuộc đăng ký push. |
| BR-28 | Lịch khám | Người thân tạo lịch khám, tái khám, xét nghiệm và được nhắc trước. | Doc EXE101 › Các tính năng | Chưa | T-060, T-061, T-062, T-063, T-090 |  |
| BR-29 | Lịch khám | Nhắc lịch khám theo danh sách mốc (phút trước giờ khám). PUT thay toàn bộ cấu hình; DELETE hủy các nhắc đang chờ. | Swagger › appointments/{id}/reminders | Chưa | T-066 |  |
| BR-30 | Lịch khám | Lịch khám có trạng thái SCHEDULED, COMPLETED, CANCELLED. Hủy kèm lý do (tối đa 500 ký tự). | Swagger › appointments | Chưa | T-060, T-064, T-065 |  |
| BR-31 | Cảnh báo | Các loại cảnh báo: té ngã, SOS, nhịp tim cao, nhịp tim thấp, mất kết nối thiết bị, pin yếu, vòng tay rơi. API có FALL_ALERT, SOS_ALERT, DEVICE_STATUS với mức INFO / WARNING / CRITICAL. | Doc EXE101 › Các loại cảnh báo; Swagger › NotificationResponse | Một phần | T-070, T-073, T-074, BE-04, BE-07 | Nhịp tim cao/thấp chưa có type riêng (BE-04). |
| BR-32 | Cảnh báo | Luồng khẩn cấp: vòng tay phát hiện → server tạo cảnh báo → push → app hiện màn cảnh báo khẩn cấp → người thân xác nhận đã xử lý. | Doc EXE101 › Luồng xử lý; IOT-device › Luồng SOS | Chờ backend | T-074, T-075, BE-02, BE-07 | API chỉ có đánh dấu đã đọc, chưa có "đã xử lý" (BE-02). |
| BR-33 | Cảnh báo | Nghi té ngã: vòng tay rung và chờ 15 đến 30 giây để người dùng hủy báo nhầm, sau đó mới gửi cảnh báo. | Doc EXE101 › IOT-device › Luồng té ngã | Ngoài phạm vi app |  | Xử lý trên thiết bị. |
| BR-34 | Cảnh báo | Nhịp tim trên 120 bpm liên tục 2 phút là cảnh báo cao; dưới 50 bpm liên tục 2 phút là cảnh báo thấp. | Doc EXE101 › IOT-device › Luồng nhịp tim | Chờ backend | BE-04, L-03 | Chưa có API nhịp tim (BE-04). |
| BR-35 | Giao diện | Màu đỏ khẩn cấp (#E63946) chỉ dùng cho SOS, té ngã và chỉ số bất thường. Liều lỡ, dị ứng, pin yếu dùng màu cảnh báo cam. | Doc EXE101 › Bảng màu CP1; CLAUDE.md | Một phần | T-001, T-002, T-074 | Token semantic đã có trong theme.ts; màn cảnh báo khẩn cấp T-074 chưa triển khai. |
| BR-36 | Thông báo đẩy | Mỗi thiết bị đăng ký hoặc cập nhật FCM token; người dùng xem danh sách thiết bị và ngừng nhận trên từng thiết bị. | Swagger › push-subscriptions | Chưa | T-080, T-081, T-082, T-083 |  |
| BR-37 | Thông báo | Hộp thư thông báo lọc theo loại và đã đọc/chưa đọc, đánh dấu đã đọc từng cái hoặc tất cả, có số chưa đọc. | Swagger › notifications | Chưa | T-070, T-071, T-072, T-090 |  |
| BR-38 | Báo cáo | Báo cáo ngày/tuần/tháng gồm: tỷ lệ uống thuốc đúng giờ, số lần quên, nhịp tim trung bình, số lần cảnh báo, lịch sử té ngã/SOS, nhật ký caregiver, lịch khám sắp tới, tình trạng thiết bị. | Doc EXE101 › Báo cáo sức khỏe | Chờ backend | T-100, T-101, BE-01, BE-04, L-03 | Hiện làm được phần thuốc, cảnh báo, lịch khám. Nhịp tim, caregiver, thiết bị chưa có API. |
| BR-39 | An toàn | Dữ liệu sức khỏe và gợi ý AI chỉ mang tính tham khảo, không thay thế chẩn đoán của bác sĩ. App phải ghi rõ. | Doc EXE101 › IOT-device › Checklist an toàn #13 | Một phần | T-024, T-102, T-120 | Chi tiết hồ sơ đã có câu tham khảo y tế; Báo cáo và Trợ lý AI chưa triển khai. |
| BR-40 | Giao diện | Màn cho người lớn tuổi: chữ to, giao diện đơn giản (body từ 18 px, vùng chạm 56 px, tối đa 3 tab). | Doc EXE101 › Người dùng hướng tới; CLAUDE.md | Ngoài phạm vi app | L-04 | App hiện chỉ cho người thân (BR-08). |
| BR-41 | Gói dịch vụ | Gói Free (0đ), Family Basic (99k/tháng), Family Plus (199k/tháng, thêm cảnh báo IoT), Care Pro (299k/tháng, thêm caregiver), B2B Clinic (theo hợp đồng). | Doc EXE101 › Gói dịch vụ và doanh thu | Chờ backend | L-02 | Chưa có API gói, thanh toán. |
| BR-42 | Gói dịch vụ | Gói đầu gồm vòng tay và 3 tháng premium, sau đó trả theo tháng. | Doc EXE101 › Business Model | Chờ backend | L-02 |  |
| BR-43 | Caregiver | Đặt caregiver/y tá: xem danh sách, lọc khu vực, đặt lịch, thanh toán, check-in/check-out có ảnh, nhật ký chăm sóc, đánh giá 5 sao. | Doc EXE101 › Các tính năng (update sau) | Chờ backend | T-110, L-01 | Tab Chăm sóc hiện "Sắp ra mắt". |
| BR-44 | Thiết bị IoT | Quản lý vòng tay: gán cho người lớn tuổi, cảnh báo pin yếu, offline, vòng tay rơi. | Doc EXE101 › IOT-device; Các loại cảnh báo | Chờ backend | BE-05 |  |
| BR-45 | Khác | Trợ lý AI hỏi đáp sức khỏe và blog chia sẻ kiến thức (do admin quản lý). | Doc EXE101 › Các tính năng | Chờ backend | T-120, T-121, T-122, T-123, L-05 | API chatbot có từ 29/10 nhưng chưa chạy được (BE-08). Blog chưa có API. |
| BR-46 | Media | Ảnh lưu trong bucket R2 private, app chỉ gọi API Spring Boot. URL đọc ảnh là signed URL hết hạn sau 10 phút: không lưu lâu dài, hết hạn thì đọc lại dữ liệu. Không đưa key R2 hoặc Groq vào app. Thay ảnh chỉ cần gửi file mới, backend tự dọn file cũ. | Tài liệu bàn giao Media và AI Chatbot (29/10/2026) › mục 1, 2 | Chưa | T-027, T-121 |  |
| BR-47 | Trợ lý AI | Mỗi prompt có `clientMessageId` riêng, giữ nguyên khi thử lại (backend không lưu trùng, không gọi AI hai lần). Tin nhắn tối đa 4000 ký tự, tối đa 3 ảnh JPG / PNG / WebP, tổng 20 MB. Hội thoại chỉ người tạo xem được; đổi tên và lưu trữ gửi kèm `version`. | Tài liệu bàn giao Media và AI Chatbot › mục 3, 4, 6; Swagger › ai | Chưa | T-120, T-121, T-122, T-123 |  |

## Endpoint và task

| Method | Endpoint | Mục đích | Task | Trạng thái |
|---|---|---|---|---|
| GET | `/users/me` | Lấy hồ sơ người dùng hiện tại | T-016 | Đã dùng trong app |
| PATCH | `/users/me` | Cập nhật hồ sơ người dùng hiện tại | T-016 | Đã dùng trong app |
| POST | `/users/me/bootstrap` | Khởi tạo hồ sơ người dùng hiện tại | T-010, T-011 | Đã dùng trong app |
| PATCH | `/users/{userId}/status` | Thay đổi trạng thái người dùng |  | Không dùng (admin web) |
| GET | `/elder-profiles` | Lấy danh sách hồ sơ người lớn tuổi | T-003, T-020 | Đã dùng trong app |
| POST | `/elder-profiles` | Tạo hồ sơ người lớn tuổi (multipart, có `avatar`) | T-021, T-026, T-027 | Đã dùng trong app (multipart từ 30/10) |
| GET | `/elder-profiles/{elderProfileId}` | Xem chi tiết hồ sơ người lớn tuổi | T-022, T-024, T-027 | Đã dùng trong app |
| PATCH | `/elder-profiles/{elderProfileId}` | Cập nhật hồ sơ người lớn tuổi (multipart, có `avatar`) | T-022, T-026, T-027 | Đã dùng trong app (multipart từ 30/10) |
| DELETE | `/elder-profiles/{elderProfileId}` | Lưu trữ hồ sơ người lớn tuổi | T-025 | Đã dùng trong app |
| GET | `/elder-profiles/{elderProfileId}/members` | Lấy danh sách thành viên quản lý hồ sơ | T-020, T-030 | Đã dùng trong app |
| POST | `/elder-profiles/{elderProfileId}/members` | Thêm thành viên quản lý hồ sơ | T-031 | Đã dùng trong app |
| PATCH | `/elder-profiles/{elderProfileId}/members/{memberId}` | Cập nhật quyền của thành viên | T-032 | Đã dùng trong app |
| DELETE | `/elder-profiles/{elderProfileId}/members/{memberId}` | Thu hồi quyền truy cập của thành viên | T-033 | Đã dùng trong app |
| GET | `/elder-profiles/{elderProfileId}/medications` | Lấy danh sách thuốc | T-040 | Đã dùng trong app |
| POST | `/elder-profiles/{elderProfileId}/medications` | Tạo thuốc mới | T-041 | Đã dùng trong app |
| GET | `/elder-profiles/{elderProfileId}/medications/{medicationId}` | Xem chi tiết thuốc | T-043 | Đã dùng trong app |
| PATCH | `/elder-profiles/{elderProfileId}/medications/{medicationId}` | Cập nhật thuốc | T-042, T-044 | Đã dùng trong app |
| DELETE | `/elder-profiles/{elderProfileId}/medications/{medicationId}` | Lưu trữ thuốc | T-045 | Đã dùng trong app |
| POST | `/elder-profiles/{elderProfileId}/medications/{medicationId}/restore` | Khôi phục thuốc | T-045 | Đã dùng trong app |
| GET | `/medications/{medicationId}/schedules` | Lấy danh sách lịch uống thuốc | T-046 | Đã dùng trong app |
| POST | `/medications/{medicationId}/schedules` | Tạo lịch uống thuốc | T-047 | Đã dùng trong app |
| GET | `/medications/{medicationId}/schedules/{scheduleId}` | Xem chi tiết lịch uống thuốc | T-046 | Đã dùng trong app |
| PATCH | `/medications/{medicationId}/schedules/{scheduleId}` | Cập nhật lịch uống thuốc | T-048 | Đã dùng trong app |
| DELETE | `/medications/{medicationId}/schedules/{scheduleId}` | Lưu trữ lịch uống thuốc | T-048 | Đã dùng trong app |
| GET | `/medication-intakes` | Xem lịch sử uống thuốc theo thuốc | T-050, T-053, T-090, T-100 | Đã dùng trong app |
| GET | `/medication-intakes/{intakeId}` | Xem chi tiết một lần uống thuốc |  | Không dùng (danh sách đã đủ field; chỉ gọi chẩn đoán khi kiểm thử) |
| POST | `/medication-intakes/{intakeId}/skip` | Đánh dấu bỏ qua lần uống thuốc | T-052 | Đã dùng trong app |
| POST | `/medication-intakes/{intakeId}/taken` | Đánh dấu đã uống thuốc | T-051 | Đã dùng trong app |
| GET | `/appointments` | Lấy danh sách lịch khám | T-060, T-090, T-101 | Có task, chưa làm |
| POST | `/appointments` | Tạo lịch khám | T-061 | Có task, chưa làm |
| GET | `/appointments/{appointmentId}` | Xem chi tiết lịch khám | T-063 | Có task, chưa làm |
| PATCH | `/appointments/{appointmentId}` | Cập nhật lịch khám | T-062 | Có task, chưa làm |
| PATCH | `/appointments/{appointmentId}/cancel` | Hủy lịch khám | T-065 | Có task, chưa làm |
| PATCH | `/appointments/{appointmentId}/complete` | Đánh dấu lịch khám đã hoàn thành | T-064 | Có task, chưa làm |
| GET | `/appointments/{appointmentId}/reminders` | Lấy danh sách nhắc lịch khám | T-066 | Có task, chưa làm |
| PUT | `/appointments/{appointmentId}/reminders` | Thay thế cấu hình nhắc lịch khám | T-066 | Có task, chưa làm |
| DELETE | `/appointments/{appointmentId}/reminders` | Hủy toàn bộ nhắc lịch khám đang chờ | T-066 | Có task, chưa làm |
| GET | `/notifications` | Lấy danh sách thông báo của người dùng | T-070, T-090, T-101 | Có task, chưa làm |
| PATCH | `/notifications/read-all` | Đánh dấu toàn bộ thông báo đã đọc | T-072 | Có task, chưa làm |
| GET | `/notifications/unread-count` | Đếm số thông báo chưa đọc | T-071 | Có task, chưa làm |
| GET | `/notifications/{notificationId}` | Xem chi tiết một thông báo | T-073, T-074 | Có task, chưa làm |
| PATCH | `/notifications/{notificationId}/read` | Đánh dấu một thông báo đã đọc | T-072, T-074 | Có task, chưa làm |
| GET | `/push-subscriptions` | Lấy danh sách thiết bị của tài khoản hiện tại | T-082 | Có task, chưa làm |
| POST | `/push-subscriptions` | Đăng ký hoặc cập nhật FCM token | T-081 | Có task, chưa làm |
| DELETE | `/push-subscriptions/{deviceId}` | Ngừng nhận push trên một thiết bị | T-082, T-083 | Có task, chưa làm |
| POST | `/ai/chat` | Gửi prompt (chữ và tối đa 3 ảnh) cho Trợ lý AI | T-120, T-121 | Có task, chờ backend bật model (BE-08) |
| GET | `/ai/conversations` | Danh sách hội thoại ACTIVE | T-122 | Có task, chưa làm |
| GET | `/ai/conversations/{conversationId}` | Chi tiết hội thoại và tin nhắn | T-122 | Có task, chưa làm |
| PATCH | `/ai/conversations/{conversationId}` | Đổi tên hội thoại | T-123 | Có task, chưa làm |
| DELETE | `/ai/conversations/{conversationId}` | Lưu trữ hội thoại | T-123 | Có task, chưa làm |
