import { handle, readJson } from "@/lib/api";
import { checkCredentials } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { createSession } from "@/lib/session";

/** Đăng nhập cho API/test: trả token (dùng làm Authorization: Bearer) và đặt cookie. */
export async function POST(req: Request) {
  return handle(async () => {
    const b = await readJson(req);
    const user = await checkCredentials(String(b.username ?? ""), String(b.password ?? ""));
    if (!user) throw new AppError(401, "Sai tên đăng nhập hoặc mật khẩu");
    const token = await createSession(user);
    return { token, user };
  });
}
