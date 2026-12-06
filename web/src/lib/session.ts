import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { Role } from "./roles";

// Staging và production chung tên miền (khác cổng) nên chung cookie → mỗi môi trường đặt tên riêng (REQ-012)
export const SESSION_COOKIE = process.env.SESSION_COOKIE_NAME || "coffeepos_session";
const TTL_SECONDS = 12 * 60 * 60; // 12 giờ ~ một ngày làm việc

export type SessionPayload = { uid: number; role: Role; name: string };

function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET thiếu hoặc quá ngắn (>= 32 ký tự)");
  return new TextEncoder().encode(s);
}

export async function signToken(p: SessionPayload) {
  return new SignJWT(p)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(key());
}

export async function verifyToken(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return { uid: Number(payload.uid), role: payload.role as Role, name: String(payload.name) };
  } catch {
    return null;
  }
}

export async function createSession(p: SessionPayload) {
  const token = await signToken(p);
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    // COOKIE_SECURE=false khi chạy production qua http (VPS cổng riêng, chưa có https)
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TTL_SECONDS,
  });
  return token;
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
