# CoffeePOS web (Next.js + PostgreSQL)

Giao diện web CoffeePOS chạy trên PostgreSQL ở VPS (xem `../db/` và `../docs/huong-dan-postgresql.md`). Đặc tả: `../docs/requirements/REQ-008-giao-dien-web-nextjs.md`.

> Đây là bản riêng theo yêu cầu, **không thay** mã nộp bài `coffee-pos-node` (HTML + Bootstrap + `node:sqlite`).

## Chạy trên máy

1. Mở đường hầm SSH tới DB (task VS Code **DB: mở SSH tunnel**), cổng local `55433`.
2. Tạo `web/.env.local` theo `env.example`:
   ```
   DATABASE_URL=postgresql://coffeepos:<DB_PASSWORD>@127.0.0.1:55433/coffeepos
   SESSION_SECRET=<chuỗi ngẫu nhiên ≥ 32 ký tự>
   ```
3. Lần đầu, chạy migration (thêm mật khẩu đăng nhập + bộ đếm mã đơn):
   `ssh root@42.96.2.64 "docker exec -i coffeepos-db psql -U coffeepos -d coffeepos" < ../db/migrations/001-web.sql`
4. `npm ci` rồi `npm run dev` (hoặc `npm run build && npm start`) → http://localhost:3000

## Tài khoản

DB VPS (dùng chung cho bản chạy trên máy và bản trên VPS) **đã đổi mật khẩu riêng từng người** ngày 2026-12-05: xem `tai-khoan.local.md` ở gốc dự án (không commit). DB kiểm thử vẫn dùng `coffee123`.

Đổi mật khẩu một người (chạy trong `web/`, rồi đưa câu SQL in ra vào Adminer/SQLTools):

```bash
node -e "console.log(`UPDATE users SET password_hash='${require('bcryptjs').hashSync(process.argv[1],10)}' WHERE username='${process.argv[2]}';`)" 'MatKhauMoi' thungan1
```


| Tài khoản | Vai | Vào thẳng |
|---|---|---|
| `chuquan` | Chủ quán (admin) | Báo cáo · được sửa giá món |
| `quanly` | Quản lý | Báo cáo · xếp ca · duyệt két · bảng lương |
| `thungan1..3` | Thu ngân | Bán hàng · két · chấm công |
| `phache1..3` | Pha chế | Quầy pha · chấm công |

## Màn hình

| Đường dẫn | Việc | Ticket |
|---|---|---|
| `/ban-hang` | Chọn món, size M/L (+6.000đ), số lượng 1–50, nguồn đơn, thanh toán → hóa đơn | BH-1..3, DC-2 |
| `/hoa-don/[mã]` | Hóa đơn, in được; đơn chuyển khoản hiện mã VietQR, tự đổi "Đã nhận tiền" khi SePay báo | BH-1, REQ-011 |
| `/quay-pha` | 3 cột Chờ pha / Đang pha / Hoàn tất, tự cập nhật 5 giây | QP-1 |
| `/don-hang` | Tra cứu đơn theo ngày, trạng thái, nguồn, mã | |
| `/ket` | Mở két, đóng két (server tính tiền kỳ vọng), quản lý duyệt thiếu > 20.000đ | DC-1 |
| `/cham-cong` | Vào ca / Ra ca, lịch sử; quản lý xem tất cả | QP-2 |
| `/ca-lam` | Lịch ca theo tuần, quản lý xếp/xóa ca, chặn chồng giờ | QP-2 |
| `/san-pham` | Bảng giá; admin sửa giá, thêm món, ngừng bán | |
| `/luong` | Tạo bảng lương theo kỳ, tăng ca × 1,5 | DC-3 |
| `/bao-cao` | Doanh thu, số đơn, theo ngày, giờ, món, nguồn, thanh toán | |
| `/doi-soat` | Quản lý: giao dịch SePay không tự khớp, đơn đang chờ chuyển khoản | REQ-011 |

## API (dùng cho test/smoke)

Đăng nhập lấy token rồi gửi `Authorization: Bearer <token>` (hoặc dùng cookie).

| Method | Đường dẫn | Mã trả về |
|---|---|---|
| GET | `/api/health` | 200 / 503 khi DB lỗi |
| POST | `/api/login` `{username,password}` | 200 `{token,user}` / 401 |
| POST | `/api/logout` | 200 |
| POST | `/api/orders` `{source,paymentMethod,items:[{productId,size,qty}]}` | 201 / 401 / 403 / 422 |
| GET | `/api/orders?date=&status=&source=&q=&page=` | 200 |
| GET | `/api/orders/{id hoặc mã}` | 200 / 404 |
| PATCH | `/api/orders/{id}/status` `{status}` | 200 / 403 / 409 bước cấm hoặc chưa trả tiền / 422 trạng thái lạ |
| GET | `/api/orders/{id hoặc mã}/payment` | 200 trạng thái tiền + chuỗi VietQR / 404 |
| POST | `/api/orders/{id}/payment` `{action:"confirm"}` (quản lý, chủ quán) | 200 / 403 / 409 |
| POST | `/api/sepay/webhook` header `Authorization: Apikey <SEPAY_WEBHOOK_KEY>` | 200 `{success:true}` / 401 / 422 |
| POST | `/api/bank-transactions/{id}` `{action:"confirm-order"\|"resolve", note}` (quản lý, chủ quán) | 200 / 403 / 409 |
| GET | `/api/reports?month=YYYY-MM` (quản lý, chủ quán) | 200 / 422 |

