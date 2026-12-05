-- CoffeePOS — dữ liệu mẫu 1 tháng (01/11/2026 – 30/11/2026)
-- ⚠ XÓA SẠCH dữ liệu cũ (TRUNCATE) rồi sinh lại. Chỉ dùng cho DB demo.
-- Sinh ngẫu nhiên có seed cố định → chạy lại ra đúng cùng bộ dữ liệu.
--
-- Bám đặc tả: ~150 đơn/ngày (cuối tuần nhiều hơn), cao điểm 7h–9h, 2 quầy + GrabFood/ShopeeFood,
-- 8 nhân viên, ca 07–12 / 12–17, ca tối 17–22 thứ Bảy & Chủ nhật, size L +6.000đ,
-- tiền đầu ca 500.000đ, thiếu két > 20.000đ phải quản lý duyệt.

SET TIME ZONE 'Asia/Ho_Chi_Minh';
BEGIN;
SELECT setseed(0.2026);

TRUNCATE payroll, order_items, orders, cash_sessions, attendance, shifts, products, users
  RESTART IDENTITY CASCADE;

-- Nhân viên: id 1 chủ quán, 2 quản lý, 3–5 thu ngân, 6–8 pha chế ------------------
INSERT INTO users (username, full_name, role, hourly_wage, created_at) VALUES
  ('chuquan',  'Trần Minh Khang', 'admin',   0,     '2026-01-01'),
  ('quanly',   'Lê Thu Hà',       'manager', 45000, '2026-01-01'),
  ('thungan1', 'Nguyễn Thị Lan',  'cashier', 28000, '2026-03-01'),
  ('thungan2', 'Phạm Quốc Bảo',   'cashier', 28000, '2026-05-15'),
  ('thungan3', 'Võ Ngọc Mai',     'cashier', 30000, '2026-02-01'),
  ('phache1',  'Đỗ Văn Hùng',     'barista', 32000, '2026-01-15'),
  ('phache2',  'Bùi Thanh Tâm',   'barista', 30000, '2026-04-01'),
  ('phache3',  'Hoàng Gia Huy',   'barista', 30000, '2026-07-01');

-- Sản phẩm + độ phổ biến (chỉ dùng để sinh dữ liệu) ------------------------------
CREATE TEMP TABLE tmp_pop (name text, category text, price int, w int) ON COMMIT DROP;
INSERT INTO tmp_pop VALUES
  ('Cà phê đen đá',     'Cà phê', 25000, 10),
  ('Cà phê sữa đá',     'Cà phê', 29000, 25),
  ('Bạc xỉu',           'Cà phê', 35000, 15),
  ('Cà phê muối',       'Cà phê', 39000,  8),
  ('Americano',         'Cà phê', 39000,  4),
  ('Cappuccino',        'Cà phê', 45000,  5),
  ('Latte',             'Cà phê', 45000,  6),
  ('Trà đào cam sả',    'Trà',    45000,  9),
  ('Trà vải',           'Trà',    42000,  5),
  ('Trà sen vàng',      'Trà',    45000,  4),
  ('Trà sữa trân châu', 'Trà',    39000,  6),
  ('Matcha latte',      'Trà',    49000,  4),
  ('Cacao đá',          'Khác',   35000,  3),
  ('Nước cam ép',       'Khác',   39000,  3),
  ('Sinh tố bơ',        'Đá xay', 49000,  3),
  ('Cookie đá xay',     'Đá xay', 55000,  3);
INSERT INTO products (name, category, price, created_at, updated_at)
SELECT name, category, price, '2026-10-01', '2026-10-01' FROM tmp_pop;

DO $$
DECLARE
  d          date;
  day_idx    int := 0;
  weekend    boolean;
  k          int;
  sh_names   text[];
  sh_start   time[];
  sh_end     time[];
  s_id       int;
  u          int;
  prod_pool  int[];
  hours_wd   int[];
  hours_we   int[];
  hours      int[];
  n_orders   int;
  seq        int;
  ts         timestamptz;
  r          float;
  src        text;
  pay        text;
  st         text;
  cashier    int;
  sst        time;
  sess       int;
  o_id       bigint;
  n_lines    int;
  pid        int;
  sz         text;
  q          int;
  cancelled  boolean;
