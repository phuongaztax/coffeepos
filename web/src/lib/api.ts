import "server-only";
import { NextResponse } from "next/server";
import { AppError } from "./errors";

/** Bọc route handler: AppError → JSON {error} với đúng mã HTTP; lỗi lạ → 500. */
export async function handle(fn: () => Promise<unknown>, okStatus = 200) {
  try {
    const data = await fn();
    return NextResponse.json(data, { status: okStatus });
  } catch (e) {
    if (e instanceof AppError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const b = await req.json();
    if (b && typeof b === "object" && !Array.isArray(b)) return b as Record<string, unknown>;
  } catch {}
  throw new AppError(422, "Body phải là JSON object");
}
