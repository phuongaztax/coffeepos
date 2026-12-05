"use server";
import { refresh } from "next/cache";
import { authorize } from "@/lib/auth";
import { toActionError, type ActionResult } from "@/lib/errors";
import { checkIn, checkOut } from "@/lib/services/attendance";

export async function checkInAction(): Promise<ActionResult> {
  try {
    const u = await authorize();
    await checkIn(u.uid);
    refresh();
    return { ok: true, message: "Đã vào ca" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function checkOutAction(): Promise<ActionResult> {
  try {
    const u = await authorize();
    await checkOut(u.uid);
    refresh();
    return { ok: true, message: "Đã ra ca" };
  } catch (e) {
    return toActionError(e);
  }
}
