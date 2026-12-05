# Database CoffeePOS (PostgreSQL demo trên VPS)

| File | Nội dung |
|---|---|
| `schema.sql` | Tạo bảng (chạy lại an toàn, chỉ tạo khi chưa có) |
| `seed-thang-11-2026.sql` | **Xóa sạch** dữ liệu rồi sinh dữ liệu mẫu 01–30/11/2026. Seed cố định nên chạy lại ra đúng bộ cũ |

> Schema này do Claude thiết kế theo đặc tả trong `docs/requirements/`. Nó **không phải** schema gốc của `coffee-pos-node` (SQLite). Khi có mã gốc cần đối chiếu lại.

## Chạy lại (từ máy bạn, Git Bash)

```bash
cd db
ssh root@42.96.2.64 "docker exec -i coffeepos-db psql -U coffeepos -d coffeepos -v ON_ERROR_STOP=1" < schema.sql
ssh root@42.96.2.64 "docker exec -i coffeepos-db psql -U coffeepos -d coffeepos -v ON_ERROR_STOP=1" < seed-thang-11-2026.sql
```

## Dữ liệu mẫu tháng 11/2026 (kết quả kiểm tra 2026-12-05)

| Mục | Giá trị |
|---|---|
| Đơn hàng | 4.771 đơn, 7.153 dòng món |
| TB đơn/ngày | 149 ngày thường · 183 cuối tuần (min 139, max 197) |
| Đơn lúc 7h–9h | 35,3% |
| Đơn hủy | 2,0% |
| Nguồn | Quầy 1: 43% · Quầy 2: 36% · GrabFood: 13% · ShopeeFood: 8% |
| Doanh thu (trừ đơn hủy) | 359.819.000đ · TB 76.983đ/đơn · 29,5% ly size L |
| Ca / chấm công | 327 ca · 219 lần chấm công (ca liền nhau gộp 1 lần), 3 lần quên ra ca |
| Két | 138 phiên: 136 đã đóng (gồm thiếu nhỏ ≤ 20.000đ và thừa), 2 thiếu > 20.000đ đã được quản lý duyệt |
| Bảng lương 2026-11 | 7 người (chủ quán không tính lương giờ) |

Kiểm tra toàn vẹn, tất cả bằng 0: tổng đơn lệch tổng dòng · đơn rỗng · sai đơn giá (giá + 6.000đ cho size L) · đơn tiền mặt không có két · chấm công chồng giờ · thu ngân khác két.

## Quy ước dữ liệu

- Nhân viên: `1` chủ quán (admin) · `2` quản lý · `3–5` thu ngân · `6–8` pha chế. Chưa có `password_hash`.
- Trạng thái đơn: `pending` Chờ pha · `preparing` Đang pha · `done` Hoàn tất · `cancelled` Đã hủy.
- Mã đơn: `CP-YYMMDD-NNNN`, ví dụ `CP-261115-0042`.
- Đơn GrabFood/ShopeeFood: `payment_method = app`, do thu ngân quầy 1 nhập, không vào két.
- Két: đầu ca 500.000đ; `expected_cash` = đầu ca + tiền mặt đã bán (trừ đơn hủy); `difference` = đếm − kỳ vọng.
- Lương: tăng ca = phần vượt 8 giờ mỗi lần chấm công, × 1,5. Lần quên ra ca không tính giờ (giả định C3, C5).
