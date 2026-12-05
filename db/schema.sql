-- CoffeePOS — schema PostgreSQL (thiết kế theo đặc tả docs/requirements, KHÔNG phải schema gốc của coffee-pos-node/SQLite)
-- Chạy lại an toàn: chỉ tạo khi chưa có.

SET TIME ZONE 'Asia/Ho_Chi_Minh';
CREATE EXTENSION IF NOT EXISTS btree_gist;   -- cho ràng buộc ca không chồng giờ

-- Nhân viên ------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            serial PRIMARY KEY,
  username      text UNIQUE NOT NULL,
  full_name     text NOT NULL,
  role          text NOT NULL CHECK (role IN ('admin','manager','cashier','barista')),
  hourly_wage   integer NOT NULL DEFAULT 0 CHECK (hourly_wage >= 0),   -- VND/giờ
  password_hash text,
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Sản phẩm (giá do admin đặt; giá size thường, size L +6.000đ tính khi bán) ----
CREATE TABLE IF NOT EXISTS products (
  id         serial PRIMARY KEY,
  name       text UNIQUE NOT NULL,
  category   text NOT NULL,
  price      integer NOT NULL CHECK (price > 0),
  active     boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Lịch ca (QP-2: một người không có hai ca chồng giờ; ca nửa mở [bắt đầu, kết thúc)) --
CREATE TABLE IF NOT EXISTS shifts (
  id         serial PRIMARY KEY,
  user_id    integer NOT NULL REFERENCES users(id),
  work_date  date NOT NULL,
  name       text NOT NULL,                      -- Ca sáng / Ca chiều / Ca tối / Quản lý
  station    text NOT NULL CHECK (station IN ('counter_1','counter_2','bar','manager')),
  start_time time NOT NULL,
  end_time   time NOT NULL,
  CHECK (end_time > start_time),
  EXCLUDE USING gist (
    user_id WITH =,
    tsrange(work_date + start_time, work_date + end_time, '[)') WITH &&
  )
);

-- Chấm công (Vào ca / Ra ca). check_out NULL = quên ra ca ----------------------
CREATE TABLE IF NOT EXISTS attendance (
  id        serial PRIMARY KEY,
  user_id   integer NOT NULL REFERENCES users(id),
  shift_id  integer REFERENCES shifts(id),
  check_in  timestamptz NOT NULL,
  check_out timestamptz,
  CHECK (check_out IS NULL OR check_out > check_in)
);

-- Phiên két (DC-1). expected_cash do server tính, difference = đếm - kỳ vọng ---
CREATE TABLE IF NOT EXISTS cash_sessions (
  id            serial PRIMARY KEY,
  counter       text NOT NULL CHECK (counter IN ('counter_1','counter_2')),
  cashier_id    integer NOT NULL REFERENCES users(id),
  opened_at     timestamptz NOT NULL,
  closed_at     timestamptz,
  opening_cash  integer NOT NULL CHECK (opening_cash >= 0),
  expected_cash integer,
  counted_cash  integer,
  difference    integer GENERATED ALWAYS AS (counted_cash - expected_cash) STORED,
  status        text NOT NULL DEFAULT 'open'
                CHECK (status IN ('open','closed','pending_approval','approved')),
  approved_by   integer REFERENCES users(id),
  note          text
);

-- Đơn hàng -------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id              bigserial PRIMARY KEY,
  code            text UNIQUE NOT NULL,          -- CP-YYMMDD-NNNN
  source          text NOT NULL CHECK (source IN ('counter_1','counter_2','grabfood','shopeefood')),
  payment_method  text NOT NULL CHECK (payment_method IN ('cash','transfer','app')),
  status          text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','preparing','done','cancelled')),  -- Chờ pha/Đang pha/Hoàn tất/Đã hủy
  cashier_id      integer NOT NULL REFERENCES users(id),
  cash_session_id integer REFERENCES cash_sessions(id),
  total           integer NOT NULL DEFAULT 0 CHECK (total >= 0),
  created_at      timestamptz NOT NULL DEFAULT now(),
  done_at         timestamptz,
  cancelled_at    timestamptz
);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders(created_at);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
  id         bigserial PRIMARY KEY,
  order_id   bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id integer NOT NULL REFERENCES products(id),
  size       text NOT NULL DEFAULT 'M' CHECK (size IN ('M','L')),
  qty        integer NOT NULL CHECK (qty BETWEEN 1 AND 50),
  unit_price integer NOT NULL CHECK (unit_price >= 0),   -- đơn giá lúc bán (đã cộng size L)
  line_total integer GENERATED ALWAYS AS (unit_price * qty) STORED
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

-- Bảng lương (DC-3): tăng ca = phần vượt 8 giờ mỗi lần chấm công, × 1,5 ---------
CREATE TABLE IF NOT EXISTS payroll (
  id               serial PRIMARY KEY,
  period           text NOT NULL CHECK (period ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  user_id          integer NOT NULL REFERENCES users(id),
  regular_minutes  integer NOT NULL,
  overtime_minutes integer NOT NULL,
  hourly_wage      integer NOT NULL,
  gross_pay        integer NOT NULL,
  missing_checkout integer NOT NULL DEFAULT 0,   -- số lần quên ra ca (không tính giờ)
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (period, user_id)
);
