-- 002: ảnh sản phẩm (REQ-009). Lưu trong PostgreSQL để không mất khi deploy lại container.
-- Chạy lại an toàn.
CREATE TABLE IF NOT EXISTS product_images (
  product_id integer PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  mime       text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
  data       bytea NOT NULL CHECK (octet_length(data) BETWEEN 1 AND 1048576),   -- tối đa 1MB
  updated_at timestamptz NOT NULL DEFAULT now()
);
