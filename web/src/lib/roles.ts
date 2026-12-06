export type Role = "admin" | "manager" | "cashier" | "barista";

export const ROLE_LABEL: Record<Role, string> = {
  admin: "Chủ quán",
  manager: "Quản lý",
  cashier: "Thu ngân",
  barista: "Pha chế",
};

export type NavItem = { href: string; label: string; roles: Role[] };

/** Màn hình và vai được vào. Server kiểm tra lại quyền ở từng action/API. */
export const NAV: NavItem[] = [
  { href: "/ban-hang", label: "Bán hàng", roles: ["cashier", "manager", "admin"] },
  { href: "/quay-pha", label: "Quầy pha", roles: ["barista", "cashier", "manager", "admin"] },
  { href: "/don-hang", label: "Đơn hàng", roles: ["cashier", "manager", "admin"] },
  { href: "/ket", label: "Két & đóng ca", roles: ["cashier", "manager", "admin"] },
  { href: "/cham-cong", label: "Chấm công", roles: ["cashier", "barista", "manager", "admin"] },
  { href: "/ca-lam", label: "Lịch ca", roles: ["cashier", "barista", "manager", "admin"] },
  { href: "/san-pham", label: "Sản phẩm", roles: ["cashier", "manager", "admin"] },
  { href: "/luong", label: "Bảng lương", roles: ["manager", "admin"] },
  { href: "/bao-cao", label: "Báo cáo", roles: ["manager", "admin"] },
  { href: "/doi-soat", label: "Đối soát CK", roles: ["manager", "admin"] },
  { href: "/huong-dan", label: "Hướng dẫn", roles: ["cashier", "barista", "manager", "admin"] },
];

export const HOME_BY_ROLE: Record<Role, string> = {
  admin: "/bao-cao",
  manager: "/bao-cao",
  cashier: "/ban-hang",
  barista: "/quay-pha",
};

export function canAccess(role: Role, href: string) {
  const item = NAV.find((n) => href === n.href || href.startsWith(n.href + "/"));
  return item ? item.roles.includes(role) : true;
}
