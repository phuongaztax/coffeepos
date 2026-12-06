import { handle, readJson } from "@/lib/api";
import { authorize } from "@/lib/auth";
import { resolveBankTransaction } from "@/lib/services/payments";

/** REQ-011 đối soát: {action:"confirm-order"} ghép giao dịch vào đơn; {action:"resolve", note} đánh dấu đã xử lý. */
export async function POST(req: Request, ctx: RouteContext<"/api/bank-transactions/[id]">) {
  return handle(async () => {
    const u = await authorize(["manager", "admin"]);
    const { id } = await ctx.params;
    const b = await readJson(req);
    return resolveBankTransaction(u, id, b.action, b.note);
  });
}