BEGIN
  SELECT array_agg(p.id ORDER BY p.id) INTO prod_pool
  FROM products p JOIN tmp_pop t ON t.name = p.name, generate_series(1, t.w);

  -- Phân bố giờ: 7h–9h chiếm ~40% đơn
  hours_wd := array_fill(7,ARRAY[14]) || array_fill(8,ARRAY[14]) || array_fill(9,ARRAY[7])
           || array_fill(10,ARRAY[5]) || array_fill(11,ARRAY[6]) || array_fill(12,ARRAY[7])
           || array_fill(13,ARRAY[5]) || array_fill(14,ARRAY[4]) || array_fill(15,ARRAY[5])
           || array_fill(16,ARRAY[4]);
  hours_we := array_fill(7,ARRAY[12]) || array_fill(8,ARRAY[12]) || array_fill(9,ARRAY[8])
           || array_fill(10,ARRAY[6]) || array_fill(11,ARRAY[6]) || array_fill(12,ARRAY[6])
           || array_fill(13,ARRAY[5]) || array_fill(14,ARRAY[5]) || array_fill(15,ARRAY[6])
           || array_fill(16,ARRAY[5]) || array_fill(17,ARRAY[4]) || array_fill(18,ARRAY[5])
           || array_fill(19,ARRAY[5]) || array_fill(20,ARRAY[4]) || array_fill(21,ARRAY[3]);

  FOR d IN SELECT g::date FROM generate_series('2026-11-01'::date, '2026-11-30'::date, '1 day') g LOOP
    weekend := extract(isodow FROM d) IN (6,7);
    IF weekend THEN
      sh_names := ARRAY['Ca sáng','Ca chiều','Ca tối'];
      sh_start := ARRAY['07:00','12:00','17:00']::time[];
      sh_end   := ARRAY['12:00','17:00','22:00']::time[];
    ELSE
      sh_names := ARRAY['Ca sáng','Ca chiều'];
      sh_start := ARRAY['07:00','12:00']::time[];
      sh_end   := ARRAY['12:00','17:00']::time[];
    END IF;

    -- 1) Xếp ca ---------------------------------------------------------------
    FOR k IN 1..cardinality(sh_names) LOOP
      -- quầy 1: thu ngân xoay vòng
      INSERT INTO shifts (user_id, work_date, name, station, start_time, end_time)
      VALUES (3 + (day_idx + k) % 3, d, sh_names[k], 'counter_1', sh_start[k], sh_end[k]);
      -- quầy 2: thu ngân khác; ca tối cuối tuần do quản lý đứng
      INSERT INTO shifts (user_id, work_date, name, station, start_time, end_time)
      VALUES (CASE WHEN k = 3 THEN 2 ELSE 3 + (day_idx + k + 1) % 3 END,
              d, sh_names[k], 'counter_2', sh_start[k], sh_end[k]);
      -- quầy pha: sáng đủ 3 người (cao điểm), chiều/tối 2 người xoay vòng
      IF k = 1 THEN
        INSERT INTO shifts (user_id, work_date, name, station, start_time, end_time)
        SELECT b, d, sh_names[k], 'bar', sh_start[k], sh_end[k] FROM unnest(ARRAY[6,7,8]) b;
      ELSE
        INSERT INTO shifts (user_id, work_date, name, station, start_time, end_time)
        VALUES (6 + (day_idx + k - 1) % 3, d, sh_names[k], 'bar', sh_start[k], sh_end[k]),
               (6 + (day_idx + k)     % 3, d, sh_names[k], 'bar', sh_start[k], sh_end[k]);
      END IF;
    END LOOP;
    -- quản lý: ca hành chính thứ Hai – thứ Sáu
    IF NOT weekend THEN
      INSERT INTO shifts (user_id, work_date, name, station, start_time, end_time)
      VALUES (2, d, 'Quản lý', 'manager', '08:00', '16:00');
    END IF;

    -- 2) Mở két cho từng quầy từng ca ----------------------------------------
    INSERT INTO cash_sessions (counter, cashier_id, opened_at, closed_at, opening_cash, status)
    SELECT s.station, s.user_id,
           (s.work_date + s.start_time - interval '5 min'),
           (s.work_date + s.end_time + interval '10 min'),
           500000, 'open'
    FROM shifts s WHERE s.work_date = d AND s.station IN ('counter_1','counter_2');

    -- 3) Đơn hàng ----------------------------------------------------------------
    hours    := CASE WHEN weekend THEN hours_we ELSE hours_wd END;
    n_orders := CASE WHEN weekend THEN 170 + floor(random()*31)::int ELSE 138 + floor(random()*25)::int END;
    seq := 0;

    FOR ts IN
      SELECT d + make_interval(hours => hours[1 + floor(random()*cardinality(hours))::int])
               + (random() * interval '1 hour') AS t
      FROM generate_series(1, n_orders) ORDER BY 1
    LOOP
      seq := seq + 1;
      r := random();
      src := CASE WHEN r < 0.44 THEN 'counter_1' WHEN r < 0.80 THEN 'counter_2'
                  WHEN r < 0.92 THEN 'grabfood' ELSE 'shopeefood' END;
      IF src IN ('grabfood','shopeefood') THEN
        pay := 'app';  st := 'counter_1';          -- đơn app do thu ngân quầy 1 nhập (giả định A9)
      ELSE
        pay := CASE WHEN random() < 0.65 THEN 'cash' ELSE 'transfer' END;  st := src;
      END IF;

      SELECT s.user_id, s.start_time INTO cashier, sst FROM shifts s
      WHERE s.work_date = d AND s.station = st
        AND s.start_time <= ts::time AND s.end_time > ts::time
      LIMIT 1;
      IF cashier IS NULL THEN RAISE EXCEPTION 'Không tìm thấy ca cho đơn lúc %', ts; END IF;

      sess := NULL;
      IF pay = 'cash' THEN   -- két của đúng quầy, đúng ca
        SELECT c.id INTO sess FROM cash_sessions c
        WHERE c.counter = st AND c.opened_at = (d + sst - interval '5 min');
      END IF;

      cancelled := random() < 0.02;
      INSERT INTO orders (code, source, payment_method, status, cashier_id, cash_session_id,
                          created_at, done_at, cancelled_at)
      VALUES ('CP-' || to_char(d,'YYMMDD') || '-' || lpad(seq::text, 4, '0'),
              src, pay,
              CASE WHEN cancelled THEN 'cancelled' ELSE 'done' END,
              cashier, sess, ts,
              CASE WHEN cancelled THEN NULL ELSE ts + (3 + random()*9) * interval '1 min' END,
              CASE WHEN cancelled THEN ts + (1 + random()*2) * interval '1 min' END)
      RETURNING id INTO o_id;

      r := random();
      n_lines := CASE WHEN r < 0.60 THEN 1 WHEN r < 0.90 THEN 2 ELSE 3 END;
      FOR k IN 1..n_lines LOOP
        pid := prod_pool[1 + floor(random()*cardinality(prod_pool))::int];
        sz  := CASE WHEN random() < 0.30 THEN 'L' ELSE 'M' END;
        r   := random();
        q   := CASE WHEN r < 0.80 THEN 1 WHEN r < 0.95 THEN 2 ELSE 3 + floor(random()*3)::int END;
        INSERT INTO order_items (order_id, product_id, size, qty, unit_price)
        SELECT o_id, pid, sz, q, p.price + CASE WHEN sz = 'L' THEN 6000 ELSE 0 END
        FROM products p WHERE p.id = pid;
      END LOOP;

      UPDATE orders SET total = (SELECT sum(line_total) FROM order_items WHERE order_id = o_id)
      WHERE id = o_id;
    END LOOP;

    day_idx := day_idx + 1;
  END LOOP;
