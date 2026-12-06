import "server-only";
import { query, queryOne, tx } from "../db";
import { AppError } from "../errors";
import type { CurrentUser } from "../auth";
import { kiemTraDon, tongTienDon, type DongMon } from "../domain/don-hang";
import { kiemTraChuyen } from "../domain/trang-thai";
import { maThanhToan } from "../domain/thanh-toan";
import { expireUnpaid } from "./payments";

export const SOURCES = ["counter_1", "counter_2", "grabfood", "shopeefood"] as const;
export const PAYMENTS = ["cash", "transfer", "app"] as const;

export type CreateOrderInput = {
  source: string;
  paymentMethod: string;
  items: DongMon[];
};

export type OrderRow = {
  id: string;
  code: string;
  source: string;
  payment_method: string;
  payment_status: string;
  status: string;
  total: number;
  created_at: Date;
  done_at: Date | null;
  cancelled_at: Date | null;
  cashier_name: string;
};

export type OrderItemRow = {
  product_id: number;
  name: string;
  size: "M" | "L";
  qty: number;
  unit_price: number;
  line_total: number;
};

/**
 * Tạo đơn (BH-1/2/3, DC-2):
 * - kiểm tra dữ liệu → 422
 * - giá đọc từ bảng products (bỏ qua mọi `price` client gửi)
 * - mã CP-YYMMDD-NNNN sinh bằng bộ đếm UPSERT nguyên tử → không trùng khi đồng thời
 * - đơn tiền mặt tại quầy phải có két đang mở ở quầy đó
 * - đơn chuyển khoản: chờ tiền (payment_status = unpaid) tới khi SePay báo về (REQ-011)
 */
export async function createOrder(user: CurrentUser, input: CreateOrderInput) {
  if (!(SOURCES as readonly string[]).includes(input.source)) throw new AppError(422, "Nguồn đơn không hợp lệ");
  const isApp = input.source === "grabfood" || input.source === "shopeefood";
  const payment = isApp ? "app" : input.paymentMethod;
  if (!isApp && payment !== "cash" && payment !== "transfer") {
    throw new AppError(422, "Hình thức thanh toán không hợp lệ");
  }

  const items = (input.items ?? []).map((i) => ({
    productId: Number(i.productId),
    size: i.size,
    qty: typeof i.qty === "number" ? i.qty : Number.NaN,
  })) as DongMon[];
  const loi = kiemTraDon(items);
  if (loi) throw new AppError(422, loi);

  return tx(async (c) => {
    const ids = [...new Set(items.map((i) => i.productId))];
    const prods = await c.query<{ id: number; price: number }>(
      "SELECT id, price FROM products WHERE id = ANY($1::int[]) AND active",
      [ids],
    );
    const bangGia = new Map(prods.rows.map((p) => [p.id, p.price]));
    if (bangGia.size !== ids.length) throw new AppError(422, "Có món không tồn tại hoặc đã ngừng bán");
    const { dong, tong } = tongTienDon(items, bangGia);

    let sessionId: number | null = null;
    const counter = isApp ? "counter_1" : input.source;
    if (payment === "cash") {
      const s = await c.query<{ id: number }>(
        "SELECT id FROM cash_sessions WHERE counter = $1 AND status = 'open' ORDER BY opened_at DESC LIMIT 1",
        [counter],
      );
      if (!s.rows[0]) throw new AppError(422, `Chưa mở két ở ${counter === "counter_1" ? "Quầy 1" : "Quầy 2"}. Vào "Két & đóng ca" để mở két.`);
      sessionId = s.rows[0].id;
    }

    const ctr = await c.query<{ day: string; n: number }>(
      `INSERT INTO order_counters (day, n) VALUES ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, 1)
       ON CONFLICT (day) DO UPDATE SET n = order_counters.n + 1
       RETURNING to_char(day, 'YYMMDD') AS day, n`,
    );
    const code = `CP-${ctr.rows[0].day}-${String(ctr.rows[0].n).padStart(4, "0")}`;

    const chuyenKhoan = payment === "transfer";
    const o = await c.query<{ id: string }>(
      `INSERT INTO orders (code, source, payment_method, status, cashier_id, cash_session_id, total, payment_status, payment_ref)
       VALUES ($1, $2, $3, 'pending', $4, $5, $6, $7, $8) RETURNING id`,
      [code, input.source, payment, user.uid, sessionId, tong, chuyenKhoan ? "unpaid" : "paid", chuyenKhoan ? maThanhToan(code) : null],
    );
    const orderId = o.rows[0].id;
    for (const d of dong) {
      await c.query(
        "INSERT INTO order_items (order_id, product_id, size, qty, unit_price) VALUES ($1, $2, $3, $4, $5)",
        [orderId, d.productId, d.size, d.qty, d.unitPrice],
      );
    }
    return { id: orderId, code, total: tong };
  });
}

