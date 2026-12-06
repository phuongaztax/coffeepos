import { NextResponse } from "next/server";
import { handle } from "@/lib/api";
import { authorize } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { ANH_TOI_DA, deleteProductImage, getProductImage, setProductImage } from "@/lib/services/product-images";

type Ctx = RouteContext<"/api/products/[id]/image">;

async function productId(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!/^\d+$/.test(id)) throw new AppError(404, "Không tìm thấy món");
  return Number(id);
}

/** Mọi nhân viên đã đăng nhập xem được ảnh. */
export async function GET(_: Request, ctx: Ctx) {
  try {
    await authorize();
    const img = await getProductImage(await productId(ctx));
    if (!img) throw new AppError(404, "Món chưa có ảnh");
    return new NextResponse(new Uint8Array(img.data), {
      headers: {
        "Content-Type": img.mime,
        "Cache-Control": "private, max-age=31536000, immutable",   // URL có ?v=<phiên bản>
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    return handle(async () => { throw e; });
  }
}

/** REQ-009: chỉ chủ quán tải ảnh (giống quyền sửa giá). Gửi multipart, trường "file". */
export async function POST(req: Request, ctx: Ctx) {
  return handle(async () => {
    await authorize(["admin"]);
    const id = await productId(ctx);
    // chặn sớm request quá lớn trước khi đọc cả body
    if (Number(req.headers.get("content-length") ?? 0) > ANH_TOI_DA + 64 * 1024) throw new AppError(422, "Ảnh quá 1MB");
    const fd = await req.formData().catch(() => { throw new AppError(422, "Dữ liệu gửi lên không hợp lệ"); });
    const file = fd.get("file");
    if (!(file instanceof Blob)) throw new AppError(422, "Chưa chọn ảnh");
    return setProductImage(id, new Uint8Array(await file.arrayBuffer()));
  });
}

export async function DELETE(_: Request, ctx: Ctx) {
  return handle(async () => {
    await authorize(["admin"]);
    await deleteProductImage(await productId(ctx));
    return { ok: true };
  });
}
