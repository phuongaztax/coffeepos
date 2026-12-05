/** Luật đóng két (DC-1, giả định C2) — hàm thuần. Ngưỡng 20.000đ chờ chủ quán ký duyệt. */
export const NGUONG_THIEU = 20000;
export const TIEN_DAU_CA_MAC_DINH = 500000;

export function tienKyVong(tienDauCa: number, tienMatDaBan: number) {
  return tienDauCa + tienMatDaBan;
}

export type PhanLoai = { status: "closed" | "pending_approval"; note: string | null };

/** chenh = đếm − kỳ vọng */
export function phanLoaiChenhLech(chenh: number): PhanLoai {
  if (chenh === 0) return { status: "closed", note: null };
  if (chenh > 0) return { status: "closed", note: "Thừa tiền, ghi nhận" };
  if (chenh >= -NGUONG_THIEU) return { status: "closed", note: "Thiếu nhỏ, ghi chú" };
  return { status: "pending_approval", note: "Thiếu quá 20.000đ" };
}
