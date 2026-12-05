# DC-1: Đóng ca — tiền mặt kỳ vọng do server tính

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 5
- **Bài:** 3 (khó)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** DC-2

## User story
Là **chủ quán**, tôi muốn **số chênh lệch cuối ca là số thật**, để **thu ngân không tự khai được tiền kỳ vọng**.

## Hiện trạng (lỗi thật)
`POST /api/cash/close` nhận `expected_cash` do máy khách gửi.

## Tiêu chí chấp nhận
- [ ] Cho trước ca mở 500.000đ, bán tiền mặt 1.240.000đ · Khi thu ngân đếm 1.740.000đ, đóng ca · Thì chênh lệch **0đ**.
- [ ] Cho trước đếm thiếu 30.000đ · Khi đóng ca · Thì trạng thái **Chờ quản lý duyệt**.

## Việc kỹ thuật
- Lập **bảng quyết định**: khớp · thiếu ≤ 20.000đ ghi chú · thiếu > 20.000đ chờ duyệt · thừa ghi nhận. Mỗi cột một test case.
- Bỏ hẳn `expected_cash` khỏi body; test gửi số giả vẫn không đổi kết quả.
- Server tự cộng tiền mặt của ca.

## Quy tắc nghiệp vụ
- Tiền kỳ vọng = tiền đầu ca + tiền mặt đã bán.
- Thiếu quá 20.000đ phải có quản lý duyệt.

## Nghiệm thu
- [ ] **Chủ quán đọc bảng quyết định và ký.** Ngưỡng 20.000đ do chủ quán chốt, không để AI tự đặt.

## Câu hỏi mở / giả định
- C1, C2 trong [docs/van-hanh.md](../van-hanh.md).
