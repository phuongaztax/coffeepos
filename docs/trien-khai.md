# Triển khai CoffeePOS web lên VPS + GitHub + domain

```
GitHub (push main) ──► GitHub Actions: lint · typecheck · test API · test E2E
                                         │ xanh
                                         ▼
                        build image Docker ──ssh (khóa deploy giới hạn)──► VPS 42.96.2.64
                                                                            /opt/coffeepos-web/deploy.sh
                                                                            ├─ nạp image, chạy container coffeepos-web
                                                                            ├─ kiểm tra /api/health
                                                                            └─ hỏng → tự quay về bản trước
Trình duyệt ──► http://coffeepos.soft-az.online:8088 ──► coffeepos-web ──► coffeepos-db (mạng coffeepos_default)
```

## Hiện trạng (2026-12-05)

| Mục | Giá trị |
|---|---|
| Địa chỉ | http://coffeepos.soft-az.online:8088 (khi DNS chưa chạy: http://42.96.2.64:8088) |
| Container | `coffeepos-web` (Docker project `coffeepos-web`), cổng `8088 → 3000`, giới hạn 320MB RAM |
| Thư mục VPS | `/opt/coffeepos-web/`: `docker-compose.yml`, `deploy.sh`, `.env` (chmod 600) |
| DB | `coffeepos-db` cũ, nối qua mạng `coffeepos_default` (không qua đường hầm) |
| Mật khẩu tài khoản | Đã đổi, mỗi người một mật khẩu riêng; xem file `tai-khoan.local.md` ở gốc dự án (không commit) |
| Dự án cầu lông | Không đụng. Cổng 80/443 vẫn thuộc `caulongaz-caddy-1` |

**Vì sao cổng 8088, không có https:** cổng 80/443 trên VPS đã thuộc dự án cầu lông. Chủ dự án chọn không sửa cấu hình của dự án đó, nên CoffeePOS chạy cổng riêng bằng http. Vì vậy cookie đăng nhập để `COOKIE_SECURE=false`.

> Muốn có https mà vẫn không đụng dự án cầu lông: chuyển DNS domain sang Cloudflare (miễn phí), bật proxy, dùng Origin Rule trỏ về cổng 8088. Khi đó đặt `COOKIE_SECURE: "true"` trong `deploy/docker-compose.yml`.

## Bước 1 — Trỏ domain (GoDaddy)

1. Vào https://dcc.godaddy.com → **My Products** → `soft-az.online` → **DNS** (Manage DNS).
2. **Add New Record**:
   - Type: **A**
   - Name: **coffeepos**
   - Value: **42.96.2.64**
   - TTL: 1/2 Hour (hoặc mặc định)
3. **Save**. Chờ 5–30 phút, kiểm tra: `nslookup coffeepos.soft-az.online 8.8.8.8` → phải ra `42.96.2.64`.
4. Mở http://coffeepos.soft-az.online:8088 (gõ đủ `http://` và `:8088`).

## Bước 2 — Đưa mã lên GitHub (làm một lần)

Trên máy bạn, trong thư mục dự án:

```bash
gh auth login          # chọn GitHub.com → HTTPS → Login with a web browser
gh repo create coffeepos --public --source . --remote origin --push
```

Kiểm tra trên trang repo: **không** được có `.env`, `web/.env.local`, `tai-khoan.local.md`.

## Bước 3 — Khai báo secrets cho deploy tự động (làm một lần)

Khóa deploy đã tạo sẵn ở `~/.ssh/coffeepos_deploy`. Trên VPS nó chỉ được chạy `/opt/coffeepos-web/deploy.sh` (không mở shell, không chuyển cổng).

```bash
gh secret set VPS_HOST --body "42.96.2.64"
gh secret set VPS_SSH_KEY < ~/.ssh/coffeepos_deploy
gh secret set VPS_KNOWN_HOSTS < ~/.ssh/coffeepos_known_hosts
```

