/** Vitest globalSetup: dựng lại DB test, chạy `next start` trỏ vào DB test, kiểm tra đúng DB rồi mới cho chạy test. */
import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { resetTestDatabase, TEST_DATABASE_URL, TEST_HEALTH_ENV, TEST_PAYMENT_ENV, TEST_SESSION_SECRET } from "./test-db";

export const API_PORT = 3101;
let server: ChildProcess | undefined;

async function waitHealthy(url: string, ms = 60_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { if ((await fetch(url)).ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Server không lên: ${url}`);
}

export default async function setup() {
  await resetTestDatabase();
  const web = path.resolve(__dirname, "../..");
  server = spawn(process.execPath, [path.join(web, "node_modules/next/dist/bin/next"), "start", "-p", String(API_PORT)], {
    cwd: web,
    env: { ...process.env, ...TEST_PAYMENT_ENV, ...TEST_HEALTH_ENV, DATABASE_URL: TEST_DATABASE_URL, SESSION_SECRET: TEST_SESSION_SECRET, NODE_ENV: "production" },
    stdio: ["ignore", "inherit", "inherit"],
  });
  const base = `http://127.0.0.1:${API_PORT}`;
  await waitHealthy(`${base}/api/health`);

  // Chốt an toàn thứ hai: server phải đang đọc DB test (seed test có đúng 0 đơn, 7 món).
  const login = await fetch(`${base}/api/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "quanly", password: "coffee123" }) });
  const { token } = await login.json();
  const list = await (await fetch(`${base}/api/orders`, { headers: { authorization: `Bearer ${token}` } })).json();
  if (list.total !== 0) throw new Error(`Server không trỏ vào DB test (có ${list.total} đơn) — dừng`);

  return () => { server?.kill(); };
}
