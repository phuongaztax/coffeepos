"use server";
import { refresh } from "next/cache";
import { authorize } from "@/lib/auth";
import { toActionError, type ActionResult } from "@/lib/errors";
import { createProduct, updateProduct } from "@/lib/services/products";

/** Chỉ admin (chủ quán) được sửa giá, thêm món — luật bán hàng bài 1. */
export async function createProductAction(_: ActionResult | undefined, fd: FormData): Promise<ActionResult> {
  try {
    await authorize(["admin"]);
    const p = await createProduct({ name: String(fd.get("name") ?? ""), category: String(fd.get("category") ?? ""), price: fd.get("price") });
    refresh();
    return { ok: true, message: `Đã thêm "${p?.name}"` };
  } catch (e) {
    return toActionError(e);
  }
}

export async function updatePriceAction(id: number, price: number): Promise<ActionResult> {
  try {
    await authorize(["admin"]);
    await updateProduct(id, { price });
    refresh();
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

/** REQ-010: sửa tên, nhóm (sửa lỗi gõ). Chỉ chủ quán. */
export async function renameProductAction(id: number, name: string, category: string): Promise<ActionResult> {
  try {
    await authorize(["admin"]);
    await updateProduct(id, { name, category });
    refresh();
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}

export async function toggleActiveAction(id: number, active: boolean): Promise<ActionResult> {
  try {
    await authorize(["admin"]);
    await updateProduct(id, { active });
    refresh();
    return { ok: true };
  } catch (e) {
    return toActionError(e);
  }
}
