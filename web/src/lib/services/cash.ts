import "server-only";
import { query, queryOne, tx } from "../db";
import { AppError } from "../errors";
import type { CurrentUser } from "../auth";
import { phanLoaiChenhLech, tienKyVong } from "../domain/dong-ca";

export type CashSessionRow = {
  id: number; counter: string; cashier_id: number; cashier_name: string;
  opened_at: Date; closed_at: Date | null; opening_cash: number;
  expected_cash: number | null; counted_cash: number | null; difference: number | null;
  status: string; approved_by_name: string | null; note: string | null;
  cash_sales: number; order_count: number;
};

const SELECT = `
  SELECT c.id, c.counter, c.cashier_id, u.full_name AS cashier_name, c.opened_at, c.closed_at, c.opening_cash,
         c.expected_cash, c.counted_cash, c.difference, c.status, a.full_name AS approved_by_name, c.note,
         COALESCE((SELECT sum(o.total) FROM orders o WHERE o.cash_session_id = c.id AND o.status <> 'cancelled'), 0)::int AS cash_sales,
         (SELECT count(*) FROM orders o WHERE o.cash_session_id = c.id)::int AS order_count
  FROM cash_sessions c JOIN users u ON u.id = c.cashier_id LEFT JOIN users a ON a.id = c.approved_by`;

export async function openSessions() {
  return query<CashSessionRow>(`${SELECT} WHERE c.status = 'open' ORDER BY c.counter`);
}

export async function recentSessions(limit = 30) {
  return query<CashSessionRow>(`${SELECT} WHERE c.status <> 'open' ORDER BY c.closed_at DESC NULLS LAST LIMIT ${limit}`);
}

export async function pendingApprovals() {
  return query<CashSessionRow>(`${SELECT} WHERE c.status = 'pending_approval' ORDER BY c.closed_at`);
}

export async function openSession(user: CurrentUser, counter: unknown, openingCash: unknown) {
  if (counter !== "counter_1" && counter !== "counter_2") throw new AppError(422, "Chọn quầy");
  const cash = Number(openingCash);
  if (!Number.isInteger(cash) || cash < 0) throw new AppError(422, "Tiền đầu ca phải là số nguyên không âm");
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(43, $1)", [counter === "counter_1" ? 1 : 2]);
    const open = await c.query("SELECT 1 FROM cash_sessions WHERE counter = $1 AND status = 'open'", [counter]);
    if (open.rowCount) throw new AppError(409, "Quầy này đang có két mở, hãy đóng két cũ trước");
    const r = await c.query<{ id: number }>(
      "INSERT INTO cash_sessions (counter, cashier_id, opened_at, opening_cash, status) VALUES ($1, $2, now(), $3, 'open') RETURNING id",
      [counter, user.uid, cash],
    );
    return r.rows[0];
  });
}

/** Đóng két (DC-1): tiền kỳ vọng do SERVER tính, client chỉ gửi số tiền đếm được. */
export async function closeSession(user: CurrentUser, sessionId: number, countedCash: unknown) {
  const counted = Number(countedCash);
  if (!Number.isInteger(counted) || counted < 0) throw new AppError(422, "Tiền đếm được phải là số nguyên không âm");
  return tx(async (c) => {
    const s = await c.query<{ id: number; status: string; opening_cash: number; cashier_id: number }>(
      "SELECT id, status, opening_cash, cashier_id FROM cash_sessions WHERE id = $1 FOR UPDATE",
      [sessionId],
    );
    const row = s.rows[0];
    if (!row) throw new AppError(404, "Không tìm thấy két");
    if (row.status !== "open") throw new AppError(409, "Két này đã đóng");
    if (user.role === "cashier" && row.cashier_id !== user.uid) throw new AppError(403, "Chỉ thu ngân mở két hoặc quản lý mới được đóng két này");
    const sales = await c.query<{ s: number }>(
      "SELECT COALESCE(sum(total), 0)::int AS s FROM orders WHERE cash_session_id = $1 AND status <> 'cancelled'",
      [sessionId],
    );
    const expected = tienKyVong(row.opening_cash, sales.rows[0].s);
    const pl = phanLoaiChenhLech(counted - expected);
    await c.query(
      `UPDATE cash_sessions SET closed_at = now(), expected_cash = $2, counted_cash = $3, status = $4, note = $5 WHERE id = $1`,
      [sessionId, expected, counted, pl.status, pl.note],
    );
    return { expected, counted, difference: counted - expected, status: pl.status };
  });
}

export async function approveSession(user: CurrentUser, sessionId: number) {
  const r = await queryOne<{ id: number }>(
    "UPDATE cash_sessions SET status = 'approved', approved_by = $2 WHERE id = $1 AND status = 'pending_approval' RETURNING id",
    [sessionId, user.uid],
  );
  if (!r) throw new AppError(409, "Két không ở trạng thái chờ duyệt");
}
