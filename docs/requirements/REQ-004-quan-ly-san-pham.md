# REQ-004: Quản lý sản phẩm (sửa giá, thêm món)

> **Đã hủy 2026-12-05:** viết từ giả định trước khi có đề bài chính thức (PDF buổi 7-8). Xem BH-3.

- **Trạng thái:** Đã hủy
- **Ưu tiên:** Trung bình
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Thay bằng:** BH-3
- **Liên quan:** REQ-001, REQ-002, REQ-007

## Mô tả
Chủ quán sửa giá bán và thêm món ở màn Sản phẩm. Giá ở đây là nguồn duy nhất để tính tiền khi bán.

## Người dùng / vai trò
Chủ quán (admin). Không vai trò nào khác được sửa.

## Tiêu chí chấp nhận
- [ ] Admin sửa giá món → đơn tạo **sau đó** tính theo giá mới.
- [ ] Đơn đã tạo **trước** khi sửa giá giữ nguyên tổng tiền cũ.
- [ ] Admin thêm món → món xuất hiện ở `checkout.html` để chọn.
- [ ] Không phải admin → không thấy / không gọi được chức năng sửa (REQ-001).

## Quy tắc nghiệp vụ
- Chỉ admin được sửa giá và thêm món.
- `order_items` lưu đơn giá tại thời điểm bán (đề xuất), để đổi giá không làm sai đơn cũ.

## Ngoài phạm vi
- Xóa / ẩn món, danh mục, hình ảnh món.

## Câu hỏi mở
- Có cần xóa hoặc tạm ngưng bán một món không?
- Khi thêm món cần những thông tin gì (tên, giá, danh mục, size)?
