/**
 * Kết nối + dựng lại CSDL KIỂM THỬ. Có chốt an toàn: chỉ chạy khi tên DB kết thúc bằng "_test"
 * và máy chủ là localhost (hoặc đang chạy trong CI) — không bao giờ xóa nhầm DB thật trên VPS.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";
import { runMigrations } from "../../scripts/migrate.mjs";

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://coffeepos_test:coffeepos_test@127.0.0.1:55434/coffeepos_test";
export const TEST_SESSION_SECRET = "test-secret-chi-dung-cho-kiem-thu-0123456789abcdef";
/** REQ-011: tài khoản nhận tiền + khóa webhook GIẢ, chỉ dùng cho kiểm thử. */
export const TEST_PAYMENT_ENV = {
  BANK_BIN: "970436",
  BANK_NAME: "Ngân hàng test",
  BANK_ACCOUNT_NO: "0000000001",
  BANK_ACCOUNT_NAME: "COFFEEPOS TEST",
  SEPAY_WEBHOOK_KEY: "khoa-webhook-chi-dung-cho-kiem-thu",
};

export function assertTestDatabase(url = TEST_DATABASE_URL) {
  const u = new URL(url);
  const db = u.pathname.replace(/^\//, "");
  const localHost = ["127.0.0.1", "localhost", "::1"].includes(u.hostname);
  if (!db.endsWith("_test")) throw new Error(`Từ chối: DB "${db}" không phải DB kiểm thử (phải kết thúc bằng _test)`);
  if (!localHost && !process.env.CI) throw new Error(`Từ chối: DB kiểm thử phải ở localhost, đang là ${u.hostname}`);
  if (u.port === "55433" || u.port === "5433") throw new Error("Từ chối: cổng 55433/5433 là DB thật qua đường hầm VPS");
}

const ROOT = path.resolve(__dirname, "../../..");
export const MIGRATIONS_DIR = path.join(ROOT, "db/migrations");
/** Biến môi trường cho server test: kiểm tra đúng DB + đủ migration như production (REQ-012). */
export const TEST_HEALTH_ENV = { APP_ENV: "test", EXPECTED_DB: "coffeepos_test", MIGRATIONS_DIR };
const sql = (p: string) => readFileSync(path.join(ROOT, p), "utf8");

export function testPool() {
  assertTestDatabase();
  return new pg.Pool({ connectionString: TEST_DATABASE_URL, max: 3, options: "-c TimeZone=Asia/Ho_Chi_Minh" });
}

/** Xóa sạch schema public rồi tạo lại: schema thật của dự án + seed test + migration web. */
export async function resetTestDatabase() {
  assertTestDatabase();
  const c = new pg.Client({ connectionString: TEST_DATABASE_URL });
  await c.connect();
  try {
    const { rows } = await c.query<{ db: string }>("SELECT current_database() AS db");
    if (!rows[0].db.endsWith("_test")) throw new Error(`Từ chối: đang kết nối tới ${rows[0].db}`);
    await c.query("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;");
    await c.query(sql("db/schema.sql"));
    await c.query(sql("web/test/fixtures/seed-test.sql"));
    // mọi migration theo thứ tự tên file (001, 002, …), ghi vào schema_migrations như khi deploy thật
    await runMigrations(c, { dir: MIGRATIONS_DIR, expectedDb: "coffeepos_test" });
  } finally {
    await c.end();
  }
}
