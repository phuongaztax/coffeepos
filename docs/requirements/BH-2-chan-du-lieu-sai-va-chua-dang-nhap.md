# BH-2: POST /api/orders chặn dữ liệu sai và người chưa đăng nhập

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 3
- **Bài:** 1 (dễ)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-1, BH-3

## User story
Là **chủ quán**, tôi muốn **mọi đơn trong CoffeePOS đều hợp lệ**, để **cuối ca đối soát tiền không lệch**.

## Hiện trạng (lỗi thật trong server.js)
- Route không gọi `authorize()`.
- Nhận `qty` âm, vẫn trả 201.

## Tiêu chí chấp nhận
- [ ] Cho trước không gửi token · Khi gọi `POST /api/orders` · Thì trả **401**, không có đơn mới.
- [ ] Cho trước `qty` là **-2** · Khi gọi `POST /api/orders` · Thì trả **422**, không lưu đơn.

## Việc kỹ thuật
- Integration test bật server với **CSDL tạm trong thư mục tmp**. Viết test **đỏ trước**, sửa route, rồi xanh.
- Ca kiểm tối thiểu: 201 hợp lệ · 401 chưa đăng nhập · 422 qty âm · 422 đơn rỗng.
- Sau 201, `GET /api/orders/:id` thấy đủ món và đúng tổng.

## Nghiệm thu
- [ ] 4 ca kiểm trên xanh sau khi sửa (và đỏ trên mã gốc).
- [ ] `data/coffeepos.db` **không đổi một dòng** sau khi chạy test.

## Câu hỏi mở / giả định
- A2, A3, A5, A6 trong [docs/README.md](../README.md).
