# CLAUDE.md

Hướng dẫn cho Claude Code khi làm việc trong dự án này.

## Tổng quan dự án

- **Tên dự án:** CoffeePOS — phần mềm bán hàng quán cà phê.
- **Mục tiêu hiện tại:** bài tập buổi 7-8 (Cybersoft) — kiểm thử, báo lỗi, CI, deploy/rollback, vận hành. **15 ticket, 3 mức khó**.
- **Đặc tả:** [docs/README.md](docs/README.md) (bảng 15 ticket + giả định), chi tiết từng ticket ở `docs/requirements/`.
- **Quy mô:** ~150 đơn/ngày, cao điểm 7h–9h, 2 quầy (bài 3: 3 quầy) + đơn GrabFood/ShopeeFood.

## Tech stack

- Frontend: HTML + Bootstrap (`checkout.html`, `receipt.html`, `bar.html`, `shift-close.html`, `login.html`)
- Backend: Node.js **≥ 22.5** (bắt buộc vì `node:sqlite`) — `server.js`
- Database: SQLite qua `node:sqlite`, file `data/coffeepos.db`
- Test: `node --test` (unit, integration), Playwright `channel: 'chrome'` (E2E)
- CI/CD: GitHub Actions + Vercel CLI; deploy qua `vercel.json` + `api/index.js`; health check `GET /api/health`
- Mã nguồn: **bản fork `coffee-pos-node`** của khóa — **chưa có trong thư mục này**.

## PostgreSQL trên VPS

- **CoffeePOS là dự án độc lập.** VPS `42.96.2.64` (Ubuntu 22.04, RAM 1GB) chỉ chung máy với dự án khác; project/mạng/volume/thư mục Docker đều riêng. Chỉ thao tác trên `coffeepos-db` và `/opt/coffeepos-db/`, không đụng container khác.
- Hướng dẫn từng bước: [docs/huong-dan-postgresql.md](docs/huong-dan-postgresql.md).
- Container `coffeepos-db` (postgres:17-alpine), compose ở `/opt/coffeepos-db/` (mật khẩu trong `/opt/coffeepos-db/.env`, chmod 600).
- Chỉ mở ở `127.0.0.1:5433` trên VPS → truy cập qua SSH tunnel (task VS Code "DB: mở SSH tunnel"), rồi SQLTools kết nối `localhost:55433` (máy local: 5433 đã bị Docker Desktop chiếm), DB/user `coffeepos`.
- Thông tin kết nối ở `.env` gốc dự án (không commit).
- Xem bằng trình duyệt: Adminer (`coffeepos-adminer`, VPS 127.0.0.1:8081) → tunnel `localhost:58081`.
- Schema + dữ liệu mẫu tháng 11/2026: [db/README.md](db/README.md). Seed **TRUNCATE toàn bộ** — chỉ chạy trên DB demo.
- Lưu ý: đề bài 7-8 dùng `node:sqlite`. Postgres này dùng cho bản web Next.js ở `web/` (REQ-008), schema do Claude thiết kế theo đặc tả.

## Bản web Next.js (`web/`)

- Next.js 16 (App Router, `cacheComponents`, `proxy.ts`), Tailwind v4, `pg`, JWT (jose) trong cookie httpOnly. Hướng dẫn chạy, tài khoản demo, API: [web/README.md](web/README.md).
- Máy dev: `npm run db:dev:up && npm run db:dev:reset` (Postgres local cổng 55435, `coffeepos_dev`); `npm run dev` luôn dùng DB này. Đường hầm 55433 (DB thật) chỉ để xem bằng Adminer/SQLTools. Mật khẩu tài khoản trên DB VPS: file `tai-khoan.local.md` (không commit; DB test vẫn `coffee123`).
- Lệnh: `cd web && npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck`.
- Test: `npm run test:db:up` (Postgres test riêng, Docker, cổng 55434) rồi `npm test` (Vitest + Supertest + Playwright). Không bao giờ trỏ test vào DB VPS.
- **Quy trình (REQ-012):** nhánh `feature/*` → PR vào `staging` (tự deploy cổng **8089**, DB `coffeepos_staging`) → PR `staging` → `main` (chủ quán merge, deploy production). `main`/`staging` được bảo vệ, không push thẳng. Migration tự chạy khi deploy (`schema_migrations`), không chạy tay; `EXPECTED_DB` chặn trỏ nhầm DB.
- Triển khai production: container `coffeepos-web` trên VPS, `/opt/coffeepos-web/`, cổng **8088** (http, `COOKIE_SECURE=false`), http://coffeepos.soft-az.online:8088. Cổng 80/443 thuộc dự án cầu lông — **không sửa Caddy của họ**. Không build trên VPS. CI/CD: `.github/workflows/ci-cd.yml` (+ `rollback.yml`); script `deploy/deploy.sh` (tự rollback khi health hỏng). Chi tiết: [docs/trien-khai.md](docs/trien-khai.md).
- Luật nghiệp vụ thuần ở `web/src/lib/domain/`; truy vấn ở `web/src/lib/services/`. Server tự tính tiền.

