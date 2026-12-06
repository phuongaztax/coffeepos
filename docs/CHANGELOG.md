# Nhật ký thay đổi đặc tả

## 2026-12-06
- Thêm REQ-012: DB local cho máy dev, môi trường staging (cổng 8089), bảo vệ nhánh, migration tự chạy + kiểm tra đúng DB khi deploy.
- Thêm REQ-011: thanh toán chuyển khoản bằng VietQR, nhận kết quả qua webhook SePay. Chốt: đơn chỉ vào Quầy pha khi tiền về; QR hết hạn 10 phút tự hủy; chuyển thiếu/thừa → quản lý duyệt ở Đối soát.
- Thêm REQ-010: chủ quán sửa tên, nhóm món (sửa lỗi gõ).
- Thêm REQ-009: tải ảnh sản phẩm (chủ quán, lưu PostgreSQL, ≤ 1MB) và trang `/huong-dan`.
- Sửa lỗi bán hàng sập khi thêm món trên http (`crypto.randomUUID`).

## 2026-12-05 (6)
- Triển khai web lên VPS: container `coffeepos-web` cổng 8088 (http), domain `coffeepos.soft-az.online`, CI/CD GitHub Actions + rollback. Đổi mật khẩu mọi tài khoản trên DB VPS. Xem `docs/trien-khai.md`.

## 2026-12-05 (5)
- REQ-008: thêm kiểm thử tự động (22 test API, 6 test Playwright) trên PostgreSQL test riêng. Chưa có trong repo: API menu, trang khách tự đặt, trạng thái CONFIRMED, thông tin khách, GitHub Actions.

## 2026-12-05 (4)
- REQ-008 chuyển "Chờ nghiệm thu": đủ 10 màn hình + API; 7/9 tiêu chí đã chạy thử (xem `web/README.md`).

## 2026-12-05 (3)
- Thêm REQ-008: giao diện web Next.js trên PostgreSQL (VPS), làm song song với mã đề bài.

## 2026-12-05 (2)
- Có đề bài chính thức (PDF buổi 7-8): chuyển đặc tả sang **15 ticket theo mã của đề**: BH-1..5, QP-1..5, DC-1..5.
- Hủy REQ-001..007 (viết từ giả định trước khi có đề), mỗi file ghi rõ ticket thay thế.
- Sửa giả định sai so với đề:
  - Dữ liệu sai trả **422** (trước ghi 400).
  - Pha chế có **Nhận / Hoàn tất**, đơn có 4 trạng thái (trước giả định "chỉ xem").
  - Quản lý có việc riêng: xếp ca, xem chấm công, duyệt chênh lệch, tạo bảng lương (trước ghi "chưa có use case").
  - Thêm vai Kỹ thuật; chủ quán duyệt bản mới trước khi lên production.
- Thêm `van-hanh.md` (giả định bài 2, 3 + chỗ ghi số đo), khung `test-case.md`, sơ đồ trạng thái đơn.

## 2026-12-05
- Thêm REQ-001..007 từ mô tả hệ thống bài 1 (nay đã hủy, xem mục trên).
