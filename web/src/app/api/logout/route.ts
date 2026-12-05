import { handle } from "@/lib/api";
import { deleteSession } from "@/lib/session";

export async function POST() {
  return handle(async () => { await deleteSession(); return { ok: true }; });
}
