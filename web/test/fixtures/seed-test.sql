-- Dữ liệu mẫu cho KIỂM THỬ (nhỏ, cố định, tạo lại được). Chạy sau schema.sql, trước migrations/001-web.sql
-- (migration đặt mật khẩu coffee123 cho mọi user chưa có mật khẩu).
SET TIME ZONE 'Asia/Ho_Chi_Minh';

INSERT INTO users (id, username, full_name, role, hourly_wage) VALUES
  (1, 'chuquan',  'Chủ quán test',  'admin',   0),
  (2, 'quanly',   'Quản lý test',   'manager', 45000),
  (3, 'thungan1', 'Thu ngân test',  'cashier', 28000),
  (4, 'phache1',  'Pha chế test',   'barista', 30000);
SELECT setval('users_id_seq', 4);

INSERT INTO products (id, name, category, price, active) VALUES
  (1, 'Bạc xỉu',        'Cà phê', 35000, true),
  (2, 'Cà phê sữa đá',  'Cà phê', 29000, true),
  (3, 'Cà phê đen đá',  'Cà phê', 25000, true),
  (4, 'Trà đào cam sả', 'Trà',    45000, true),
  (5, 'Trà vải',        'Trà',    42000, true),
  (6, 'Cookie đá xay',  'Đá xay', 55000, true),
  (7, 'Sinh tố bơ',     'Khác',   49000, false);   -- đã ngừng bán
SELECT setval('products_id_seq', 7);

-- Két Quầy 1 đang mở để bán tiền mặt
INSERT INTO cash_sessions (counter, cashier_id, opened_at, opening_cash, status)
VALUES ('counter_1', 3, now() - interval '1 hour', 500000, 'open');
