import { handle } from "@/lib/api";
import { authorize } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { getOrder } from "@/lib/services/orders";

export async function GET(_: Request, ctx: RouteContext<"/api/orders/[id]">) {
  return handle(async () => {
    await authorize();
    const { id } = await ctx.params;
    const o = await getOrder(id);
    if (!o) throw new AppError(404, "Không tìm thấy đơn");
    return o;
  });
}
