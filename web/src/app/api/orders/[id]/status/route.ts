import { handle, readJson } from "@/lib/api";
import { authorize } from "@/lib/auth";
import { changeStatus } from "@/lib/services/orders";

/** QP-1: đổi trạng thái. Trạng thái lạ 422 · bước cấm 409 · sai vai 403. */
export async function PATCH(req: Request, ctx: RouteContext<"/api/orders/[id]/status">) {
  return handle(async () => {
    const u = await authorize();
    const { id } = await ctx.params;
    const b = await readJson(req);
    return changeStatus(u, id, b.status);
  });
}
