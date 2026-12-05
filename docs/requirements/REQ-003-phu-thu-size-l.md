# REQ-003: Phụ thu size L +6.000đ

> **Đã hủy 2026-12-05:** viết từ giả định trước khi có đề bài chính thức (PDF buổi 7-8). Xem BH-1 (mục thay đổi giữa chừng).

- **Trạng thái:** Đã hủy
- **Ưu tiên:** Cao
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Thay bằng:** BH-1 (mục thay đổi giữa chừng)
- **Liên quan:** REQ-002, REQ-004, REQ-007

## Mô tả
Thay đổi giữa chừng: món chọn size L được cộng 6.000đ vào giá. Các test cũ phải chỉ ra được chỗ nào cần sửa (test nào fail khi đổi luật).

## Người dùng / vai trò
Thu ngân (chọn size), Chủ quán (đặt ra luật giá).

## Tiêu chí chấp nhận
- [ ] Món giá 30.000đ, size L, `qty` = 2 → thành tiền 72.000đ.
- [ ] Cùng món, size thường → thành tiền 60.000đ.
- [ ] Hóa đơn và `order_items` ghi đúng size và đơn giá đã cộng phụ thu.
- [ ] Khi áp dụng luật mới, các test cũ có giả định giá size L = giá gốc phải **fail**, chỉ ra chỗ cần sửa.

## Quy tắc nghiệp vụ
- Giá size L = giá món + 6.000đ, cộng trên mỗi ly.
- Các size khác giữ giá gốc (đề xuất).
- Mức 6.000đ cố định trong cấu hình, admin chưa sửa được trên giao diện (đề xuất).

## Ngoài phạm vi
- Giá riêng cho từng món theo size.

## Câu hỏi mở
- Có những size nào (S/M/L)? Size S có rẻ hơn không?
- Mức 6.000đ áp dụng cho mọi món hay có món ngoại lệ?
- Admin có cần sửa được mức phụ thu không?
