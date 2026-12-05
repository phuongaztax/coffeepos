import "server-only";
import bcrypt from "bcryptjs";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { queryOne } from "./db";
import { AppError } from "./errors";
import type { Role } from "./roles";
import { SESSION_COOKIE, verifyToken, type SessionPayload } from "./session";

export type CurrentUser = SessionPayload;

/** Đọc phiên từ cookie hoặc header Authorization: Bearer <token>. */
export async function getUser(): Promise<CurrentUser | null> {
  const fromCookie = (await cookies()).get(SESSION_COOKIE)?.value;
  const auth = (await headers()).get("authorization");
  const fromHeader = auth?.startsWith("Bearer ") ? auth.slice(7) : undefined;
  return verifyToken(fromCookie ?? fromHeader);
}

/** Dùng trong trang: chưa đăng nhập → /dang-nhap; sai vai → /khong-co-quyen. */
export async function requirePageUser(roles?: Role[]) {
  const u = await getUser();
  if (!u) redirect("/dang-nhap");
  if (roles && !roles.includes(u.role)) redirect("/khong-co-quyen");
  return u;
}

/** Dùng trong action/API: ném AppError 401/403 (authorize()). */
export async function authorize(roles?: Role[]) {
  const u = await getUser();
  if (!u) throw new AppError(401, "Chưa đăng nhập");
  if (roles && !roles.includes(u.role)) throw new AppError(403, "Bạn không có quyền thực hiện thao tác này");
  return u;
}

export async function checkCredentials(username: string, password: string): Promise<CurrentUser | null> {
  const row = await queryOne<{ id: number; role: Role; full_name: string; password_hash: string | null; active: boolean }>(
    "SELECT id, role, full_name, password_hash, active FROM users WHERE username = $1",
    [username.trim().toLowerCase()],
  );
  if (!row || !row.active || !row.password_hash) return null;
  const ok = await bcrypt.compare(password, row.password_hash);
  return ok ? { uid: row.id, role: row.role, name: row.full_name } : null;
}
