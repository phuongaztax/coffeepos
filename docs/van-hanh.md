# Vận hành CoffeePOS

Đề yêu cầu: *"Chỗ nào đề không nói, tự đặt giả định và ghi vào docs/van-hanh.md"* (bài 2, bài 3) và ghi số đo rollback, ảnh cảnh báo (QP-5).

## Giả định bài 2 — quầy pha, ca làm, deploy

| Mã | Giả định | Ticket |
|---|---|---|
| B1 | Vai được bấm: **Pha chế** Nhận (Chờ pha → Đang pha) và Hoàn tất (Đang pha → Hoàn tất). **Thu ngân, Quản lý** Hủy (Chờ pha → Đã hủy). Đề chỉ nói pha chế "Nhận, Hoàn tất", không nói ai hủy. | QP-1 |
| B2 | Chuỗi trạng thái không thuộc 4 giá trị → **422**. Bước không có trong sơ đồ (lùi lại, giữ nguyên, hủy khi đã Đang pha/Hoàn tất) → **409**. Đơn không tồn tại → **404**. Sai vai trò → **403**. | QP-1 |
| B3 | Đơn **Đang pha** cũng không hủy được (luật: chỉ hủy khi còn Chờ pha). | QP-1 |
| B4 | Ca là khoảng nửa mở `[bắt đầu, kết thúc)`: ca kết thúc 12:00 nối ca bắt đầu 12:00 là hợp lệ. | QP-2 |
| B5 | "Cuối tuần" = **Thứ Bảy và Chủ nhật**. Ca tối 17:00–22:00 theo cùng luật không chồng giờ. | QP-2 |
| B6 | Người duyệt production = tài khoản GitHub của chủ quán, đặt là *required reviewer* của environment `production`. | QP-4 |
| B7 | Merge trên GitHub tạo commit mới trên `main`, nên mã commit có thể khác bản preview. Đối chiếu bằng cách job production ghi lại **SHA của PR head đã preview** và deploy đúng SHA đó. *Cần chốt khi làm QP-4.* | QP-4 |
| B8 | Lịch chạy của GitHub Actions tối thiểu 5 phút và hay trễ, nên **không đạt yêu cầu "báo sau 2 phút"**. Chọn **Uptime Kuma**: kiểm `/api/health` mỗi 60 giây, báo Telegram khi 2 lần liên tiếp lỗi. | QP-5 |
| B9 | **Rủi ro đã biết:** trên Vercel chỉ ghi được vào `/tmp` và dữ liệu không bền, nên SQLite trên Vercel có thể mất dữ liệu giữa các lần chạy. Rollback chỉ đưa **code** về bản trước, không khôi phục dữ liệu. Ngoài phạm vi bài, ghi lại để chủ quán biết. | QP-4, QP-5 |

## Giả định bài 3 — đóng ca, lương, vận hành

| Mã | Giả định | Ticket |
|---|---|---|
| C1 | "Tiền mặt đã bán" = tổng các đơn **thanh toán tiền mặt**, **không bị hủy**, tạo trong phiên `cash_sessions` đang mở của quầy đó. Đơn app không tính vào két. | DC-1 |
| C2 | Bảng quyết định (chênh = đếm − kỳ vọng): `= 0` khớp · `−20.000 ≤ chênh < 0` ghi chú · `< −20.000` **Chờ quản lý duyệt** · `> 0` thừa, ghi nhận. Thiếu **đúng** 20.000đ chỉ ghi chú. **Chờ chủ quán ký.** | DC-1 |
| C3 | Tăng ca = phần vượt **8 giờ trong một lần chấm công**, nhân 1,5. Đúng 8 giờ thì không có tăng ca; 8 giờ 1 phút thì có 1 phút tăng ca. Giờ tính theo phút. | DC-3 |
| C4 | Ca qua nửa đêm (22:00–02:00) tính **4 giờ** vào kỳ lương của **giờ vào ca**. | DC-3 |
| C5 | Quên ra ca: lần đó **không tính giờ** và được đánh dấu "cần quản lý sửa". Hệ thống không tự đặt giờ ra. | DC-3 |
| C6 | Đề DC-2 ghi 200 request, nhưng thay đổi giữa chừng (quầy thứ 3) nâng lên **300 đơn**. Test đồng thời dùng 300. | DC-2 |
| C7 | "Production clone" cho regression đêm = bản deploy từ `main` với **CSDL seed demo**, không dùng dữ liệu thật. | DC-5 |
| C8 | DORA: *deploy lỗi* = deploy production bị rollback hoặc có issue nhãn `incident` trong 24 giờ. *Thời gian khôi phục* = từ lúc mở issue `incident` tới lúc `/api/health` 200 trở lại. | DC-5 |

## Số đo (điền khi làm)

### Rollback (QP-5)
| Lần | Bản lỗi (commit) | Lúc phát hiện | Lúc chạy `vercel rollback` | Lúc `/api/health` 200 | Tổng thời gian |
|---|---|---|---|---|---|
| 1 | | | | | |

### Cảnh báo Telegram (QP-5)
- Cách làm hỏng `/api/health` trên preview: _…_
- Lúc hỏng: _…_ · Lúc nhận tin: _…_
- Ảnh tin nhắn: _…_

### Pipeline (DC-4)
| PR | Thời gian pipeline | Độ phủ `lib/` |
|---|---|---|
| | | |
