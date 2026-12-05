# REQ-001: Đăng nhập và phân quyền theo vai trò

> **Đã hủy 2026-12-05:** viết từ giả định trước khi có đề bài chính thức (PDF buổi 7-8). Xem BH-2, QP-1.

- **Trạng thái:** Đã hủy
- **Ưu tiên:** Cao
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Thay bằng:** BH-2, QP-1
- **Liên quan:** REQ-002, REQ-004

## Mô tả
Chỉ nhân viên đã đăng nhập mới được dùng hệ thống. Mỗi vai trò chỉ làm được đúng việc của mình: thu ngân bán hàng, pha chế nhận đơn, chủ quán sửa giá và thêm món.

## Người dùng / vai trò
| Vai trò | Số người | Được làm |
|---|---|---|
| Thu ngân | 3 | Bán hàng tại quầy, in hóa đơn |
| Pha chế | 3 | Nhận đơn ở màn quầy pha |
| Chủ quán (admin) | 1 | Sửa giá, thêm món |
| Quản lý | 1 | Việc của thu ngân (đề xuất) |

## Hiện trạng (lỗi đã biết)
- `POST /api/orders` trong server.js **không gọi `authorize()`** → người chưa đăng nhập vẫn tạo được đơn.

## Tiêu chí chấp nhận
- [ ] Gọi `POST /api/orders` khi chưa đăng nhập → trả 401, không có dòng mới trong `orders`.
- [ ] Pha chế đã đăng nhập gọi `POST /api/orders` → trả 403 (đề xuất, xem câu hỏi mở).
- [ ] Người không phải admin gọi API sửa giá / thêm món → trả 403, dữ liệu không đổi.
- [ ] Admin sửa giá / thêm món → thành công.

## Quy tắc nghiệp vụ
- Phân biệt **xác thực** (đã đăng nhập chưa → 401) và **phân quyền** (đúng vai trò chưa → 403).
- Quyền tạo đơn: Thu ngân, Quản lý (đề xuất).

## Ngoài phạm vi
- Quản lý tài khoản nhân viên (tạo, khóa, đổi mật khẩu).

## Câu hỏi mở
- Luật ghi "chỉ **nhân viên đã đăng nhập** mới tạo được đơn", nhưng phần vai trò chỉ giao việc tạo đơn cho thu ngân. Pha chế có được tạo đơn không? Đang giả định **không**.
- Quản lý có chức năng riêng nào không (báo cáo, hủy đơn...)? Đang giả định chỉ làm việc của thu ngân.
- Chủ quán có bán hàng tại quầy không?
