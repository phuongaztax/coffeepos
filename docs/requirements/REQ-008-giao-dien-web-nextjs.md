# REQ-008: Giao diện web CoffeePOS bằng Next.js

- **Trạng thái:** Chờ nghiệm thu
- **Ưu tiên:** Cao
- **Tạo:** 2026-12-05
- **Cập nhật:** 2026-12-05
- **Liên quan:** BH-1..3, QP-1, QP-2, DC-1..3

## Mô tả
Người dùng yêu cầu: "Triển khai làm giao diện web bằng Next.js hoàn chỉnh", dùng PostgreSQL trên VPS (db/).

## Người dùng / vai trò
Thu ngân, pha chế, quản lý, chủ quán (admin).

## Tiêu chí chấp nhận
- [x] Đăng nhập theo tài khoản nhân viên; mỗi vai chỉ thấy và gọi được màn của mình (401 chưa đăng nhập, 403 sai vai).
- [x] Bán hàng: chọn món/size/số lượng → thanh toán → hóa đơn mã `CP-YYMMDD-NNNN`. Server tính tiền từ CSDL, size L +6.000đ, 1–50 ly/món, ≥ 1 món (422).
- [x] Quầy pha: 3 cột Chờ pha / Đang pha / Hoàn tất, nút Nhận, Hoàn tất, Hủy theo đúng sơ đồ QP-1 (409 bước cấm, 422 trạng thái lạ).
- [ ] Sản phẩm: chỉ admin sửa giá, thêm món, ngừng bán.
- [ ] Ca làm: quản lý xếp ca, chặn chồng giờ (409); chấm công Vào/Ra ca, không vào hai lần (409), ra khi chưa vào (422).
- [x] Két: mở két, đóng két, tiền kỳ vọng do server tính, thiếu > 20.000đ chờ quản lý duyệt.
- [x] Lương: quản lý tạo bảng lương theo kỳ (bắt buộc kỳ), tính từ chấm công.
- [x] Báo cáo: doanh thu, số đơn, theo ngày, giờ, món, nguồn.
- [x] Mã đơn không trùng khi nhiều máy bán cùng lúc.

- Hai mục chưa đánh dấu đã có giao diện + ràng buộc (chồng giờ chặn bằng ràng buộc EXCLUDE trong DB → 409) nhưng chưa chạy thử tự động.
- Kết quả kiểm tra: `web/README.md` mục "Đã kiểm tra".

## Quy tắc nghiệp vụ
- Theo các ticket liên quan và giả định A*, B*, C*.

## Ngoài phạm vi
- Deploy công khai (chờ người dùng chọn nơi deploy).
- Tích hợp API GrabFood / ShopeeFood.

## Câu hỏi mở
- Đề bài 7-8 dùng HTML + Bootstrap + `node:sqlite`; Next.js + PostgreSQL là bản riêng theo yêu cầu người dùng, không thay mã `coffee-pos-node`.
- Deploy ở đâu: VPS (cùng máy, cổng riêng) hay Vercel (cần mở DB ra ngoài)?
