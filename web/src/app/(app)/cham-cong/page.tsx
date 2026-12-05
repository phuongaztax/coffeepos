import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { currentAttendance, listAttendance } from "@/lib/services/attendance";
import { dateOnly, num, timeOnly, todayVN } from "@/lib/format";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { Badge, btn, Card, Empty, input, label, Loading, PageHeader, Table } from "@/components/ui";
import { ClockButtons } from "./clock";

export const metadata: Metadata = { title: "Chấm công" };

function addDays(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}
const hours = (m: number | null) => (m === null ? null : num(m / 60, 1));

async function Attendance({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const isManager = user.role === "manager" || user.role === "admin";
  const today = todayVN();
  const to = typeof sp.den === "string" && sp.den ? sp.den : today;
  const from = typeof sp.tu === "string" && sp.tu ? sp.tu : addDays(to, -6);
  const [open, rows] = await Promise.all([
    currentAttendance(user.uid),
    listAttendance({ from, to, userId: isManager ? undefined : user.uid }),
  ]);
  const totalMin = rows.reduce((s, r) => s + (r.minutes ?? 0), 0);
  return (
    <div className="grid gap-6 xl:grid-cols-[340px_1fr]">
      <Card title="Của tôi" className="h-fit">
        <p className="mb-4 text-sm">
          {open ? <>Đang trong ca từ <b>{timeOnly(open.check_in)}</b></> : "Bạn chưa vào ca."}
        </p>
        <ClockButtons inShift={!!open} />
      </Card>
      <Card title={isManager ? "Chấm công nhân viên" : "Lịch sử chấm công"}>
        <form method="get" className="mb-4 flex flex-wrap items-end gap-2">
          <div><label className={label} htmlFor="tu">Từ ngày</label><input id="tu" type="date" name="tu" defaultValue={from} className={input} /></div>
          <div><label className={label} htmlFor="den">Đến ngày</label><input id="den" type="date" name="den" defaultValue={to} className={input} /></div>
          <button className={btn.secondary}>Xem</button>
          <a className={btn.small} href="/cham-cong?tu=2026-11-01&den=2026-11-30">Tháng 11/2026 (dữ liệu mẫu)</a>
        </form>
        <p className="mb-2 text-sm text-stone-600">{rows.length} lần chấm công · tổng {hours(totalMin)} giờ</p>
        {rows.length ? (
          <Table head={["Ngày", ...(isManager ? ["Nhân viên"] : []), "Vào", "Ra", "Số giờ", ""]}>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap px-3 py-2">{dateOnly(r.check_in)}</td>
                {isManager && <td className="px-3 py-2">{r.full_name} <span className="text-xs text-stone-500">· {ROLE_LABEL[r.role as Role]}</span></td>}
                <td className="px-3 py-2 tabular-nums">{timeOnly(r.check_in)}</td>
                <td className="px-3 py-2 tabular-nums">{r.check_out ? timeOnly(r.check_out) : "—"}</td>
                <td className="px-3 py-2 tabular-nums">{hours(r.minutes) ?? "—"}</td>
                <td className="px-3 py-2">
                  {!r.check_out && (r.forgot
                    ? <Badge tone="red">Quên ra ca</Badge> : <Badge tone="blue">Đang làm</Badge>)}
                  {r.minutes !== null && r.minutes > 480 && <Badge tone="amber">Tăng ca</Badge>}
                </td>
              </tr>
            ))}
          </Table>
        ) : <Empty>Không có chấm công trong khoảng này.</Empty>}
      </Card>
    </div>
  );
}

export default function Page(props: PageProps<"/cham-cong">) {
  return (
    <>
      <PageHeader title="Chấm công" subtitle="Bấm Vào ca khi bắt đầu, Ra ca khi kết thúc. Không vào ca hai lần." />
      <Suspense fallback={<Loading />}><Attendance searchParams={props.searchParams} /></Suspense>
    </>
  );
}
