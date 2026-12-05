/** Luật chuyển trạng thái đơn (QP-1, giả định B1–B3) — hàm thuần. */
import type { Role } from "../roles";

export const TRANG_THAI = ["pending", "preparing", "done", "cancelled"] as const;
export type TrangThai = (typeof TRANG_THAI)[number];

/** Bước hợp lệ và vai được bấm. */
export const BUOC: Record<string, { label: string; roles: Role[] }> = {
  "pending>preparing": { label: "Nhận", roles: ["barista", "manager", "admin"] },
  "preparing>done": { label: "Hoàn tất", roles: ["barista", "manager", "admin"] },
  "pending>cancelled": { label: "Hủy", roles: ["cashier", "manager", "admin"] },
};

export type KetQuaChuyen = { ok: true } | { ok: false; status: 403 | 409 | 422; message: string };

export function kiemTraChuyen(tu: string, den: unknown, role: Role): KetQuaChuyen {
  if (typeof den !== "string" || !(TRANG_THAI as readonly string[]).includes(den)) {
    return { ok: false, status: 422, message: "Trạng thái không hợp lệ" };
  }
  const buoc = BUOC[`${tu}>${den}`];
  if (!buoc) {
    return { ok: false, status: 409, message: `Không thể chuyển từ "${tu}" sang "${den}"` };
  }
  if (!buoc.roles.includes(role)) {
    return { ok: false, status: 403, message: "Bạn không có quyền thực hiện bước này" };
  }
  return { ok: true };
}

/** Các nút được hiện cho một đơn ở trạng thái `tu` với vai `role`. */
export function buocDuocBam(tu: string, role: Role) {
  return Object.entries(BUOC)
    .filter(([k, v]) => k.startsWith(tu + ">") && v.roles.includes(role))
    .map(([k, v]) => ({ den: k.split(">")[1] as TrangThai, label: v.label }));
}
