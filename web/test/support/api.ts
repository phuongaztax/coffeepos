import request from "supertest";
import { testPool } from "./test-db";

export const BASE = "http://127.0.0.1:3101";
export const api = () => request(BASE);
export const db = testPool();

export async function tokenOf(username: string) {
  const r = await api().post("/api/login").send({ username, password: "coffee123" });
  if (r.status !== 200) throw new Error(`Đăng nhập ${username} thất bại: ${r.status}`);
  return r.body.token as string;
}

export async function counts() {
  const { rows } = await db.query<{ orders: number; items: number }>(
    "SELECT (SELECT count(*) FROM orders)::int AS orders, (SELECT count(*) FROM order_items)::int AS items",
  );
  return rows[0];
}
