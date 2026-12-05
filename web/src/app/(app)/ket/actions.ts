"use server";
import { refresh } from "next/cache";
import { authorize } from "@/lib/auth";
import { toActionError, type ActionResult } from "@/lib/errors";
import { approveSession, closeSession, openSession } from "@/lib/services/cash";

export async function openSessionAction(_: ActionResult | undefined, fd: FormData): Promise<ActionResult> {
  try {
    const u = await authorize(["cashier", "manager", "admin"]);
    await openSession(u, fd.get("counter"), fd.get("openingCash"));
    refresh();
    return { ok: true, message: "Đã mở két" };
  } catch (e) {
    return toActionError(e);
  }
}

export type CloseResult = ActionResult<{ expected: number; counted: number; difference: number; status: string }>;

/** Client chỉ gửi tiền đếm được; tiền kỳ vọng do server tính (DC-1). */
export async function closeSessionAction(sessionId: number, _: CloseResult | undefined, fd: FormData): Promise<CloseResult> {
  try {
    const u = await authorize(["cashier", "manager", "admin"]);
    const r = await closeSession(u, sessionId, fd.get("countedCash"));
    refresh();
    return { ok: true, data: r };
  } catch (e) {
    return toActionError(e);
  }
}

export async function approveAction(sessionId: number): Promise<ActionResult> {
  try {
    const u = await authorize(["manager", "admin"]);
    await approveSession(u, sessionId);
    refresh();
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
