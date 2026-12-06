import { connection } from "next/server";
import { handle } from "@/lib/api";
import { authorize } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { monthReport } from "@/lib/services/reports";

/** Báo cáo tháng (giống màn Báo cáo): ?month=YYYY-MM. */
export async function GET(req: Request) {
  await connection(); // luôn chạy theo request, không render trước lúc build
  return handle(async () => {
    await authorize(["manager", "admin"]);
    const month = new URL(req.url).searchParams.get("month") ?? "";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new AppError(422, "Tháng phải dạng YYYY-MM");
    return monthReport(month);
  });
}
