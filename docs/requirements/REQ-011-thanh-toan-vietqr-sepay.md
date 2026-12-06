# REQ-011: Thanh toán chuyển khoản bằng VietQR, nhận kết quả qua SePay

- **Trạng thái:** Chờ nghiệm thu
- **Ưu tiên:** Cao
- **Tạo:** 2026-12-06
- **Cập nhật:** 2026-12-06
- **Liên quan:** REQ-008, BH-1 (server tự tính tiền), QP-1 (trạng thái đơn)

## Mô tả
Chủ dự án: "bổ sung tính năng thanh toán chuyển khoản cho hóa đơn, sử dụng VietQR để tạo mã thanh toán, tích hợp SePay để nhận kết quả giao dịch". Hiện chọn "Chuyển khoản" thì đơn coi như đã trả ngay, không có bước chờ tiền về.

## Người dùng / vai trò
- Thu ngân: tạo đơn chuyển khoản, cho khách quét mã, thấy kết quả.
- Khách: quét mã bằng app ngân hàng.
- Quản lý, chủ quán: đối soát giao dịch không khớp, xác nhận tay.
- SePay: gọi webhook báo tiền vào.

## Tiêu chí chấp nhận
- [x] Thu ngân chọn **Chuyển khoản** → **Thanh toán** → màn hình hiện mã VietQR có sẵn số tài khoản quán, **số tiền do máy chủ tính**, nội dung `CPxxxxxxxxxx` (không dấu gạch), và đồng hồ 10 phút.
- [x] Đơn chuyển khoản chưa nhận tiền **không** hiện ở Quầy pha.
- [x] SePay gọi webhook với đúng nội dung và **đúng số tiền** → đơn thành "đã thanh toán", vào cột Chờ pha; màn POS tự đổi sang "Đã nhận tiền" trong ≤ 3 giây.
- [x] Webhook sai/thiếu API Key → 401, không đổi gì.
- [x] SePay gửi lại cùng một giao dịch (trùng `id`) → trả thành công, không xử lý lần hai.
- [x] Tiền ra (`transferType = out`) hoặc khác số tài khoản quán → chỉ lưu, không đổi đơn.
- [x] Chuyển **thiếu hoặc thừa** → không tự xác nhận; giao dịch hiện ở màn **Đối soát chuyển khoản**.
- [x] Nội dung không khớp đơn nào, hoặc tiền về khi đơn đã hủy/hết hạn → hiện ở màn Đối soát.
- [x] Sau **10 phút** chưa có tiền → đơn tự hủy (lý do: hết hạn QR); POS báo "Hết hạn".
- [x] Thu ngân hủy được đơn đang chờ chuyển khoản.
- [x] Quản lý/chủ quán **xác nhận tay** được một đơn đang chờ hoặc ghép một giao dịch ở Đối soát vào đơn; lưu người xác nhận.
- [x] Báo cáo doanh thu không tính đơn chuyển khoản chưa thanh toán hoặc đã hủy.
- [x] Két tiền mặt không bị ảnh hưởng.

## Quy tắc nghiệp vụ
- Đơn chỉ vào Quầy pha khi tiền đã về. (chủ dự án chốt 2026-12-06)
- QR hết hạn sau 10 phút → tự hủy đơn. Tiền về muộn sau đó → vào Đối soát. (chủ dự án chốt)
- Chuyển thiếu/thừa → quản lý duyệt ở Đối soát, không tự xác nhận. Hoàn tiền làm ngoài hệ thống. (chủ dự án chốt)
- Khớp đơn: mã thanh toán trong nội dung chuyển khoản (không phân biệt hoa thường, bỏ khoảng trắng/dấu) **và** số tiền bằng đúng `orders.total`.
- Mã thanh toán = `CP` + mã đơn bỏ dấu gạch (vd `CP-261206-0042` → `CP2612060042`). (đề xuất)
- Webhook xác thực bằng header `Authorization: Apikey <khóa>`; khóa nằm trong `.env` trên VPS, không commit. (đề xuất)
- Mọi giao dịch SePay gửi về đều được lưu (bảng `bank_transactions`) để đối soát. (đề xuất)
- QR sinh tại máy chủ theo chuẩn VietQR/EMVCo, không gọi dịch vụ ảnh bên ngoài. (đề xuất)
- Bản trải nghiệm (`PAYMENT_DEMO=true`, chủ dự án chọn 2026-12-06): chưa có ngân hàng thật → QR mẫu BIN `000000` có nhãn "Bản trải nghiệm"; thử bằng Mô phỏng giao dịch của SePay.
- Đơn tiền mặt, đơn GrabFood/ShopeeFood: coi như đã thanh toán, không đổi luồng.

## Ngoài phạm vi
- Hoàn tiền tự động.
- Nhiều tài khoản ngân hàng.
- Thanh toán chuyển khoản cho đơn GrabFood/ShopeeFood.

## Kiểm thử
- `web/test/api/thanh-toan.test.ts`: mã thanh toán, chuỗi VietQR + CRC, bảng quyết định khớp giao dịch.
- `web/test/api/chuyen-khoan.test.ts`: webhook (sai khóa, trùng, thiếu/thừa, mã lạ, tiền ra), hết hạn 9/10 phút, xác nhận tay, đối soát, báo cáo.
- `web/test/e2e/chuyen-khoan.spec.ts`: QR → webhook → "Đã nhận tiền" → Quầy pha; hủy; hết hạn; quản lý duyệt chuyển thiếu.
- Chưa thử với SePay thật (đang Test mode).

## Câu hỏi mở
- SePay đang ở **Test mode** (tài khoản giả lập). Khi chạy thật cần: ngân hàng + số tài khoản + tên chủ tài khoản thật, và chuyển SePay sang Live.
- Webhook nên chạy https (chờ bước Cloudflare).
