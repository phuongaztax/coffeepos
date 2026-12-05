# Hướng dẫn PostgreSQL cho CoffeePOS (VPS + VS Code)

CoffeePOS là dự án **độc lập**. Trên VPS nó chỉ ở chung máy với dự án khác, còn mọi thứ đều riêng:

| | CoffeePOS | Dự án khác trên cùng VPS |
|---|---|---|
| Thư mục | `/opt/coffeepos-db/` | không dùng chung |
| Docker project | `coffeepos` | khác |
| Container | `coffeepos-db` | khác |
| Mạng Docker | `coffeepos_default` | khác |
| Ổ dữ liệu (volume) | `coffeepos_coffeepos_pgdata` | khác |
| Cổng | `127.0.0.1:5433` (chỉ trong VPS) | khác |

Dừng, xóa hay sao lưu CoffeePOS **không ảnh hưởng** dự án khác, và ngược lại.

```
VS Code (SQLTools) ──► localhost:55433 trên máy bạn
                         │  đường hầm SSH (cổng 22)
                         ▼
                VPS 42.96.2.64 ──► 127.0.0.1:5433 ──► container coffeepos-db (PostgreSQL 17)
```

---

## Bước 1 — Kiểm tra SSH vào VPS

Mở terminal trong VS Code (`` Ctrl+` ``):

```bash
ssh root@42.96.2.64
```

- Lần đầu hỏi `Are you sure you want to continue connecting` → gõ `yes`.
- Nhập mật khẩu root (gõ không hiện ký tự, gõ xong bấm Enter).
- Thấy dấu nhắc `root@...:~#` là vào được. Gõ `exit` để thoát.

## Bước 2 — Cài PostgreSQL trên VPS

> **Đã làm xong ngày 2026-12-05.** Chỉ làm lại bước này khi dựng VPS mới.

Trong phiên SSH (bước 1), chạy lần lượt:

```bash
# 2.1 Tạo thư mục riêng cho CoffeePOS
mkdir -p /opt/coffeepos-db && cd /opt/coffeepos-db

# 2.2 Tạo mật khẩu ngẫu nhiên, lưu vào .env (chỉ root đọc được)
printf "POSTGRES_DB=coffeepos\nPOSTGRES_USER=coffeepos\nPOSTGRES_PASSWORD=%s\n" "$(openssl rand -hex 16)" > .env
chmod 600 .env

# 2.3 Tạo file docker-compose.yml
cat > docker-compose.yml <<'EOF'
name: coffeepos
services:
  db:
    image: postgres:17-alpine
    container_name: coffeepos-db
    restart: unless-stopped
    env_file: .env
    environment:
      TZ: Asia/Ho_Chi_Minh
      PGTZ: Asia/Ho_Chi_Minh
    command: >
      postgres
      -c shared_buffers=64MB
      -c max_connections=30
      -c work_mem=2MB
    ports:
      - "127.0.0.1:5433:5432"   # chỉ mở trong VPS, không ra Internet
    volumes:
      - coffeepos_pgdata:/var/lib/postgresql/data
    mem_limit: 256m             # VPS chỉ có 1GB RAM
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U coffeepos -d coffeepos"]
      interval: 10s
      timeout: 5s
      retries: 5
volumes:
  coffeepos_pgdata:
EOF

# 2.4 Chạy
docker compose up -d

# 2.5 Kiểm tra: chờ tới khi thấy (healthy)
docker ps --filter name=coffeepos-db
```

Giải thích nhanh:
- `127.0.0.1:5433:5432`: database **không mở ra Internet**, chỉ vào được qua SSH. Dùng cổng 5433 để không trùng 5432 mặc định.
- `restart: unless-stopped`: VPS khởi động lại thì database tự chạy lại.
- `mem_limit` và `shared_buffers`: giữ database nhẹ, vì máy chỉ có 1GB RAM.

## Bước 3 — Lấy mật khẩu database

Mật khẩu đã được chép vào file **`.env` ở thư mục gốc dự án** trên máy bạn (dòng `DB_PASSWORD=`). Mở file đó trong VS Code để copy.

Nếu mất file, lấy lại trên VPS:

```bash
ssh root@42.96.2.64 "cat /opt/coffeepos-db/.env"
```

> `.env` đã nằm trong `.gitignore`, **không bao giờ commit** file này.

## Bước 4 — Mở đường hầm SSH

Cách 1, dùng task có sẵn:
1. `Ctrl+Shift+P` → gõ **Tasks: Run Task** → Enter.
2. Chọn **DB: mở SSH tunnel tới VPS (DB 55433 + web 58081)**.
3. Terminal hiện ra hỏi mật khẩu → nhập **mật khẩu root VPS**.
4. Terminal **đứng im, không in gì** là đúng: đường hầm đang mở. **Đừng đóng terminal này** trong lúc xem database.

Cách 2, gõ tay trong terminal:

```bash
ssh -N -L 55433:127.0.0.1:5433 -L 58081:127.0.0.1:8081 root@42.96.2.64
```

Muốn đóng đường hầm: bấm vào terminal đó rồi nhấn `Ctrl+C`.

## Bước 5 — Kết nối bằng SQLTools trong VS Code

Máy đã cài sẵn extension **SQLTools** và **SQLTools PostgreSQL Driver**. Kết nối đã được khai báo trong `.vscode/settings.json`.

1. Bấm biểu tượng **SQLTools** (hình cái trụ database) ở thanh bên trái.
2. Trong mục **Connections**, thấy **CoffeePOS (VPS qua SSH tunnel)**.
3. Rê chuột vào → bấm biểu tượng **Connect** (phích cắm).
4. Ô hỏi mật khẩu hiện ra → dán `DB_PASSWORD` lấy ở bước 3 → Enter.
5. Kết nối thành công: biểu tượng chuyển xanh, mở ra được `coffeepos` → `Schemas` → `public` → `Tables`.

> Database đang **trống**, chưa có bảng. Bảng sẽ có khi tạo schema cho CoffeePOS.

## Bước 6 — Chạy thử một câu SQL

1. Chuột phải vào kết nối → **New SQL File**.
2. Gõ:
   ```sql
   SELECT current_user, current_database(), now(), version();
   ```
3. Bấm **Run on active connection** (hoặc `Ctrl+E Ctrl+E`).
4. Kết quả mong đợi: `coffeepos | coffeepos | <giờ Việt Nam> | PostgreSQL 17...`.

---

## Việc thường dùng (chạy trên VPS, trong `/opt/coffeepos-db`)

| Việc | Lệnh |
|---|---|
| Xem trạng thái | `docker ps --filter name=coffeepos-db` |
| Xem log | `docker logs --tail 50 coffeepos-db` |
| Dừng | `docker compose stop` |
| Chạy lại | `docker compose start` |
| Vào psql | `docker exec -it coffeepos-db psql -U coffeepos -d coffeepos` |
| Sao lưu | `docker exec coffeepos-db pg_dump -U coffeepos -d coffeepos > /opt/coffeepos-db/backup-$(date +%F).sql` |
| Khôi phục | `docker exec -i coffeepos-db psql -U coffeepos -d coffeepos < backup-YYYY-MM-DD.sql` |
| Tải bản sao lưu về máy | `scp root@42.96.2.64:/opt/coffeepos-db/backup-*.sql .` |

> **Cẩn thận:** `docker compose down -v` **xóa sạch dữ liệu** (xóa volume). Chỉ dùng `stop` / `start`.

## Gặp lỗi

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| SQLTools báo `ECONNREFUSED 127.0.0.1:55433` | Chưa mở đường hầm, hoặc terminal đường hầm đã bị đóng | Làm lại bước 4 |
| Terminal đường hầm báo `Address already in use` | Đã có một đường hầm khác đang mở | Dùng đường hầm cũ, hoặc đóng nó rồi mở lại |
| `password authentication failed for user "coffeepos"` | Sai mật khẩu DB (khác mật khẩu root) | Lấy lại `DB_PASSWORD` ở bước 3 |
| `password authentication failed` dù mật khẩu đúng | Cổng trên máy bạn bị chương trình khác chiếm (Docker Desktop đang dùng 5433), nên kết nối vào nhầm DB | Dùng cổng 55433 như hướng dẫn; kiểm tra: `Get-NetTCPConnection -LocalPort 55433` |
| SSH báo `Permission denied` | Sai mật khẩu root | Kiểm tra lại mật khẩu root VPS |
| Container không `healthy` | Thiếu RAM hoặc lỗi cấu hình | `docker logs coffeepos-db` để xem lỗi |

## Bảo mật

- Mật khẩu root VPS **đã đổi ngày 2026-12-06** (mật khẩu cũ từng bị chia sẻ qua chat). Mật khẩu mới ở `tai-khoan.local.md` (không commit).
- Không mở cổng 5433 ra Internet. Nếu sau này app trên Vercel cần kết nối thẳng, phải tính lại: bật SSL, giới hạn IP, dùng mật khẩu riêng.
- Nên chuyển sang đăng nhập SSH bằng key thay cho mật khẩu.

## Xem bằng trình duyệt (Adminer)

Trên VPS có thêm container `coffeepos-adminer`, một trang web quản lý DB. Nó chỉ mở ở `127.0.0.1:8081` trong VPS, không ra Internet.

1. Mở đường hầm (bước 4). Lệnh đã gồm cả cổng web `58081`.
2. Mở link: **http://localhost:58081/?pgsql=db&username=coffeepos&db=coffeepos&ns=public**
3. Màn đăng nhập: **System** = PostgreSQL · **Server** = `db` · **Username** = `coffeepos` · **Password** = `DB_PASSWORD` trong `.env` · **Database** = `coffeepos` → **Login**.
4. Bấm tên bảng (vd `orders`) → **Select data** để xem dữ liệu; mục **SQL command** để chạy câu SQL.
