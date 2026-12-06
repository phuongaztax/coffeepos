import "server-only";
import { query, queryOne } from "../db";

export async function latestMonth() {
  const r = await queryOne<{ m: string | null }>(
    "SELECT to_char(max(created_at) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM') AS m FROM orders",
  );
  return r?.m ?? null;
}

export async function monthsWithOrders() {
  const r = await query<{ m: string }>(
    "SELECT DISTINCT to_char(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM') AS m FROM orders ORDER BY 1 DESC",
  );
  return r.map((x) => x.m);
}

/** Doanh thu chỉ tính đơn đã nhận tiền (REQ-011: đơn chuyển khoản chưa trả không tính). */
const IN_MONTH = "to_char(o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM') = $1";

export async function monthReport(month: string) {
  const [kpi, daily, hourly, top, sources, payments] = await Promise.all([
    queryOne<{ orders: number; revenue: number; cancelled: number; cups: number }>(
      `SELECT count(*) FILTER (WHERE o.status <> 'cancelled' AND o.payment_status = 'paid')::int AS orders,
              COALESCE(sum(o.total) FILTER (WHERE o.status <> 'cancelled' AND o.payment_status = 'paid'), 0)::bigint AS revenue,
              count(*) FILTER (WHERE o.status = 'cancelled')::int AS cancelled,
              COALESCE((SELECT sum(i.qty) FROM order_items i JOIN orders o ON o.id = i.order_id WHERE ${IN_MONTH} AND o.status <> 'cancelled' AND o.payment_status = 'paid'), 0)::int AS cups
       FROM orders o WHERE ${IN_MONTH}`,
      [month],
    ),
    query<{ day: string; revenue: number; orders: number; weekend: boolean }>(
      `SELECT to_char(o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS day,
              sum(o.total)::bigint AS revenue, count(*)::int AS orders,
              extract(isodow FROM (o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')) IN (6, 7) AS weekend
       FROM orders o WHERE ${IN_MONTH} AND o.status <> 'cancelled' AND o.payment_status = 'paid' GROUP BY 1, 4 ORDER BY 1`,
      [month],
    ),
    query<{ hour: number; orders: number }>(
      `SELECT extract(hour FROM o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::int AS hour, count(*)::int AS orders
       FROM orders o WHERE ${IN_MONTH} AND o.status <> 'cancelled' AND o.payment_status = 'paid' GROUP BY 1 ORDER BY 1`,
      [month],
    ),
    query<{ name: string; cups: number; revenue: number }>(
      `SELECT p.name, sum(i.qty)::int AS cups, sum(i.line_total)::bigint AS revenue
       FROM order_items i JOIN orders o ON o.id = i.order_id JOIN products p ON p.id = i.product_id
       WHERE ${IN_MONTH} AND o.status <> 'cancelled' AND o.payment_status = 'paid' GROUP BY p.name ORDER BY cups DESC LIMIT 8`,
      [month],
    ),
    query<{ source: string; orders: number; revenue: number }>(
      `SELECT o.source, count(*)::int AS orders, sum(o.total)::bigint AS revenue
       FROM orders o WHERE ${IN_MONTH} AND o.status <> 'cancelled' AND o.payment_status = 'paid' GROUP BY 1 ORDER BY 2 DESC`,
      [month],
    ),
    query<{ payment_method: string; orders: number; revenue: number }>(
      `SELECT o.payment_method, count(*)::int AS orders, sum(o.total)::bigint AS revenue
       FROM orders o WHERE ${IN_MONTH} AND o.status <> 'cancelled' AND o.payment_status = 'paid' GROUP BY 1 ORDER BY 2 DESC`,
      [month],
    ),
  ]);
  const num = <T extends Record<string, unknown>>(rows: T[], k: keyof T) => rows.map((r) => ({ ...r, [k]: Number(r[k]) }));
  return {
    kpi: { orders: kpi?.orders ?? 0, revenue: Number(kpi?.revenue ?? 0), cancelled: kpi?.cancelled ?? 0, cups: kpi?.cups ?? 0 },
    daily: num(daily, "revenue"),
    hourly,
    top: num(top, "revenue"),
    sources: num(sources, "revenue"),
    payments: num(payments, "revenue"),
  };
}