const ORDER_SELECT = `
  SELECT o.id, o.code, o.source, o.payment_method, o.payment_status, o.status, o.total, o.created_at, o.done_at, o.cancelled_at,
         u.full_name AS cashier_name
  FROM orders o JOIN users u ON u.id = o.cashier_id`;

export async function getOrder(idOrCode: string) {
  const isId = /^\d+$/.test(idOrCode);
  const order = await queryOne<OrderRow>(`${ORDER_SELECT} WHERE ${isId ? "o.id = $1::bigint" : "o.code = $1"}`, [idOrCode]);
  if (!order) return null;
  const items = await query<OrderItemRow>(
    `SELECT i.product_id, p.name, i.size, i.qty, i.unit_price, i.line_total
     FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = $1 ORDER BY i.id`,
    [order.id],
  );
  return { ...order, items };
}

export type OrderFilter = { date?: string; status?: string; source?: string; q?: string; page?: number };
export const PAGE_SIZE = 30;

export async function listOrders(f: OrderFilter) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (f.date) { params.push(f.date); where.push(`(o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = $${params.length}::date`); }
  if (f.status) { params.push(f.status); where.push(`o.status = $${params.length}`); }
  if (f.source) { params.push(f.source); where.push(`o.source = $${params.length}`); }
  if (f.q) { params.push(`%${f.q.trim().toUpperCase()}%`); where.push(`o.code LIKE $${params.length}`); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const page = Math.max(1, f.page ?? 1);
  await expireUnpaid();
  const [rows, agg] = await Promise.all([
    query<OrderRow & { item_count: number }>(
      `${ORDER_SELECT.replace("u.full_name AS cashier_name", "u.full_name AS cashier_name, (SELECT sum(qty)::int FROM order_items i WHERE i.order_id = o.id) AS item_count")}
       ${w} ORDER BY o.created_at DESC LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
      params,
    ),
    queryOne<{ n: number; revenue: number }>(
      `SELECT count(*)::int AS n, COALESCE(sum(total) FILTER (WHERE status <> 'cancelled' AND payment_status = 'paid'), 0)::bigint AS revenue FROM orders o ${w}`,
      params,
    ),
  ]);
  return { rows, total: agg?.n ?? 0, revenue: Number(agg?.revenue ?? 0), page, pages: Math.max(1, Math.ceil((agg?.n ?? 0) / PAGE_SIZE)) };
}

/** Đổi trạng thái (QP-1): khóa dòng để hai máy bấm cùng lúc không ghi đè nhau. */
export async function changeStatus(user: CurrentUser, orderId: string, to: unknown) {
  if (!/^\d+$/.test(orderId)) throw new AppError(404, "Không tìm thấy đơn");
  return tx(async (c) => {
    const cur = await c.query<{ status: string; code: string; payment_status: string }>(
      "SELECT status, code, payment_status FROM orders WHERE id = $1::bigint FOR UPDATE",
      [orderId],
    );
    if (!cur.rows[0]) throw new AppError(404, "Không tìm thấy đơn");
    const kq = kiemTraChuyen(cur.rows[0].status, to, user.role);
    if (!kq.ok) throw new AppError(kq.status, kq.message);
    // REQ-011: chưa nhận tiền chuyển khoản thì chưa được pha
    if (to === "preparing" && cur.rows[0].payment_status !== "paid") {
      throw new AppError(409, "Đơn chưa thanh toán (đang chờ chuyển khoản)");
    }
    await c.query(
      `UPDATE orders SET status = $2,
         done_at = CASE WHEN $2 = 'done' THEN now() ELSE done_at END,
         cancelled_at = CASE WHEN $2 = 'cancelled' THEN now() ELSE cancelled_at END
       WHERE id = $1::bigint`,
      [orderId, to],
    );
    return { code: cur.rows[0].code, status: to as string };
  });
}

/** Bảng quầy pha: đơn đang chờ/đang pha (mọi ngày) + 20 đơn hoàn tất gần nhất hôm nay. */
export async function barBoard() {
  await expireUnpaid();
  const rows = await query<OrderRow & { items: { name: string; size: string; qty: number }[] }>(
    `${ORDER_SELECT.replace(
      "u.full_name AS cashier_name",
      `u.full_name AS cashier_name,
       (SELECT json_agg(json_build_object('name', p.name, 'size', i.size, 'qty', i.qty) ORDER BY i.id)
          FROM order_items i JOIN products p ON p.id = i.product_id WHERE i.order_id = o.id) AS items`,
    )}
     WHERE (o.status IN ('pending', 'preparing') AND o.payment_status = 'paid')   -- REQ-011: chờ tiền về mới pha
        OR (o.status = 'done' AND o.done_at >= date_trunc('day', now()))
     ORDER BY o.created_at`,
  );
  return {
    pending: rows.filter((r) => r.status === "pending"),
    preparing: rows.filter((r) => r.status === "preparing"),
    done: rows.filter((r) => r.status === "done").slice(-20).reverse(),
  };
}
