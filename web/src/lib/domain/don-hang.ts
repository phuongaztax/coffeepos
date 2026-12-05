/** Luật bán hàng (BH-1, BH-2, BH-3) — hàm thuần, không đụng CSDL. */

export const SIZE_L_PHU_THU = 6000;
export const SO_LUONG_MIN = 1;
export const SO_LUONG_MAX = 50;
export const MSG_SO_LUONG = `Số lượng từ ${SO_LUONG_MIN} đến ${SO_LUONG_MAX}`;

export type Size = "M" | "L";
export type DongMon = { productId: number; size: Size; qty: number };
export type DongDaTinh = DongMon & { unitPrice: number; lineTotal: number };

/** Kiểm tra dữ liệu đơn. Trả về thông báo lỗi đầu tiên hoặc null nếu hợp lệ. */
export function kiemTraDon(items: unknown): string | null {
  if (!Array.isArray(items) || items.length === 0) return "Đơn phải có ít nhất một món";
  const tongTheoMon = new Map<number, number>();
  for (const it of items as Partial<DongMon>[]) {
    if (!it || !Number.isInteger(it.productId) || (it.productId as number) <= 0) return "Món không hợp lệ";
    if (it.size !== "M" && it.size !== "L") return "Size phải là M hoặc L";
    if (!Number.isInteger(it.qty)) return MSG_SO_LUONG;
    const q = it.qty as number;
    if (q < SO_LUONG_MIN || q > SO_LUONG_MAX) return MSG_SO_LUONG;
    // Giả định A7: 1–50 ly tính theo tổng của cùng một món trong đơn
    const tong = (tongTheoMon.get(it.productId as number) ?? 0) + q;
    if (tong > SO_LUONG_MAX) return MSG_SO_LUONG;
    tongTheoMon.set(it.productId as number, tong);
  }
  return null;
}

/** Đơn giá theo size: giá gốc (từ CSDL) + 6.000đ nếu size L. */
export function donGia(giaGoc: number, size: Size) {
  return giaGoc + (size === "L" ? SIZE_L_PHU_THU : 0);
}

/**
 * Tổng tiền đơn. `bangGia` là giá lấy từ CSDL theo productId — KHÔNG dùng giá client gửi.
 * Ném lỗi nếu món không có trong bảng giá.
 */
export function tongTienDon(items: DongMon[], bangGia: Map<number, number>) {
  const dong: DongDaTinh[] = items.map((it) => {
    const gia = bangGia.get(it.productId);
    if (gia === undefined) throw new Error(`Món ${it.productId} không tồn tại hoặc đã ngừng bán`);
    const unitPrice = donGia(gia, it.size);
    return { ...it, unitPrice, lineTotal: unitPrice * it.qty };
  });
  return { dong, tong: dong.reduce((s, d) => s + d.lineTotal, 0) };
}
