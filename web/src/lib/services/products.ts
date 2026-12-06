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

/** Tên/nhóm: gộp khoảng trắng thừa, không trống, tối đa 80 ký tự (REQ-010). */
function kiemTraChu(v: unknown, ten: "tên món" | "nhóm món") {
  const s = String(v ?? "").trim().replace(/\s+/g, " ");
  if (!s) throw new AppError(422, `Nhập ${ten}`);
  if (s.length > 80) throw new AppError(422, `${ten === "tên món" ? "Tên món" : "Nhóm món"} tối đa 80 ký tự`);
  return s;
}

export async function createProduct(input: { name: string; category: string; price: unknown }) {
  const name = kiemTraChu(input.name, "tên món");
  const category = kiemTraChu(input.category, "nhóm món");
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

export async function updateProduct(
  id: number,
  input: { price?: unknown; active?: boolean; name?: unknown; category?: unknown },
) {
  const sets: string[] = [];
  const params: unknown[] = [id];
  const name = input.name !== undefined ? kiemTraChu(input.name, "tên món") : undefined;
  if (input.price !== undefined) { params.push(kiemTraGia(input.price)); sets.push(`price = $${params.length}`); }
  if (input.active !== undefined) { params.push(input.active); sets.push(`active = $${params.length}`); }
  if (name !== undefined) { params.push(name); sets.push(`name = $${params.length}`); }
  if (input.category !== undefined) { params.push(kiemTraChu(input.category, "nhóm món")); sets.push(`category = $${params.length}`); }
  if (!sets.length) throw new AppError(422, "Không có gì để cập nhật");
  let row: Product | null;
  try {
    row = await queryOne<Product>(
      `UPDATE products SET ${sets.join(", ")}, updated_at = now() WHERE id = $1 RETURNING *`,
      params,
    );
  } catch (e) {
    if ((e as { code?: string }).code === "23505") throw new AppError(409, `Đã có món "${name}"`);
    throw e;
  }
  if (!row) throw new AppError(404, "Không tìm thấy món");
  return row;
}
