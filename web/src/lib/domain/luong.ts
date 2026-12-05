/** Tính giờ và lương (DC-3, giả định C3–C5) — hàm thuần. */
export const PHUT_CHUAN_MOT_LAN = 8 * 60;
export const HE_SO_TANG_CA = 1.5;

/** Số phút làm của một lần chấm công. Quên ra ca → null (không tính). Qua nửa đêm vẫn dương. */
export function tinhGio(checkIn: Date, checkOut: Date | null): number | null {
  if (!checkOut) return null;
  const phut = Math.round((checkOut.getTime() - checkIn.getTime()) / 60000);
  if (phut < 0) throw new Error("Giờ ra ca trước giờ vào ca");
  return phut;
}

export function tachTangCa(phut: number) {
  return { thuong: Math.min(phut, PHUT_CHUAN_MOT_LAN), tangCa: Math.max(phut - PHUT_CHUAN_MOT_LAN, 0) };
}

export type LanCham = { checkIn: Date; checkOut: Date | null };

export function tinhLuong(lanCham: LanCham[], luongGio: number) {
  let thuong = 0, tangCa = 0, quenRaCa = 0;
  for (const l of lanCham) {
    const phut = tinhGio(l.checkIn, l.checkOut);
    if (phut === null) { quenRaCa++; continue; }
    const t = tachTangCa(phut);
    thuong += t.thuong;
    tangCa += t.tangCa;
  }
  const luong = Math.round(((thuong + tangCa * HE_SO_TANG_CA) * luongGio) / 60);
  return { phutThuong: thuong, phutTangCa: tangCa, quenRaCa, luong };
}

export function kyLuongHopLe(period: unknown): period is string {
  return typeof period === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(period);
}
