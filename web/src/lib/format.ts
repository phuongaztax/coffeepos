const TZ = "Asia/Ho_Chi_Minh";

export const vnd = (n: number | string | null | undefined) =>
  new Intl.NumberFormat("vi-VN").format(Number(n ?? 0)) + "đ";

export const num = (n: number | string | null | undefined, digits = 0) =>
  new Intl.NumberFormat("vi-VN", { maximumFractionDigits: digits }).format(Number(n ?? 0));

export const dateTime = (d: Date | string | null | undefined) =>
  d ? new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, dateStyle: "short", timeStyle: "short" }).format(new Date(d)) : "—";

export const timeOnly = (d: Date | string | null | undefined) =>
  d ? new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }).format(new Date(d)) : "—";

export const dateOnly = (d: Date | string | null | undefined) =>
  d ? new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(d)) : "—";

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD */
export function todayVN() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Chờ pha",
  preparing: "Đang pha",
  done: "Hoàn tất",
  cancelled: "Đã hủy",
};

export const SOURCE_LABEL: Record<string, string> = {
  counter_1: "Quầy 1",
  counter_2: "Quầy 2",
  grabfood: "GrabFood",
  shopeefood: "ShopeeFood",
};

export const PAYMENT_LABEL: Record<string, string> = {
  cash: "Tiền mặt",
  transfer: "Chuyển khoản",
  app: "Qua app",
};

/** REQ-011: trạng thái tiền của đơn chuyển khoản. */
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  unpaid: "chờ tiền",
  paid: "đã nhận",
  expired: "hết hạn",
};

export const CASH_STATUS_LABEL: Record<string, string> = {
  open: "Đang mở",
  closed: "Đã đóng",
  pending_approval: "Chờ quản lý duyệt",
  approved: "Đã duyệt",
};
