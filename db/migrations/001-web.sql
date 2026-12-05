-- 001: phục vụ giao diện web Next.js
-- • Mật khẩu demo cho mọi nhân viên chưa có mật khẩu: coffee123 (bcrypt, tương thích bcryptjs)
-- • Bộ đếm mã đơn theo ngày: tăng nguyên tử bằng UPSERT → mã CP-YYMMDD-NNNN không trùng khi nhiều máy bán cùng lúc (DC-2)
SET TIME ZONE 'Asia/Ho_Chi_Minh';
CREATE EXTENSION IF NOT EXISTS pgcrypto;

UPDATE users SET password_hash = crypt('coffee123', gen_salt('bf', 10)) WHERE password_hash IS NULL;

CREATE TABLE IF NOT EXISTS order_counters (
  day date PRIMARY KEY,
  n   integer NOT NULL CHECK (n >= 0)
);
INSERT INTO order_counters (day, n)
SELECT (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, max(split_part(code, '-', 3)::int)
FROM orders GROUP BY 1
ON CONFLICT (day) DO UPDATE SET n = GREATEST(order_counters.n, EXCLUDED.n);
