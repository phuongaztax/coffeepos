/**
 * REQ-012: migration tự chạy khi deploy + kiểm tra đúng DB. Kỹ thuật: bảng quyết định (đúng/sai DB × còn/không migration).
 * Chạy trên DB test (*_test) — không bao giờ đụng DB VPS.
 */
import path from "node:path";
import { readdirSync } from "node:fs";
import pg from "pg";
import { afterAll, describe, expect, it } from "vitest";
import { kiemTraSucKhoe } from "../../src/lib/domain/suc-khoe";
import { runMigrations } from "../../scripts/migrate.mjs";
import { api, db } from "../support/api";
import { TEST_DATABASE_URL } from "../support/test-db";

const DIR = path.resolve(__dirname, "../../../db/migrations");
const FILES = readdirSync(DIR).filter((f) => f.endsWith(".sql")).sort();

afterAll(async () => { await db.end(); });

describe("kiemTraSucKhoe (hàm thuần)", () => {
  it("đúng DB, đủ migration → ok", () => {
    expect(kiemTraSucKhoe({ expectedDb: "coffeepos", actualDb: "coffeepos", files: ["001.sql"], applied: ["001.sql"] }))
      .toEqual({ ok: true, pending: [], errors: [] });
  });
  it("sai DB (production trỏ nhầm staging) → lỗi", () => {
    const r = kiemTraSucKhoe({ expectedDb: "coffeepos", actualDb: "coffeepos_staging", files: [], applied: [] });
    expect(r.ok).toBe(false);
    expect(r.errors[0]).toMatch(/coffeepos_staging/);
  });
  it("còn migration chưa chạy → lỗi, liệt kê tên file", () => {
    const r = kiemTraSucKhoe({ expectedDb: "coffeepos", actualDb: "coffeepos", files: ["001.sql", "002.sql"], applied: ["001.sql"] });
    expect(r).toMatchObject({ ok: false, pending: ["002.sql"] });
  });
  it("không khai báo EXPECTED_DB (máy dev) → không kiểm tên DB", () => {
    expect(kiemTraSucKhoe({ expectedDb: undefined, actualDb: "gi_cung_duoc", files: [], applied: [] }).ok).toBe(true);
  });
});

describe("runMigrations (bộ chạy migration khi deploy)", () => {
  const client = () => new pg.Client({ connectionString: TEST_DATABASE_URL });

  it("sai EXPECTED_DB → từ chối, không chạy gì", async () => {
    const c = client(); await c.connect();
    try {
      await expect(runMigrations(c, { dir: DIR, expectedDb: "coffeepos" })).rejects.toThrow(/coffeepos_test/);
    } finally { await c.end(); }
  });

  it("đã ghi đủ mọi file vào schema_migrations; chạy lại không áp dụng gì thêm", async () => {
    const { rows } = await db.query<{ name: string }>("SELECT name FROM schema_migrations ORDER BY name");
    expect(rows.map((r) => r.name)).toEqual(FILES);
    const c = client(); await c.connect();
    try {
      expect(await runMigrations(c, { dir: DIR, expectedDb: "coffeepos_test" })).toEqual({ applied: [] });
    } finally { await c.end(); }
  });
});

describe("/api/health", () => {
  it("báo tên DB, môi trường, không còn migration thiếu", async () => {
    const r = await api().get("/api/health");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ status: "ok", db: "coffeepos_test", env: "test", pendingMigrations: [] });
  });

  it("thiếu migration → 503 (deploy sẽ tự quay về bản cũ)", async () => {
    const last = FILES[FILES.length - 1];
    await db.query("DELETE FROM schema_migrations WHERE name = $1", [last]);
    try {
      const r = await api().get("/api/health");
      expect(r.status).toBe(503);
      expect(r.body.pendingMigrations).toEqual([last]);
    } finally {
      await db.query("INSERT INTO schema_migrations (name) VALUES ($1)", [last]);
    }
  });
});
