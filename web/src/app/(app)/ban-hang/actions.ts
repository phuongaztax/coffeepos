"use server";
import { authorize } from "@/lib/auth";
import { toActionError, type ActionResult } from "@/lib/errors";
import { createOrder, type CreateOrderInput } from "@/lib/services/orders";

export async function createOrderAction(input: CreateOrderInput): Promise<ActionResult<{ code: string; total: number }>> {
  try {
    const user = await authorize(["cashier", "manager", "admin"]);
    const r = await createOrder(user, input);
    return { ok: true, data: { code: r.code, total: r.total } };
  } catch (e) {
    return toActionError(e);
  }
}
