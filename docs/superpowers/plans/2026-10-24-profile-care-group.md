# E2 Hồ sơ người thân + E3 Nhóm chăm sóc: kế hoạch

Lập ngày 24/10/2026, nhánh `feature/profile-care-group`. Task còn lại trong `docs/backlog.md`: T-023, T-024, T-025, T-032, T-033, T-034 (14 SP). Thiết kế: `docs/design/artboards/` (`ElderDetail`, `MemberEdit`, `ElderNew`, `ElderEdit`, `Profile`) và `docs/design/README.md`.

## Quyết định đã chốt

1. Nút tắt Thuốc / Lịch khám ở Chi tiết hồ sơ hiện ngay, có số đếm (`totalElements` của `getMedications(status=ACTIVE)` và `getAppointments(status=SCHEDULED)`), chọn người thân rồi chuyển sang tab Lịch trình.
2. Nút gọi ghi "Gọi điện" (app không biết ông/bà/mẹ), chỉ hiện khi hồ sơ có số điện thoại.
3. Xác nhận lưu trữ / thu hồi bằng hộp thoại trong app (`Modal`), vì `Alert.alert` không chạy trên web.
4. BMI theo WHO: dưới 18,5 Thiếu cân; 18,5–24,9 Bình thường; 25–29,9 Thừa cân; từ 30 Béo phì. Ngoài "Bình thường" dùng màu warning.
5. Xóa quan hệ thành viên: gửi `relationshipType: ""` như ô chữ của hồ sơ; kiểm tra với backend khi test.

## Các bước

0. **Dùng chung:** `archiveElderProfile`, `updateElderMember`, `revokeElderMember` trong `api.ts`, thêm `version` vào `ElderMember`; `canEdit(role)`; `Button variant="danger"`; `ConfirmDialog`; icon mới.
1. **T-024 Chi tiết hồ sơ** `elder/[id]/index.tsx`: thẻ tên, 3 nút tắt, thể trạng 2×2, lưu ý y tế (kèm câu BR-39), sinh hoạt, liên hệ, tóm tắt nhóm chăm sóc. Ẩn dòng/khối rỗng. "Sửa" ở `headerRight` khi `canEdit`. `ElderCard` thêm hàng "Xem hồ sơ chi tiết".
2. **T-025 Lưu trữ:** nút đỏ chỉ cho OWNER → xác nhận → `DELETE ?version=` → `loadElders()` → quay lại. 409 hiện câu xung đột.
3. **T-032 Quyền thành viên** `elder/[id]/members/[memberId].tsx`: chỉ OWNER; lấy thành viên từ `GET .../members` (không có API lấy một thành viên). Chọn VIEWER/EDITOR + quan hệ, `PATCH` kèm `version`. `memberBody()` thuần trong `utils/elder-form.ts`, có check. Hàng thành viên trong `ElderCard` bấm được khi bạn là OWNER.
4. **T-033 Thu hồi:** nút đỏ → xác nhận → `DELETE ?version=` → quay lại.
5. **T-034 Vai trò:** `edit.tsx` chuyển VIEWER về Chi tiết; `invite.tsx` chuyển người không phải OWNER về Chi tiết; `ElderCard` dùng `canEdit`.
6. **T-023 Form:** thẻ "Hồ sơ đã điền x/y" có thanh tiến độ; icon tile + badge x/y mỗi section (chỉ khi x > 0, xanh khi đủ); "Không bắt buộc • Nên điền" ở Liên hệ khẩn cấp; tuổi trong ô ngày sinh (`TextField suffix`); pill BMI. `filledCount()` và `bmi()` thuần, có check.
7. **Kiểm tra:** `npx expo lint`, `npx tsc --noEmit`, `npm run check:*`; Playwright web 390 px, light và dark.

Mỗi task một commit; người dùng tự commit.
