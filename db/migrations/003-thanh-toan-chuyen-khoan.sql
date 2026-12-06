-- 003: thanh toán chuyển khoản VietQR + webhook SePay (REQ-011). Chạy lại an toàn.
-- Đơn cũ (mọi hình thức) mặc định 'paid' → không đổi số liệu quá khứ.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'paid';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_ref text;           -- CP2612060042: mã trong nội dung chuyển khoản
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_by integer REFERENCES users(id);  -- có giá trị khi quản lý xác nhận tay

DO $$ BEGIN
  ALTER TABLE orders ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('unpaid', 'paid', 'expired'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_ref_key ON orders(payment_ref);
CREATE INDEX IF NOT EXISTS orders_unpaid_idx ON orders(created_at) WHERE payment_status = 'unpaid';

-- Mọi giao dịch SePay gửi về (kể cả không khớp) để đối soát.
CREATE TABLE IF NOT EXISTS bank_transactions (
  id               bigserial PRIMARY KEY,
  sepay_id         bigint UNIQUE NOT NULL,            -- id giao dịch phía SePay → chống xử lý trùng
  gateway          text,
  account_number   text,
  sub_account      text,
  transfer_type    text NOT NULL,                     -- in | out
  amount           bigint NOT NULL,
  content          text,
  reference_code   text,
  transaction_date text,
  raw              jsonb NOT NULL,
  payment_ref      text,                              -- mã CP… tìm được trong nội dung
  order_id         bigint REFERENCES orders(id),
  status           text NOT NULL CHECK (status IN ('matched', 'review', 'ignored', 'resolved')),
  reason           text,                              -- vì sao cần duyệt / bị bỏ qua
  note             text,                              -- ghi chú của người xử lý
  resolved_by      integer REFERENCES users(id),
  resolved_at      timestamptz,
  received_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bank_transactions_review_idx ON bank_transactions(received_at) WHERE status = 'review';
CREATE INDEX IF NOT EXISTS bank_transactions_order_idx ON bank_transactions(order_id);
