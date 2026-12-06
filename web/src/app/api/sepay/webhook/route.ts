import { handle, readJson } from "@/lib/api";
import { checkSepayKey, handleSepayWebhook } from "@/lib/services/payments";

/**
 * REQ-011: SePay gọi khi có giao dịch. Xác thực `Authorization: Apikey <khóa>` (SEPAY_WEBHOOK_KEY).
 * Trả {success:true} cho mọi giao dịch đã lưu (kể cả trùng / không khớp) để SePay không gửi lại.
 */
export async function POST(req: Request) {
  return handle(async () => {
    checkSepayKey(req.headers.get("authorization"));
    await handleSepayWebhook(await readJson(req));
    return { success: true };
  });
}
