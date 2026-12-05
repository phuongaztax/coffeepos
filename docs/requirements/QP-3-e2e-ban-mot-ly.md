# QP-3: E2E — thu ngân bán một ly tới khi quầy pha hoàn tất

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 3
- **Bài:** 2 (vừa)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** QP-1, DC-4

## User story
Là **chủ quán**, tôi muốn **luồng bán hàng chính luôn chạy được**, để **không mất khách vì màn hình hỏng**.

## Tiêu chí chấp nhận
- [ ] Cho trước đăng nhập thu ngân, màn checkout · Khi chọn **Cà phê sữa đá**, **Thanh toán** · Thì thấy hóa đơn có mã **CP-**.
- [ ] Cho trước mở `bar.html` · Khi bấm **Nhận** rồi **Hoàn tất** · Thì đơn biến khỏi cột **Chờ pha**.

## Việc kỹ thuật
- Playwright với `channel: 'chrome'`, chọn phần tử theo **chữ người dùng thấy** (`getByRole`, `getByText`), chờ theo sự kiện.
- Server bật trên **cổng riêng** với **CSDL tạm**.
- CI có job `e2e`: cài trình duyệt, tải `playwright-report` lên khi đỏ.

## Nghiệm thu
- [ ] Chạy **10 lần liên tiếp** đều xanh, **không dùng `waitForTimeout`**.
- [ ] Đổi chữ nút "Thanh toán" → E2E đỏ **đúng bước**.
