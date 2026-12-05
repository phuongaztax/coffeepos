"use server";
import { refresh } from "next/cache";
import { authorize } from "@/lib/auth";
import { toActionError, type ActionResult } from "@/lib/errors";
import { createShift, deleteShift } from "@/lib/services/shifts";

export async function createShiftAction(_: ActionResult | undefined, fd: FormData): Promise<ActionResult> {
  try {
    await authorize(["manager", "admin"]);
    await createShift({
      userId: fd.get("userId"), date: fd.get("date"), name: fd.get("name"),
      station: fd.get("station"), start: fd.get("start"), end: fd.get("end"),
    });
    refresh();
    return { ok: true, message: "Đã xếp ca" };
  } catch (e) {
    return toActionError(e);
  }
}

export async function deleteShiftAction(id: number): Promise<ActionResult> {
  try {
    await authorize(["manager", "admin"]);
    await deleteShift(id);
    refresh();
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
