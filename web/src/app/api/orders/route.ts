import { handle, readJson } from "@/lib/api";
import { authorize } from "@/lib/auth";
import { createOrder, listOrders } from "@/lib/services/orders";
import type { DongMon } from "@/lib/domain/don-hang";

/** Tạo đơn: 201 · chưa đăng nhập 401 · sai vai 403 · dữ liệu sai 422. Giá do server tính. */
export async function POST(req: Request) {
  return handle(async () => {
    const u = await authorize(["cashier", "manager", "admin"]);
    const b = await readJson(req);
    return createOrder(u, {
      source: String(b.source ?? ""),
      paymentMethod: String(b.paymentMethod ?? ""),
      items: (Array.isArray(b.items) ? b.items : []) as DongMon[],
    });
  }, 201);
}

export async function GET(req: Request) {
  return handle(async () => {
    await authorize(["cashier", "manager", "admin"]);
    const sp = new URL(req.url).searchParams;
    return listOrders({
      date: sp.get("date") ?? undefined,
      status: sp.get("status") ?? undefined,
      source: sp.get("source") ?? undefined,
      q: sp.get("q") ?? undefined,
      page: Number(sp.get("page") ?? 1) || 1,
    });
  });
}
