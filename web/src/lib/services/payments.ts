import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { PoolClient } from "pg";
import { pool, query, queryOne, tx } from "../db";
import { AppError } from "../errors";
import type { CurrentUser } from "../auth";
import { binChoQr, QR_HET_HAN_PHUT, timMaThanhToan, vietQrPayload, xetGiaoDich } from "../domain/thanh-toan";

/**
 * Tài khoản nhận tiền — lấy từ biến môi trường (.env trên VPS), không ghi cứng trong mã.
 * Đối chiếu webhook chỉ cần số tài khoản; mã QR cần thêm BIN ngân hàng (thiếu BIN → không vẽ QR,
 * tránh đoán ngân hàng rồi khách chuyển nhầm vào tài khoản người khác).
 */
export function bankConfig() {
  const bin = process.env.BANK_BIN?.trim() || null;
  const accountNo = process.env.BANK_ACCOUNT_NO?.trim();
  if (!accountNo) return null;
  const demo = process.env.PAYMENT_DEMO === "true";   // bản trải nghiệm: SePay Test mode, chưa có ngân hàng thật
  return {
    demo,
    qrBin: binChoQr(bin, demo),
    bin,
    accountNo,
    accountName: process.env.BANK_ACCOUNT_NAME?.trim() ?? "",
    bankName: process.env.BANK_NAME?.trim() ?? "",
  };
}

/**
 * Hủy các đơn chuyển khoản quá 10 phút chưa có tiền (REQ-011). Gọi "lười" mỗi khi đọc trạng thái thanh toán,
 * quầy pha, danh sách đơn, webhook — không cần tiến trình chạy nền.
 * Đơn đang có giao dịch chờ quản lý duyệt (chuyển thiếu/thừa) thì KHÔNG tự hủy.
 */
export async function expireUnpaid(c: Pick<PoolClient, "query"> = pool) {
  await c.query(
    `UPDATE orders o SET status = 'cancelled', payment_status = 'expired', cancelled_at = now()
     WHERE o.payment_status = 'unpaid' AND o.status = 'pending'
       AND o.created_at <= now() - make_interval(mins => $1)
       AND NOT EXISTS (SELECT 1 FROM bank_transactions t WHERE t.order_id = o.id AND t.status = 'review')`,
    [QR_HET_HAN_PHUT],
  );
}

type PayRow = {
  id: string; code: string; total: number; status: string; payment_method: string; payment_status: string;
  payment_ref: string | null; created_at: Date; paid_at: Date | null; warning: string | null;
};

/** Trạng thái thanh toán của một đơn + chuỗi VietQR (khi còn chờ tiền). */
export async function getPayment(idOrCode: string) {
  await expireUnpaid();
  const isId = /^\d+$/.test(idOrCode);
  const o = await queryOne<PayRow>(
    `SELECT o.id, o.code, o.total, o.status, o.payment_method, o.payment_status, o.payment_ref, o.created_at, o.paid_at,
            (SELECT t.reason FROM bank_transactions t WHERE t.order_id = o.id AND t.status = 'review'
              ORDER BY t.received_at DESC LIMIT 1) AS warning
     FROM orders o WHERE ${isId ? "o.id = $1::bigint" : "o.code = $1"}`,
    [idOrCode],
  );
  if (!o) throw new AppError(404, "Không tìm thấy đơn");
  const bank = bankConfig();
  const choTien = o.payment_status === "unpaid" && o.status === "pending";
  return {
    id: o.id,
    code: o.code,
    total: o.total,
    status: o.status,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    paymentRef: o.payment_ref,
    expiresAt: new Date(o.created_at.getTime() + QR_HET_HAN_PHUT * 60_000).toISOString(),
    paidAt: o.paid_at,
    warning: o.warning,
    bank: bank && { bankName: bank.bankName, accountNo: bank.accountNo, accountName: bank.accountName, demo: bank.demo },
    qr: choTien && bank?.qrBin && o.payment_ref
      ? vietQrPayload({ bin: bank.qrBin, accountNo: bank.accountNo, amount: o.total, info: o.payment_ref })
      : null,
  };
}

