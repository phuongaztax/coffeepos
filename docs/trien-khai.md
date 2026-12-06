# Triển khai CoffeePOS web lên VPS + GitHub + domain

```
feature/<mã> ──PR──► staging ──PR (chủ quán merge)──► main
     │                  │                               │
  máy dev:           CI test ─xanh─► deploy STAGING     CI test ─xanh─► deploy PRODUCTION
  DB local 55435     :8089, DB coffeepos_staging        :8088, DB coffeepos
                                   │                               │
                     deploy.sh <môi trường>: nạp image → migrate (từ chối nếu sai DB)
                     → chạy → /api/health (đúng DB + đủ migration) → hỏng thì quay về bản trước
```

## Quy trình làm tính năng (REQ-012)

1. Tạo nhánh từ `staging`: `git checkout staging && git pull && git checkout -b feature/REQ-xxx-ten`.
2. Làm trên máy với **DB local**: `cd web && npm run db:dev:up && npm run db:dev:reset && npm run dev`. `npm run dev` luôn dùng `coffeepos_dev` (cổng 55435), không chạm DB thật.
3. Migration mới: thêm file `db/migrations/00X-ten.sql` (chỉ thêm, chạy lại an toàn). **Không chạy tay trên VPS** — deploy tự chạy.
4. Push nhánh → mở PR vào `staging` → CI xanh → merge → tự deploy **staging** http://coffeepos.soft-az.online:8089.
5. Kiểm tra trên staging → mở PR `staging` → `main` → **chủ quán bấm merge** → tự deploy **production**.

`main` và `staging` được bảo vệ: chỉ merge qua PR có CI `test` xanh, không push thẳng.

| Môi trường | Nhánh | Địa chỉ | DB | Thư mục VPS |
|---|---|---|---|---|
| Dev | `feature/*` | http://localhost:3000 | `coffeepos_dev` (Docker trên máy) | — |
| Staging | `staging` | http://coffeepos.soft-az.online:8089 | `coffeepos_staging` (bản sao production) | `/opt/coffeepos-staging/` |
| Production | `main` | http://coffeepos.soft-az.online:8088 | `coffeepos` | `/opt/coffeepos-web/` |

**Kiểm tra đúng DB:** mỗi môi trường khai báo `EXPECTED_DB` trong compose. Bộ chạy migration và `/api/health` so với tên DB thật; sai → migrate từ chối / health 503 → deploy dừng, giữ bản cũ. Smoke test của CI còn kiểm `"env"` trong health đúng môi trường.

**Làm mới dữ liệu staging từ production** (trên VPS, xóa sạch staging):

```bash
docker stop coffeepos-staging
docker exec coffeepos-db sh -c 'dropdb -U coffeepos coffeepos_staging && createdb -U coffeepos coffeepos_staging && pg_dump -U coffeepos coffeepos | psql -q -U coffeepos -d coffeepos_staging'
docker start coffeepos-staging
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

Từ REQ-012: **deploy tự chạy migration** (`web/scripts/migrate.mjs` trong image, bảng `schema_migrations`), trước khi đổi bản. Migration hỏng → giữ nguyên bản đang chạy. Viết migration kiểu chỉ thêm, chạy lại an toàn, để rollback về image cũ vẫn chạy được.

Chạy tay (chỉ khi cần cứu): `docker compose run --rm --no-deps -T web node scripts/migrate.mjs migrations` trong thư mục môi trường trên VPS.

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
| Rollback | Tab Actions → **Rollback web** → chọn môi trường → Run workflow; hoặc trên VPS: `/opt/coffeepos-web/deploy.sh rollback production` (hoặc `staging`) |
| Deploy tay từ máy (không qua GitHub) | Từ gốc repo: `docker build --build-context migrations=db/migrations -t coffeepos-web:staging web && docker save coffeepos-web:staging \| gzip \| ssh -i ~/.ssh/coffeepos_deploy root@42.96.2.64 "deploy staging"` (production: tag `latest`, lệnh `deploy production`) |
| Xem trạng thái | `ssh -i ~/.ssh/coffeepos_deploy root@42.96.2.64 "status production"` (hoặc `staging`) |
| Xem log | Trên VPS: `docker logs --tail 100 coffeepos-web` |
| Dừng / chạy lại | Trên VPS, trong `/opt/coffeepos-web`: `docker compose stop` / `docker compose up -d` |

## Lưu ý

- **Không build trên VPS** (1 CPU, 1GB RAM): image luôn build ở GitHub Actions hoặc máy dev.
- `deploy.sh` giữ bản trước với tag `coffeepos-web:previous`; chỉ xóa image cũ của CoffeePOS, không `docker prune`.
- Đổi mật khẩu một tài khoản: xem cách trong `web/README.md`; không dùng lại `coffee123` trên VPS.
- Khóa `~/.ssh/coffeepos_deploy` là bí mật: không commit, không gửi qua chat. Thu hồi: xóa dòng `coffeepos-deploy` trong `/root/.ssh/authorized_keys` trên VPS.
