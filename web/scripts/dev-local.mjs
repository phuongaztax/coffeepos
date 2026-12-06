/**
 * `npm run dev` (REQ-012): chạy Next.js dev trên PostgreSQL LOCAL, không bao giờ trên DB thật của VPS.
 * Biến môi trường của tiến trình được Next.js ưu tiên hơn .env.local → DATABASE_URL trong .env.local (đường hầm VPS) bị bỏ qua.
 * Cần trước: npm run db:dev:up && npm run db:dev:reset
 */
import { spawn } from "node:child_process";
import path from "node:path";

const env = {
  ...process.env,
  DATABASE_URL: process.env.DEV_DATABASE_URL ?? "postgresql://coffeepos_dev:coffeepos_dev@127.0.0.1:55435/coffeepos_dev",
  APP_ENV: "dev",
  EXPECTED_DB: "coffeepos_dev",
  SESSION_COOKIE_NAME: "coffeepos_dev_session",
  SESSION_SECRET: process.env.SESSION_SECRET ?? "dev-only-secret-khong-dung-o-production-0123456789",
};
console.log("DB dev: 127.0.0.1:55435/coffeepos_dev (không phải DB thật). Đăng nhập: chuquan / coffee123");
const next = path.join("node_modules", "next", "dist", "bin", "next");
const p = spawn(process.execPath, [next, "dev", ...process.argv.slice(2)], { env, stdio: "inherit" });
p.on("exit", (code) => process.exit(code ?? 0));