Server bỏ qua mọi giá/tổng tiền client gửi.

## Cấu trúc

```
src/
├── proxy.ts                 chặn trang khi chưa đăng nhập, chuyển / về trang theo vai
├── lib/
│   ├── domain/              luật nghiệp vụ thuần (không DB) — chỗ để viết unit test
│   │   don-hang.ts · trang-thai.ts · dong-ca.ts · luong.ts
│   ├── services/            truy vấn PostgreSQL theo từng nghiệp vụ
│   ├── auth.ts · session.ts JWT trong cookie httpOnly / Bearer
│   └── db.ts · api.ts · errors.ts · roles.ts · format.ts
├── components/              ui.tsx · charts.tsx (biểu đồ không thư viện) · sidebar · submit-button
└── app/
    ├── dang-nhap/ · khong-co-quyen/
    ├── (app)/               các màn hình ở bảng trên
    └── api/                 route handlers
```

## Đã kiểm tra (2026-12-05)

- `npm run build` sạch lỗi TypeScript.
- API: 401 (chưa đăng nhập, sai mật khẩu), 403 (pha chế tạo đơn, thu ngân bấm Nhận), 422 (0 ly, 51 ly, đơn rỗng, tiền mặt khi chưa mở két, trạng thái lạ), 409 (Chờ pha → Hoàn tất, Hoàn tất → Hủy), 404; size L tính 25.000 + 6.000 = 31.000đ dù client gửi `price: 1`.
- 20 đơn gửi đồng thời → 20 mã khác nhau.
- Trình duyệt Chrome (Playwright): mở két → bán đơn tiền mặt → hóa đơn → vào ca (nút Vào ca khóa) → ra ca → đóng két thiếu 30.000đ → chờ duyệt → quản lý duyệt → tạo bảng lương 11/2026 (7 người).
- Dữ liệu thử đã xóa, DB trở về đúng số liệu seed.

Chưa có: deploy.

## Kiểm thử tự động

Cần Docker Desktop. Test dùng **PostgreSQL riêng** (container `coffeepos-test-db`, `127.0.0.1:55434`, DB `coffeepos_test`, dữ liệu trên tmpfs), không đụng DB trên VPS.

```bash
cd web
npm ci
npx playwright install chromium     # lần đầu
npm run test:db:up                  # bật DB test
npm test                            # build → test API (Vitest + Supertest) → Playwright
npm run test:db:down                # tắt DB test
```

Chạy lẻ (sau khi đã `npm run build`): `npm run test:api`, `npm run test:e2e`. Kiểm tra mã: `npm run lint`, `npm run typecheck`.

- Mỗi lần chạy, DB test bị xóa sạch rồi dựng lại từ `db/schema.sql` + `test/fixtures/seed-test.sql` + `db/migrations/001-web.sql`.
- Chốt an toàn: từ chối chạy nếu tên DB không kết thúc bằng `_test`, không phải localhost (ngoài CI), hoặc là cổng 55433/5433 của DB thật; sau khi bật server còn kiểm tra DB đang có 0 đơn.
- Đổi DB test: đặt biến `TEST_DATABASE_URL`.
- Server test: `next start` cổng 3101 (API) và 3102 (Playwright), nhận `DATABASE_URL` của DB test (ghi đè `.env.local`).

| File | Nội dung |
|---|---|
| `test/api/orders.test.ts` | Đặt 2 bạc xỉu = 70.000đ, bỏ qua giá client, từ chối 0 ly / 51 ly / món không tồn tại / ngừng bán mà không ghi DB, 401/403, luồng trạng thái, mã đơn không trùng |
| `test/api/menu.test.ts` | `todo`: repo chưa có API menu |
| `test/e2e/dat-mon.spec.ts` | Menu (tìm, lọc), thêm món, đổi số lượng, tổng tiền, thanh toán, mã đơn, giỏ trống — chạy desktop + điện thoại |
| `test/e2e/nhan-vien.spec.ts` | Quản lý tìm đơn theo mã → Nhận pha → tải lại vẫn "Đang pha" |
| `test/e2e/loi-ngung-ban.spec.ts` | Món bị tắt bán khi đang trong giỏ → báo lỗi, giữ giỏ, không tạo đơn |

## Triển khai

Bản chạy thật: http://coffeepos.soft-az.online:8088 (Docker trên VPS, deploy tự động qua GitHub Actions). Hướng dẫn: [docs/trien-khai.md](../docs/trien-khai.md).
