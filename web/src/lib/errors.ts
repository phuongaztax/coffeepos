/** Lỗi nghiệp vụ có mã HTTP: 401 chưa đăng nhập, 403 sai vai, 404, 409 xung đột, 422 dữ liệu sai. */
export class AppError extends Error {
  constructor(
    public status: 401 | 403 | 404 | 409 | 422,
    message: string,
  ) {
    super(message);
  }
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; status: number; error: string };

export function toActionError(e: unknown): { ok: false; status: number; error: string } {
  if (e instanceof AppError) return { ok: false, status: e.status, error: e.message };
  console.error(e);
  return { ok: false, status: 500, error: "Lỗi hệ thống, vui lòng thử lại." };
}
