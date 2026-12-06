/**
 * Nạp lại DB DEV trên máy (REQ-012): schema + dữ liệu mẫu tháng 11/2026 + mọi migration.
 * Chốt an toàn: chỉ chạy với DB tên *_dev ở localhost — không bao giờ xóa DB thật trên VPS.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { runMigrations } from "./migrate.mjs";

const URL = process.env.DEV_DATABASE_URL ?? "postgresql://coffeepos_dev:coffeepos_dev@127.0.0.1:55435/coffeepos_dev";
const u = new globalThis.URL(URL);
if (!u.pathname.endsWith("_dev") || !["127.0.0.1", "localhost"].includes(u.hostname)) {
  console.error(`Từ chối: ${u.hostname}${u.pathname} không phải DB dev trên máy`);
  process.exit(1);
}
const ROOT = path.resolve(process.cwd(), "..");
const sql = (p) => readFileSync(path.join(ROOT, p), "utf8");

const c = new pg.Client({ connectionString: URL });
await c.connect();
try {
  const { rows } = await c.query("SELECT current_database() AS db");
  if (!rows[0].db.endsWith("_dev")) throw new Error(`Từ chối: đang nối tới ${rows[0].db}`);
  await c.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
  await c.query(sql("db/schema.sql"));
  await c.query(sql("db/seed-thang-11-2026.sql"));
  const { applied } = await runMigrations(c, { dir: path.join(ROOT, "db/migrations"), expectedDb: "coffeepos_dev" });
  console.log(`DB dev sẵn sàng: ${rows[0].db} (${applied.length} migration). Mật khẩu mọi tài khoản: coffee123`);
} finally {
  await c.end();
}