Từ đây, mỗi lần `git push` lên `main`: Actions chạy test → xanh thì deploy → smoke test `/api/health` từ Internet.

## Migration CSDL

Bản mới cần bảng/cột mới thì **chạy migration trên DB VPS trước khi push** (file trong `db/migrations/`, viết kiểu chạy lại an toàn):

```bash
ssh root@42.96.2.64 "docker exec -i coffeepos-db psql -U coffeepos -d coffeepos -v ON_ERROR_STOP=1" < db/migrations/00X-ten.sql
```

Đã chạy: `001-web.sql`, `002-product-images.sql`, `003-thanh-toan-chuyen-khoan.sql` (2026-12-06).

## Chuyển khoản VietQR + SePay (REQ-011)

Biến trong `/opt/coffeepos-web/.env` (chmod 600, không commit): `BANK_BIN`, `BANK_NAME`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME`, `SEPAY_WEBHOOK_KEY`. Sửa xong chạy `docker compose up -d` trong `/opt/coffeepos-web`.

**Bản trải nghiệm** (đang bật, SePay Test mode): `PAYMENT_DEMO=true`, chưa có `BANK_BIN` → màn hóa đơn vẽ QR mẫu với BIN `000000` (không ngân hàng nào nhận, quét không chuyển được tiền) kèm nhãn "Bản trải nghiệm". Khi chạy thật: xóa `PAYMENT_DEMO`, điền `BANK_BIN`, `BANK_NAME`, `BANK_ACCOUNT_NO`, `BANK_ACCOUNT_NAME` thật.

Cấu hình bên SePay (my.sepay.vn → **Tích hợp Webhook** → Thêm webhook):

| Ô | Giá trị |
|---|---|
| Sự kiện | Có tiền vào |
| URL | `http://coffeepos.soft-az.online:8088/api/sepay/webhook` (đổi sang https khi xong Cloudflare) |
| Kiểu chứng thực | API Key — dán đúng `SEPAY_WEBHOOK_KEY` |
| Content-Type | application/json |

Thử: SePay → **Mô phỏng giao dịch**, nội dung `CP…` của một đơn đang chờ, đúng số tiền → màn hóa đơn đổi "Đã nhận tiền". Giao dịch không khớp xem ở `/doi-soat`.

## Việc thường dùng

| Việc | Cách làm |
|---|---|
| Deploy bản mới | `git push` lên `main` (hoặc tab Actions → **CI/CD web** → Run workflow) |
| Rollback | Tab Actions → **Rollback web** → Run workflow; hoặc trên VPS: `/opt/coffeepos-web/deploy.sh rollback` |
| Deploy tay từ máy (không qua GitHub) | `cd web && docker build -t coffeepos-web:latest . && docker save coffeepos-web:latest \| gzip \| ssh -i ~/.ssh/coffeepos_deploy root@42.96.2.64 deploy` |
| Xem trạng thái | `ssh -i ~/.ssh/coffeepos_deploy root@42.96.2.64 status` |
| Xem log | Trên VPS: `docker logs --tail 100 coffeepos-web` |
| Dừng / chạy lại | Trên VPS, trong `/opt/coffeepos-web`: `docker compose stop` / `docker compose up -d` |

## Lưu ý

- **Không build trên VPS** (1 CPU, 1GB RAM): image luôn build ở GitHub Actions hoặc máy dev.
- `deploy.sh` giữ bản trước với tag `coffeepos-web:previous`; chỉ xóa image cũ của CoffeePOS, không `docker prune`.
- Đổi mật khẩu một tài khoản: xem cách trong `web/README.md`; không dùng lại `coffee123` trên VPS.
- Khóa `~/.ssh/coffeepos_deploy` là bí mật: không commit, không gửi qua chat. Thu hồi: xóa dòng `coffeepos-deploy` trong `/root/.ssh/authorized_keys` trên VPS.