END $$;

-- 4) Chấm công: ca liền nhau của cùng người trong ngày gộp thành 1 lần Vào/Ra ca
--    (vd 07–12 + 12–17 = một lần 07–17, 10 giờ → có tăng ca). Vào sớm/trễ vài phút, ~1,5% quên ra ca.
INSERT INTO attendance (user_id, shift_id, check_in, check_out)
WITH s AS (
  SELECT id, user_id, work_date, work_date + start_time AS st, work_date + end_time AS en FROM shifts
), marked AS (
  SELECT *, CASE WHEN st = lag(en) OVER (PARTITION BY user_id, work_date ORDER BY st) THEN 0 ELSE 1 END AS brk
  FROM s
), grp AS (
  SELECT *, sum(brk) OVER (PARTITION BY user_id, work_date ORDER BY st) AS g FROM marked
), blocks AS (
  SELECT user_id, min(id) AS shift_id, min(st) AS st, max(en) AS en
  FROM grp GROUP BY user_id, work_date, g
)
SELECT user_id, shift_id,
       st + (random()*15 - 10) * interval '1 min',
       CASE WHEN random() < 0.015 THEN NULL
            ELSE en + (random()*25 - 5) * interval '1 min' END
FROM blocks ORDER BY st, user_id;

-- 5) Đóng két: kỳ vọng do server tính = đầu ca + tiền mặt đã bán (không tính đơn hủy) --
UPDATE cash_sessions c
SET expected_cash = c.opening_cash + COALESCE((
      SELECT sum(o.total) FROM orders o
      WHERE o.cash_session_id = c.id AND o.status <> 'cancelled'), 0);

