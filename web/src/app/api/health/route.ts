import { readdirSync } from "node:fs";
import path from "node:path";
import { connection, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { kiemTraSucKhoe } from "@/lib/domain/suc-khoe";

/** Thư mục migration đóng kèm image (Docker: /app/migrations). Không có (máy dev) → bỏ qua kiểm tra migration. */
function migrationFiles() {
  try {
    return readdirSync(process.env.MIGRATIONS_DIR ?? path.join(process.cwd(), "migrations")).filter((f) => f.endsWith(".sql")).sort();
  } catch {
    return [];
  }
}

/**
 * BH-5 + REQ-012: smoke test sau deploy. 503 khi DB hỏng, SAI DB của môi trường (EXPECTED_DB), hoặc thiếu migration
 * → deploy.sh tự quay về bản trước.
 */
export async function GET() {
  await connection();
  const env = process.env.APP_ENV ?? "dev";
  try {
    const db = (await queryOne<{ db: string }>("SELECT current_database() AS db"))!.db;
    const files = migrationFiles();
    const applied = files.length
      ? (await query<{ name: string }>("SELECT name FROM schema_migrations").catch(() => [])).map((r) => r.name)
      : [];
    const k = kiemTraSucKhoe({ expectedDb: process.env.EXPECTED_DB, actualDb: db, files, applied });
    return NextResponse.json(
      { status: k.ok ? "ok" : "error", env, db, pendingMigrations: k.pending, errors: k.errors, time: new Date().toISOString() },
      { status: k.ok ? 200 : 503 },
    );
  } catch {
    return NextResponse.json({ status: "error", env, db: "down" }, { status: 503 });
  }
}
