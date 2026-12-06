import { handle, readJson } from "@/lib/api";
import { authorize } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { confirmPaymentManual, getPayment } from "@/lib/services/payments";

/** REQ-011: trạng thái thanh toán + chuỗi VietQR. POS hỏi 2 giây một lần. */
export async function GET(_: Request, ctx: RouteContext<"/api/orders/[id]/payment">) {
  return handle(async () => {
    await authorize(["cashier", "manager", "admin"]);
    const { id } = await ctx.params;
    return getPayment(id);
  });
}

/** Quản lý/chủ quán xác nhận tay đã nhận tiền: {action:"confirm"}. */
export async function POST(req: Request, ctx: RouteContext<"/api/orders/[id]/payment">) {
  return handle(async () => {
    const u = await authorize(["manager", "admin"]);
    const { id } = await ctx.params;
    const b = await readJson(req);
    if (b.action !== "confirm") throw new AppError(422, "Thao tác không hợp lệ");
    return confirmPaymentManual(u, id);
  });
}
