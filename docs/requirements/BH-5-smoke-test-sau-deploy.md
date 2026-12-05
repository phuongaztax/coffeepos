# BH-5: Smoke test sau mỗi lần deploy lên Vercel

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Task · Trung bình · 1
- **Bài:** 1 (dễ)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** QP-4, QP-5

## User story
Là **người tiếp quản CoffeePOS**, tôi muốn **biết bản vừa lên còn sống**, để **không đợi thu ngân gọi báo**.

## Tiêu chí chấp nhận
- [ ] Cho trước vừa deploy xong · Khi chạy `npm run smoke -- https://…` · Thì báo `/api/health`, trang đăng nhập và đăng nhập thử **đều đạt**.

## Việc kỹ thuật
- `scripts/smoke.js` nhận địa chỉ web, gọi 3 chỗ:
  - `GET /api/health` → 200
  - `GET /login.html` → 200
  - `POST /api/login` bằng tài khoản demo → trả token
- README mục **"Kiểm thử"**: lệnh nào, chạy khi nào, mất bao lâu.

## Nghiệm thu
- [ ] Bạn cùng lớp chạy được chỉ nhờ README.

## Câu hỏi mở / giả định
- Tài khoản demo lấy từ biến môi trường (`SMOKE_USER`, `SMOKE_PASS`), không ghi cứng vào script (đề xuất).
