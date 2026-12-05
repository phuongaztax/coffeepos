# BH-1: Tổng đơn tính từ giá trong CSDL, đúng tới từng đồng

- **Trạng thái:** Đã chốt
- **Loại · Ưu tiên · Điểm:** Story · Cao · 3
- **Bài:** 1 (dễ)
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-2, BH-3

## User story
Là **thu ngân CoffeePOS**, tôi muốn **thấy tổng tiền đúng khi bấm Thanh toán**, để **không thu sai tiền khách**.

## Tiêu chí chấp nhận
- [ ] Cho trước 2 cà phê sữa đá 29.000đ, 1 bạc xỉu 35.000đ · Khi tạo đơn · Thì tổng **93.000đ**.
- [ ] Cho trước số lượng một món là **0** hoặc **51** · Khi tạo đơn · Thì báo **"Số lượng từ 1 đến 50"**.

## Việc kỹ thuật
- Tách phép tính tổng khỏi route `POST /api/orders` thành hàm `tongTienDon()` trong `lib/don-hang.js`.
- Thiết kế test case bằng **phân vùng tương đương** và **giá trị biên** cho số lượng (ghi vào `docs/test-case.md`).
- Unit test bằng `node --test`, gọi thẳng `tongTienDon()`, không bật server.

## Nghiệm thu
- [ ] Bảng test case ≥ 10 ca, ghi rõ vùng và biên.
- [ ] `npm test` xanh.
- [ ] Sửa `<` thành `≤` (hoặc ngược lại) trong điều kiện số lượng → có test đỏ.

## Quy tắc nghiệp vụ
- Mỗi món 1–50 ly mỗi đơn; đơn ≥ 1 món.
- Thay đổi giữa chừng: **size L +6.000đ/ly** → test cũ phải đỏ đúng chỗ cần sửa (xem giả định A4).

## Câu hỏi mở / giả định
- Xem mục "Giả định bài 1" trong [docs/README.md](../README.md): A1, A4, A5, A7.
