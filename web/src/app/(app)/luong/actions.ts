"use server";
import { refresh } from "next/cache";
import { authorize } from "@/lib/auth";
import { toActionError, type ActionResult } from "@/lib/errors";
import { generatePayroll } from "@/lib/services/payroll";

export async function generatePayrollAction(_: ActionResult | undefined, fd: FormData): Promise<ActionResult> {
  try {
    await authorize(["manager", "admin"]);
    const n = await generatePayroll(fd.get("period"));
    refresh();
    return { ok: true, message: `Đã tính lương cho ${n} nhân viên` };
  } catch (e) {
    return toActionError(e);
  }
}