UPDATE cash_sessions
SET counted_cash = expected_cash + v.delta
FROM (
  SELECT id, CASE
           WHEN r < 0.85 THEN 0                                              -- khớp
           WHEN r < 0.93 THEN -1000 * (1 + floor(random()*20))::int          -- thiếu ≤ 20.000đ
           WHEN r < 0.96 THEN -1000 * (21 + floor(random()*40))::int         -- thiếu > 20.000đ
           ELSE 1000 * (1 + floor(random()*10))::int                         -- thừa
         END AS delta
  FROM (SELECT id, random() AS r FROM cash_sessions) x
) v
WHERE cash_sessions.id = v.id;

UPDATE cash_sessions SET
  status = CASE
    WHEN difference < -20000 AND closed_at >= '2026-11-29' THEN 'pending_approval'
    WHEN difference < -20000 THEN 'approved'
    ELSE 'closed' END,
  approved_by = CASE WHEN difference < -20000 AND closed_at < '2026-11-29' THEN 2 END,
  note = CASE
    WHEN difference = 0 THEN NULL
    WHEN difference > 0 THEN 'Thừa tiền, ghi nhận'
    WHEN difference >= -20000 THEN 'Thiếu nhỏ, ghi chú'
    ELSE 'Thiếu quá 20.000đ' END;

-- 6) Bảng lương kỳ 2026-11 (giả định C3: tăng ca = phần vượt 8 giờ mỗi lần chấm công) --
INSERT INTO payroll (period, user_id, regular_minutes, overtime_minutes, hourly_wage, gross_pay, missing_checkout)
SELECT '2026-11', u.id,
       COALESCE(sum(LEAST(m.mins, 480)), 0)::int,
       COALESCE(sum(GREATEST(m.mins - 480, 0)), 0)::int,
       u.hourly_wage,
       round((COALESCE(sum(LEAST(m.mins, 480)), 0)
            + COALESCE(sum(GREATEST(m.mins - 480, 0)), 0) * 1.5) * u.hourly_wage / 60.0)::int,
       count(*) FILTER (WHERE m.mins IS NULL)::int
FROM users u
JOIN attendance a ON a.user_id = u.id
CROSS JOIN LATERAL (SELECT round(extract(epoch FROM a.check_out - a.check_in) / 60)::int AS mins) m
WHERE u.role <> 'admin'
GROUP BY u.id, u.hourly_wage;

COMMIT;

-- Chạy thêm sau seed: db/migrations/001-web.sql (mật khẩu demo + bộ đếm mã đơn)
