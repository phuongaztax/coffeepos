# REQ-006: Nhập đơn GrabFood / ShopeeFood

> **Đã hủy 2026-12-05:** viết từ giả định trước khi có đề bài chính thức (PDF buổi 7-8). Xem DC-2 (không có ticket riêng).

- **Trạng thái:** Đã hủy
- **Ưu tiên:** Thấp
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Thay bằng:** DC-2 (không có ticket riêng)
- **Liên quan:** REQ-002, REQ-005

## Mô tả
Quán nhận đơn từ GrabFood và ShopeeFood. Đơn cần đi vào hệ thống để pha chế làm và để tính doanh thu.

Cách làm (đề xuất): thu ngân nhập tay đơn từ app vào CoffeePOS. Khách đã trả tiền qua app nên không thu tiền tại quầy.

## Người dùng / vai trò
Thu ngân.

## Tiêu chí chấp nhận
- [ ] Thu ngân tạo được đơn và ghi nguồn là GrabFood hoặc ShopeeFood (đề xuất).
- [ ] Đơn này hiện ở màn quầy pha giống đơn tại quầy.
- [ ] Đơn này tuân theo cùng luật: ≥ 1 món, 1–50 ly/món.

## Quy tắc nghiệp vụ
- Không thu tiền tại quầy cho đơn app (đề xuất).

## Ngoài phạm vi
- Tích hợp API tự động với GrabFood / ShopeeFood.

## Câu hỏi mở
- Đơn app tính theo giá tại quầy hay giá trên app (thường cao hơn)?
- Có cần nhập mã đơn của app để đối soát không?
- Có thật sự chỉ nhập tay, hay muốn tích hợp tự động?
