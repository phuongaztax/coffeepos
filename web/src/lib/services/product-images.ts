import "server-only";
import { query, queryOne } from "../db";
import { AppError } from "../errors";

export const ANH_TOI_DA = 1024 * 1024; // 1MB (REQ-009)

/** Loại ảnh lấy theo chữ ký nội dung file — không tin tên file hay Content-Type client gửi. */
export function nhanDienAnh(b: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return "image/png";
  const ascii = (s: number, e: number) => String.fromCharCode(...b.subarray(s, e));
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function setProductImage(productId: number, data: Uint8Array) {
  if (data.length === 0) throw new AppError(422, "Chưa chọn ảnh");
  if (data.length > ANH_TOI_DA) throw new AppError(422, "Ảnh quá 1MB");
  const mime = nhanDienAnh(data);
  if (!mime) throw new AppError(422, "Chỉ nhận ảnh JPG, PNG hoặc WebP");
  const exists = await queryOne("SELECT 1 FROM products WHERE id = $1", [productId]);
  if (!exists) throw new AppError(404, "Không tìm thấy món");
  const row = await queryOne<{ version: number }>(
    `INSERT INTO product_images (product_id, mime, data) VALUES ($1, $2, $3)
     ON CONFLICT (product_id) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data, updated_at = now()
     RETURNING (extract(epoch FROM updated_at) * 1000)::float8 AS version`,
    [productId, mime, Buffer.from(data)],
  );
  await query("UPDATE products SET updated_at = now() WHERE id = $1", [productId]);
  return { productId, mime, version: row!.version };
}

export async function getProductImage(productId: number) {
  return queryOne<{ mime: string; data: Buffer; version: number }>(
    "SELECT mime, data, (extract(epoch FROM updated_at) * 1000)::float8 AS version FROM product_images WHERE product_id = $1",
    [productId],
  );
}

export async function deleteProductImage(productId: number) {
  await query("DELETE FROM product_images WHERE product_id = $1", [productId]);
}

/** URL ảnh có kèm phiên bản → trình duyệt cache lâu, đổi ảnh thì URL đổi. */
export const imageUrl = (productId: number, version: number | null) =>
  version ? `/api/products/${productId}/image?v=${Math.round(version)}` : null;
