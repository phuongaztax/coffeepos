/**
 * Bộ chạy migration (REQ-012). Mỗi file trong thư mục chạy đúng một lần, ghi vào bảng schema_migrations.
 *   node scripts/migrate.mjs [thư-mục]      (mặc định ./migrations — trong image Docker)
 * Biến môi trường: DATABASE_URL, EXPECTED_DB (tên DB bắt buộc phải khớp — chặn production trỏ nhầm DB).
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import pg from "pg";

/** @param {import("pg").ClientBase} client @param {{dir: string, expectedDb?: string, log?: (s: string) => void}} opt */
export async function runMigrations(client, { dir, expectedDb, log = () => {} }) {
  const { rows } = await client.query("SELECT current_database() AS db");
  if (expectedDb && rows[0].db !== expectedDb) {
    throw new Error(`Từ chối migrate: đang nối tới DB "${rows[0].db}", môi trường này phải là "${expectedDb}"`);
  }
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  const done = new Set((await client.query("SELECT name FROM schema_migrations")).rows.map((r) => r.name));
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  const applied = [];
  for (const f of files) {
    if (done.has(f)) continue;
    log(`→ ${f}`);
    await client.query("BEGIN");
    try {
      await client.query(readFileSync(path.join(dir, f), "utf8"));
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [f]);
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw new Error(`Migration ${f} lỗi: ${e instanceof Error ? e.message : e}`);
    }
    applied.push(f);
  }
  return { applied };
}

// Chạy trực tiếp: node scripts/migrate.mjs (không dùng top-level await / import.meta để config Playwright nạp được file này)
async function main() {
  const dir = path.resolve(process.argv[2] ?? "migrations");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { applied } = await runMigrations(client, { dir, expectedDb: process.env.EXPECTED_DB, log: console.log });
    console.log(applied.length ? `MIGRATE OK: ${applied.length} file mới` : "MIGRATE OK: không có file mới");
  } finally {
    await client.end();
  }
}
if (/migrate\.mjs$/.test(process.argv[1] ?? "")) {
  main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
}
