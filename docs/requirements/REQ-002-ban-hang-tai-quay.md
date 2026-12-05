# REQ-002: Bán hàng tại quầy

> **Đã hủy 2026-12-05:** viết từ giả định trước khi có đề bài chính thức (PDF buổi 7-8). Xem BH-1, BH-2, BH-3.

- **Trạng thái:** Đã hủy
- **Ưu tiên:** Cao
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Thay bằng:** BH-1, BH-2, BH-3
- **Liên quan:** REQ-001, REQ-003, REQ-004, REQ-005

## Mô tả
Thu ngân bán một đơn tại quầy từ đầu đến khi in hóa đơn. Quán có 2 quầy thu ngân, khoảng 150 đơn/ngày, cao điểm 7h–9h sáng.

Luồng:
1. `checkout.html`: chọn món, số lượng, size.
2. Bấm **Thanh toán** → `POST /api/orders`.
3. Server tính tổng tiền, lưu `orders` và `order_items`.
4. `receipt.html` in hóa đơn mã `CP-…`.

Sơ đồ: [sequence-ban-hang.puml](../diagrams/sequence-ban-hang.puml)

## Người dùng / vai trò
Thu ngân (và Quản lý, đề xuất).

## Hiện trạng (lỗi đã biết)
- `qty` âm vẫn trả 201 (integration test buổi 6 đã bắt được).
- Tổng tiền tính theo `price` **do trình duyệt gửi lên**, không phải giá trong DB.

## Tiêu chí chấp nhận
- [ ] Đơn hợp lệ → trả 201, có mã `CP-…`, lưu đủ 1 dòng `orders` và các dòng `order_items`.
- [ ] Đơn không có món nào → trả 400, không lưu gì.
- [ ] Một món có `qty` = 0, âm, hoặc > 50 → trả 400, không lưu gì.
- [ ] `qty` = 1 và `qty` = 50 → được chấp nhận (biên).
- [ ] Trình duyệt gửi `price` sai (vd. 1đ) → tổng tiền vẫn tính theo giá trong DB.
- [ ] Hóa đơn in ra có mã `CP-…` và tổng tiền khớp với tổng đã lưu.
- [ ] Đơn vừa tạo hiện ở màn quầy pha (REQ-005).

## Quy tắc nghiệp vụ
- Đơn phải có ít nhất 1 món.
- Mỗi món 1–50 ly trong một đơn.
- Giá bán lấy từ màn Sản phẩm (DB), server bỏ qua giá client gửi.
- Tổng = Σ (giá món theo size × số lượng). Phụ thu size: xem REQ-003.
- Kiểm tra hợp lệ phải xong **trước** khi ghi DB.

## Ngoài phạm vi
- Hình thức thanh toán (tiền mặt, chuyển khoản, QR).
- Hủy / sửa đơn sau khi đã thanh toán, in lại hóa đơn.
- Đơn từ app giao hàng: xem REQ-006.

## Câu hỏi mở
- Có những hình thức thanh toán nào? Có cần ghi lại không?
- Có cần hủy đơn hoặc in lại hóa đơn không, và ai được làm?
- Mã `CP-…` có định dạng cụ thể nào (vd. theo ngày, theo quầy)?
