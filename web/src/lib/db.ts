import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";

declare global {
  var __coffeeposPool: Pool | undefined;
}

function createPool() {
  if (!process.env.DATABASE_URL) throw new Error("Thiếu DATABASE_URL trong .env.local");
  return new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    options: "-c TimeZone=Asia/Ho_Chi_Minh",
  });
}

// Dùng lại pool khi dev server hot-reload
export const pool = globalThis.__coffeeposPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalThis.__coffeeposPool = pool;

export async function query<T extends QueryResultRow>(text: string, params: unknown[] = []) {
  const res = await pool.query<T>(text, params);
  return res.rows;
}

export async function queryOne<T extends QueryResultRow>(text: string, params: unknown[] = []) {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