// ---------------------------------------------------------------- webhook SePay

const sha = (s: string) => createHash("sha256").update(s).digest();

/** Header SePay: `Authorization: Apikey <khóa>`. So sánh băm để không lộ độ dài/thời gian. */
export function checkSepayKey(header: string | null) {
  const key = process.env.SEPAY_WEBHOOK_KEY;
  const m = header?.match(/^Apikey\s+(.+)$/i);
  if (!key || !m || !timingSafeEqual(sha(m[1].trim()), sha(key))) throw new AppError(401, "Sai API Key");
}

export async function handleSepayWebhook(body: Record<string, unknown>) {
  const sepayId = Number(body.id);
  const amount = Number(body.transferAmount);
  const transferType = typeof body.transferType === "string" ? body.transferType : "";
  if (!Number.isSafeInteger(sepayId) || sepayId <= 0 || !Number.isFinite(amount) || !transferType) {
    throw new AppError(422, "Dữ liệu webhook không hợp lệ");
  }
  const str = (v: unknown) => (v === null || v === undefined ? null : String(v));
  const content = str(body.content) ?? str(body.description);
  const ref = timMaThanhToan(content, str(body.code));
  const taiKhoan = bankConfig()?.accountNo ?? "";

  return tx(async (c) => {
    await expireUnpaid(c);
    const don = ref
      ? (await c.query<{ id: string; total: number; status: string; payment_status: string }>(
          "SELECT id, total, status, payment_status FROM orders WHERE payment_ref = $1 FOR UPDATE",
          [ref],
        )).rows[0] ?? null
      : null;
    const kq = xetGiaoDich(
      { transferType, amount, accountNumber: str(body.accountNumber), subAccount: str(body.subAccount) },
      taiKhoan,
      don,
    );
    const ins = await c.query(
      `INSERT INTO bank_transactions (sepay_id, gateway, account_number, sub_account, transfer_type, amount, content,
         reference_code, transaction_date, raw, payment_ref, order_id, status, reason)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (sepay_id) DO NOTHING RETURNING id`,
      [sepayId, str(body.gateway), str(body.accountNumber), str(body.subAccount), transferType, Math.round(amount), content,
        str(body.referenceCode), str(body.transactionDate), JSON.stringify(body), ref, kq.loai === "ignored" ? null : don?.id ?? null,
        kq.loai, kq.loai === "matched" ? null : kq.lyDo],
    );
    if (!ins.rowCount) return { duplicate: true };   // SePay gửi lại → đã xử lý rồi
    if (kq.loai === "matched" && don) {
      await c.query("UPDATE orders SET payment_status = 'paid', paid_at = now() WHERE id = $1", [don.id]);
    }
    return { duplicate: false, result: kq.loai };
  });
}

// ---------------------------------------------------------------- quản lý: xác nhận tay, đối soát

async function markPaidManual(c: PoolClient, user: CurrentUser, orderId: string) {
  const o = (await c.query<{ status: string; payment_status: string; payment_method: string }>(
    "SELECT status, payment_status, payment_method FROM orders WHERE id = $1::bigint FOR UPDATE", [orderId],
  )).rows[0];
  if (!o) throw new AppError(404, "Không tìm thấy đơn");
  if (o.payment_status === "paid") throw new AppError(409, "Đơn đã thanh toán");
  if (o.status === "cancelled") throw new AppError(409, "Đơn đã hủy hoặc hết hạn — tạo đơn mới");
  await c.query("UPDATE orders SET payment_status = 'paid', paid_at = now(), paid_by = $2 WHERE id = $1::bigint", [orderId, user.uid]);
}

