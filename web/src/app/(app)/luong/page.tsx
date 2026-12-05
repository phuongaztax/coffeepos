import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { listPayroll, listPeriods } from "@/lib/services/payroll";
import { num, vnd } from "@/lib/format";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { Badge, Card, Empty, Loading, PageHeader, StatTile, Table } from "@/components/ui";
import { GenerateForm } from "./generate-form";

export const metadata: Metadata = { title: "Bảng lương" };
const h = (m: number) => num(m / 60, 1);

async function Payroll({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePageUser(["manager", "admin"]);
  const sp = await searchParams;
  const periods = await listPeriods();
  const period = typeof sp.ky === "string" && /^\d{4}-\d{2}$/.test(sp.ky) ? sp.ky : periods[0] ?? new Date().toISOString().slice(0, 7);
  const rows = await listPayroll(period);
  const total = rows.reduce((s, r) => s + r.gross_pay, 0);
  const ot = rows.reduce((s, r) => s + r.overtime_minutes, 0);
  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <GenerateForm period={period} />
          <div className="flex flex-wrap gap-1 text-sm">
            {periods.map((p) => <Link key={p} href={`/luong?ky=${p}`} className={`rounded-md px-2 py-1 ${p === period ? "bg-stone-900 text-white" : "ring-1 ring-stone-300"}`}>{p}</Link>)}
          </div>
        </div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label={`Tổng lương kỳ ${period}`} value={vnd(total)} />
        <StatTile label="Số nhân viên" value={rows.length} />
        <StatTile label="Tổng giờ tăng ca" value={h(ot)} note="Tính phần vượt 8 giờ mỗi lần chấm công, × 1,5" />
      </div>
      <Card title={`Bảng lương ${period}`}>
        {rows.length ? (
          <Table head={["Nhân viên", "Vai trò", "Lương giờ", "Giờ thường", "Giờ tăng ca", "Quên ra ca", "Thực lĩnh"]}>
            {rows.map((r) => (
              <tr key={r.user_id}>
                <td className="px-3 py-2 font-medium">{r.full_name}</td>
                <td className="px-3 py-2">{ROLE_LABEL[r.role as Role]}</td>
                <td className="px-3 py-2 tabular-nums">{vnd(r.hourly_wage)}</td>
                <td className="px-3 py-2 tabular-nums">{h(r.regular_minutes)}</td>
                <td className="px-3 py-2 tabular-nums">{h(r.overtime_minutes)}</td>
                <td className="px-3 py-2">{r.missing_checkout ? <Badge tone="red">{r.missing_checkout} lần (không tính)</Badge> : "—"}</td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">{vnd(r.gross_pay)}</td>
              </tr>
            ))}
          </Table>
        ) : <Empty>Chưa có bảng lương kỳ {period}. Bấm “Tạo / tính lại bảng lương”.</Empty>}
      </Card>
    </div>
  );
}

export default function Page(props: PageProps<"/luong">) {
  return (
    <>
      <PageHeader title="Bảng lương" subtitle="Lương = giờ chấm công × lương giờ; giờ tăng ca × 1,5. Lần quên ra ca không được tính, cần quản lý sửa." />
      <Suspense fallback={<Loading />}><Payroll searchParams={props.searchParams} /></Suspense>
    </>
  );
}
