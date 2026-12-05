import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";

/** BH-5: health check cho smoke test sau deploy. */
export async function GET() {
  try {
    await queryOne("SELECT 1");
    return NextResponse.json({ status: "ok", db: "ok", time: new Date().toISOString() });
  } catch {
    return NextResponse.json({ status: "error", db: "down" }, { status: 503 });
  }
}