/** Quản lý/chủ quán xác nhận đã nhận tiền (SePay chậm, khách đưa màn hình chuyển khoản…). */
export async function confirmPaymentManual(user: CurrentUser, orderId: string) {
  if (!/^\d+$/.test(orderId)) throw new AppError(404, "Không tìm thấy đơn");
  return tx(async (c) => {
    await markPaidManual(c, user, orderId);
    await c.query(
      `UPDATE bank_transactions SET status = 'resolved', resolved_by = $2, resolved_at = now(),
         note = COALESCE(note, 'Xác nhận tay đơn')
       WHERE order_id = $1::bigint AND status = 'review'`,
      [orderId, user.uid],
    );
    return { ok: true };
  });
}

/** Xử lý một giao dịch ở màn Đối soát: ghép vào đơn của nó, hoặc đánh dấu đã xử lý (hoàn tiền ngoài hệ thống…). */
export async function resolveBankTransaction(user: CurrentUser, txId: string, action: unknown, note: unknown) {
  if (!/^\d+$/.test(txId)) throw new AppError(404, "Không tìm thấy giao dịch");
  if (action !== "confirm-order" && action !== "resolve") throw new AppError(422, "Thao tác không hợp lệ");
  const ghiChu = typeof note === "string" && note.trim() ? note.trim().slice(0, 300) : null;
  return tx(async (c) => {
    const t = (await c.query<{ status: string; order_id: string | null }>(
      "SELECT status, order_id FROM bank_transactions WHERE id = $1::bigint FOR UPDATE", [txId],
    )).rows[0];
    if (!t) throw new AppError(404, "Không tìm thấy giao dịch");
    if (t.status !== "review") throw new AppError(409, "Giao dịch đã được xử lý");
    if (action === "confirm-order") {
      if (!t.order_id) throw new AppError(409, "Giao dịch không gắn với đơn nào");
      await markPaidManual(c, user, t.order_id);
    }
    await c.query(
      "UPDATE bank_transactions SET status = 'resolved', resolved_by = $2, resolved_at = now(), note = $3 WHERE id = $1::bigint",
      [txId, user.uid, ghiChu ?? (action === "confirm-order" ? "Xác nhận cho đơn" : "Đã xử lý")],
    );
    return { ok: true };
  });
}

export type ReviewTx = {
  id: string; received_at: Date; amount: number; content: string | null; reason: string | null;
  order_id: string | null; order_code: string | null; order_total: number | null; order_status: string | null; order_payment_status: string | null;
};

/** Màn Đối soát: giao dịch cần xử lý + đơn chuyển khoản đang chờ tiền. */
export async function reconciliation() {
  await expireUnpaid();
  const [review, waiting, recent] = await Promise.all([
    query<ReviewTx>(
      `SELECT t.id, t.received_at, t.amount::int AS amount, t.content, t.reason, t.order_id,
              o.code AS order_code, o.total AS order_total, o.status AS order_status, o.payment_status AS order_payment_status
       FROM bank_transactions t LEFT JOIN orders o ON o.id = t.order_id
       WHERE t.status = 'review' ORDER BY t.received_at DESC`,
    ),
    query<{ id: string; code: string; total: number; created_at: Date; cashier_name: string }>(
      `SELECT o.id, o.code, o.total, o.created_at, u.full_name AS cashier_name
       FROM orders o JOIN users u ON u.id = o.cashier_id
       WHERE o.payment_status = 'unpaid' AND o.status = 'pending' ORDER BY o.created_at`,
    ),
    query<{ id: string; received_at: Date; amount: number; content: string | null; status: string; reason: string | null; note: string | null; order_code: string | null }>(
      `SELECT t.id, t.received_at, t.amount::int AS amount, t.content, t.status, t.reason, t.note, o.code AS order_code
       FROM bank_transactions t LEFT JOIN orders o ON o.id = t.order_id
       WHERE t.status <> 'review' ORDER BY t.received_at DESC LIMIT 30`,
    ),
  ]);
  return { review, waiting, recent };
}
