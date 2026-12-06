/** Thanh toán chuyển khoản VietQR + đối chiếu giao dịch SePay (REQ-011) — hàm thuần, không đụng DB. */

/** Chủ quán chốt 2026-12-06: QR chờ tối đa 10 phút rồi tự hủy đơn. */
export const QR_HET_HAN_PHUT = 10;

const vnd = (n: number) => new Intl.NumberFormat("vi-VN").format(n) + "đ";

/** "CP-261206-0042" → "CP2612060042". Không dấu gạch vì nhiều ngân hàng xóa ký tự đặc biệt trong nội dung. */
export function maThanhToan(code: string) {
  return code.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

/**
 * Tìm mã CP + 10 chữ số. Ưu tiên trường `code` SePay đã nhận diện; sau đó tìm trong nội dung
 * (bỏ dấu cách, dấu chấm, gạch… và không phân biệt hoa thường).
 */
export function timMaThanhToan(content: string | null | undefined, code?: string | null): string | null {
  for (const s of [code, content]) {
    const m = (s ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").match(/CP(\d{10})/);
    if (m) return `CP${m[1]}`;
  }
  return null;
}

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) — chuẩn EMVCo dùng cho VietQR. */
export function crc16(s: string) {
  let crc = 0xffff;
  for (const b of new TextEncoder().encode(s)) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

const tlv = (id: string, value: string) => `${id}${String(value.length).padStart(2, "0")}${value}`;

/** Chuỗi VietQR (NAPAS 247, chuyển tới số tài khoản) có sẵn số tiền + nội dung. */
export function vietQrPayload(p: { bin: string; accountNo: string; amount: number; info: string }) {
  const nguoiNhan = tlv("00", p.bin) + tlv("01", p.accountNo);
  const s =
    tlv("00", "01") +                     // phiên bản
    tlv("01", "12") +                     // QR động (dùng một lần, có số tiền)
    tlv("38", tlv("00", "A000000727") + tlv("01", nguoiNhan) + tlv("02", "QRIBFTTA")) +
    tlv("53", "704") +                    // VND
    tlv("54", String(Math.round(p.amount))) +
    tlv("58", "VN") +
    tlv("62", tlv("08", p.info)) +
    "6304";
  return s + crc16(s);
}

/** BIN giả cho chế độ trải nghiệm: không có ngân hàng nào mang mã này → quét không chuyển được tiền thật. */
export const BIN_TRAI_NGHIEM = "000000";

/** BIN dùng để vẽ QR. Chưa có BIN thật: trải nghiệm → BIN giả; chạy thật → không vẽ QR (null). */
export function binChoQr(bin: string | null, traiNghiem: boolean) {
  return bin ?? (traiNghiem ? BIN_TRAI_NGHIEM : null);
}

export type GiaoDichVao = {
  transferType: string;
  amount: number;
  accountNumber: string | null;
  subAccount: string | null;
};
export type DonCanTra = { total: number; status: string; payment_status: string };
export type KetQuaXet =
  | { loai: "matched" }
  | { loai: "review"; lyDo: string }
  | { loai: "ignored"; lyDo: string };

/**
 * Bảng quyết định cho một giao dịch SePay. Chủ quán chốt: chỉ tự xác nhận khi ĐÚNG số tiền;
 * thiếu/thừa, đơn đã hủy/hết hạn, đơn đã trả → quản lý duyệt.
 */
export function xetGiaoDich(g: GiaoDichVao, taiKhoanQuan: string, don: DonCanTra | null): KetQuaXet {
  if (g.transferType !== "in") return { loai: "ignored", lyDo: "Tiền ra" };
  if (g.accountNumber !== taiKhoanQuan && g.subAccount !== taiKhoanQuan) {
    return { loai: "ignored", lyDo: "Không phải tài khoản nhận tiền của quán" };
  }
  if (!don) return { loai: "review", lyDo: "Không khớp đơn nào (nội dung chuyển khoản không có mã đơn)" };
  if (don.payment_status === "paid") return { loai: "review", lyDo: "Đơn đã thanh toán trước đó — khách chuyển hai lần?" };
  if (don.status === "cancelled") return { loai: "review", lyDo: "Đơn đã hủy hoặc hết hạn QR — tiền về muộn" };
  if (g.amount < don.total) return { loai: "review", lyDo: `Chuyển thiếu ${vnd(don.total - g.amount)}` };
  if (g.amount > don.total) return { loai: "review", lyDo: `Chuyển thừa ${vnd(g.amount - don.total)}` };
  return { loai: "matched" };
}
