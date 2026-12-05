"use server";
import { refresh } from "next/cache";
import { authorize } from "@/lib/auth";
import { toActionError, type ActionResult } from "@/lib/errors";
import { changeStatus } from "@/lib/services/orders";

export async function changeStatusAction(orderId: string, to: string): Promise<ActionResult> {
  try {
    const user = await authorize();
    await changeStatus(user, orderId, to);
    refresh();
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
