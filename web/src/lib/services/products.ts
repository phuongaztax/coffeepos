import "server-only";
import { query, queryOne } from "../db";
import { AppError } from "../errors";

export type Product = { id: number; name: string; category: string; price: number; active: boolean; updated_at: Date; image_v: number | null };

export async function listProducts(opts: { activeOnly?: boolean } = {}) {
  return query<Product>(
    `SELECT p.id, p.name, p.category, p.price, p.active, p.updated_at,
            (extract(epoch FROM i.updated_at) * 1000)::float8 AS image_v
     FROM products p LEFT JOIN product_images i ON i.product_id = p.id
     ${opts.activeOnly ? "WHERE p.active" : ""} ORDER BY p.category, p.name`,
  );
}

function kiemTraGia(price: unknown) {
  const p = Number(price);
  if (!Number.isInteger(p) || p <= 0 || p > 10_000_000) throw new AppError(422, "Giá phải là số nguyên dương (đồng)");
  if (p % 1000 !== 0) throw new AppError(422, "Giá nên làm tròn tới nghìn đồng");
  return p;
}

export async function createProduct(input: { name: string; category: string; price: unknown }) {
  const name = input.name?.trim();
  const category = input.category?.trim();
  if (!name) throw new AppError(422, "Nhập tên món");
  if (!category) throw new AppError(422, "Nhập nhóm món");
  const price = kiemTraGia(input.price);
  try {
    return await queryOne<Product>(
      "INSERT INTO products (name, category, price) VALUES ($1, $2, $3) RETURNING *",
      [name, category, price],
    );
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new AppError(409, `Đã có món "${name}"`);
    throw e;
  }
}

export async function updateProduct(id: number, input: { price?: unknown; active?: boolean }) {
  const sets: string[] = [];
  const params: unknown[] = [id];
  if (input.price !== undefined) { params.push(kiemTraGia(input.price)); sets.push(`price = $${params.length}`); }
  if (input.active !== undefined) { params.push(input.active); sets.push(`active = $${params.length}`); }
  if (!sets.length) throw new AppError(422, "Không có gì để cập nhật");
  const row = await queryOne<Product>(
    `UPDATE products SET ${sets.join(", ")}, updated_at = now() WHERE id = $1 RETURNING *`,
    params,
  );
  if (!row) throw new AppError(404, "Không tìm thấy món");
  return row;
}