## Cấu trúc thư mục

Thư mục này hiện chỉ có đặc tả. Cấu trúc nộp bài theo đề (trong bản fork):

```
coffee-pos-node/
├── .github/workflows/   ci.yml · deploy.yml · nightly.yml
├── lib/                 don-hang.js · dong-ca.js · luong.js   (logic tách khỏi route, để unit test)
├── test/                unit/ · integration/ · e2e/
├── scripts/smoke.js
├── docs/                test-case.md · bug-report.md · van-hanh.md · dora.md
└── README.md            bảng 15 ticket: Done hay chưa, số đo, chỗ còn dở + giả định bài 1
```

Thư mục hiện tại:

```
.
├── CLAUDE.md
├── docs/
│   ├── README.md        # Bối cảnh, vai trò, bảng 15 ticket, giả định bài 1 (A*)
│   ├── van-hanh.md      # Giả định bài 2-3 (B*, C*) + số đo rollback/cảnh báo/pipeline
│   ├── test-case.md     # Khung bảng test case — người dùng tự điền
│   ├── CHANGELOG.md
│   ├── requirements/    # BH-*, QP-*, DC-* (mỗi ticket một file); REQ-* đã hủy
│   └── diagrams/        # usecase, sequence-ban-hang, state-don-hang (.puml + .png)
└── .claude/
    ├── settings.json
    └── skills/update-docs/
```

## Lệnh thường dùng

> _Điền khi có mã nguồn `coffee-pos-node`._

- Cài đặt: `npm ci`
- Test: `npm test`
- Smoke: `npm run smoke -- https://<địa-chỉ-deploy>` (BH-5)
- Chạy dev: _TBD_
- Render sơ đồ: `java -jar <plantuml.jar> -charset UTF-8 -tpng docs/diagrams/*.puml`

## Quy ước bắt buộc (từ tiêu chí chấm của đề)

- **Đọc tiêu chí chấp nhận trước khi đọc mã.** Mỗi tiêu chí Cho trước/Khi/Thì = đúng một test case, con số cụ thể.
- **Test đỏ trên mã gốc trước, rồi mới sửa** cho xanh. Không sửa lỗi trước rồi viết test cho xanh.
- **Bảng test case (`docs/test-case.md`) do người dùng tự viết trước** khi viết code test. Claude không tự điền thay; chỉ góp ý khi được hỏi.
- Mỗi bảng test case ghi rõ kỹ thuật: phân vùng, biên, bảng quyết định, chuyển trạng thái.
- Mỗi ticket một pull request; ticket chỉ Done khi đạt đủ nghiệm thu.
- Test integration/E2E chạy trên **CSDL tạm (thư mục tmp)** — `data/coffeepos.db` không được đổi.
- Server tự tính mọi số tiền (giá, tổng, tiền kỳ vọng); **không tin số do client gửi**.
- Ngưỡng nghiệp vụ (vd 20.000đ ở DC-1) do chủ quán chốt, Claude không tự đặt.
- Chỗ đề không nói: đặt giả định, ghi vào `docs/README.md` (bài 1) hoặc `docs/van-hanh.md` (bài 2-3).

## Quy ước chung

- Ngôn ngữ giao tiếp / tài liệu: tiếng Việt.
- **Không commit:** `data/coffeepos.db`, `.env`, token Vercel, token Telegram — để trong GitHub Secrets.
- Khi có yêu cầu mới hoặc thay đổi yêu cầu, dùng skill `update-docs` để ghi vào `docs/` trước khi code.
