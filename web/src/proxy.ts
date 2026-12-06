import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

/** Kiểm tra lạc quan (chỉ đọc cookie, không truy vấn CSDL). Quyền thật kiểm ở từng trang/action/API. */
const COOKIE = process.env.SESSION_COOKIE_NAME || "coffeepos_session"; // khớp lib/session.ts
const HOME: Record<string, string> = { admin: "/bao-cao", manager: "/bao-cao", cashier: "/ban-hang", barista: "/quay-pha" };

async function readRole(req: NextRequest) {
  const token = req.cookies.get(COOKIE)?.value;
  if (!token || !process.env.SESSION_SECRET) return null;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET), { algorithms: ["HS256"] });
    return String(payload.role);
  } catch {
    return null;
  }
}

export default async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const role = await readRole(req);
  if (path === "/") return NextResponse.redirect(new URL(role ? HOME[role] ?? "/dang-nhap" : "/dang-nhap", req.nextUrl));
  if (path === "/dang-nhap") return role ? NextResponse.redirect(new URL(HOME[role] ?? "/", req.nextUrl)) : NextResponse.next();
  if (!role) return NextResponse.redirect(new URL("/dang-nhap", req.nextUrl));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|khong-co-quyen).*)"],
};
