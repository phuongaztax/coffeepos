import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { listShifts, listStaff, STATIONS } from "@/lib/services/shifts";
import { todayVN } from "@/lib/format";
import { ROLE_LABEL, type Role } from "@/lib/roles";
import { btn, Card, Loading, PageHeader } from "@/components/ui";
import { DeleteShiftButton, ShiftForm } from "./shift-form";

export const metadata: Metadata = { title: "Lịch ca" };

const DOW = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
function addDays(iso: string, n: number) {
  const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
}
function mondayOf(iso: string) {
  const d = new Date(iso + "T00:00:00Z"); const dow = (d.getUTCDay() + 6) % 7; return addDays(iso, -dow);
}

async function Shifts({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const raw = typeof sp.tuan === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.tuan) ? sp.tuan : todayVN();
  const mon = mondayOf(raw);
  const sun = addDays(mon, 6);
  const [shifts, staff] = await Promise.all([listShifts(mon, sun), listStaff()]);
  const canEdit = user.role === "manager" || user.role === "admin";
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link className={btn.secondary} href={`/ca-lam?tuan=${addDays(mon, -7)}`}>← Tuần trước</Link>
        <span className="px-2 text-sm font-medium">{mon.split("-").reverse().join("/")} – {sun.split("-").reverse().join("/")}</span>
        <Link className={btn.secondary} href={`/ca-lam?tuan=${addDays(mon, 7)}`}>Tuần sau →</Link>
        <Link className={btn.small} href="/ca-lam">Tuần này</Link>
        <Link className={btn.small} href="/ca-lam?tuan=2026-11-16">Xem dữ liệu mẫu (11/2026)</Link>
      </div>
      <div className={`grid gap-4 ${canEdit ? "xl:grid-cols-[1fr_300px]" : ""}`}>
        <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-4">
          {days.map((d, i) => {
            const ds = shifts.filter((s) => s.work_date === d);
            const blocks = [...new Set(ds.map((s) => `${s.start_time}–${s.end_time}|${s.name}`))];
            return (
              <Card key={d} title={<span>{DOW[i]} <span className="font-normal text-stone-500">{d.slice(8)}/{d.slice(5, 7)}</span></span>}>
                {blocks.length ? blocks.map((b) => {
                  const [time, name] = b.split("|");
                  return (
                    <div key={b} className="mb-3 last:mb-0">
                      <div className="text-xs font-semibold text-stone-500">{name} · {time}</div>
                      <ul className="mt-1 space-y-1 text-sm">
                        {ds.filter((s) => `${s.start_time}–${s.end_time}|${s.name}` === b).map((s) => (
                          <li key={s.id} className={`flex items-center justify-between gap-1 rounded px-1 ${s.user_id === user.uid ? "bg-amber-50 font-semibold" : ""}`}>
                            <span>{s.full_name} <span className="text-xs text-stone-500">· {STATIONS[s.station]}</span></span>
                            {canEdit && <DeleteShiftButton id={s.id} />}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                }) : <p className="text-sm text-stone-400">Chưa xếp ca</p>}
              </Card>
            );
          })}
        </div>
        {canEdit && (
          <Card title="Xếp ca" className="h-fit">
            <ShiftForm defaultDate={raw} staff={staff.map((s) => ({ id: s.id, label: `${s.full_name} (${ROLE_LABEL[s.role as Role]})` }))} />
          </Card>
        )}
      </div>
    </div>
  );
}

export default function Page(props: PageProps<"/ca-lam">) {
  return (
    <>
      <PageHeader title="Lịch ca" subtitle="Ca 07–12, 12–17; ca tối 17–22 thứ Bảy, Chủ nhật. Một người không có hai ca chồng giờ." />
      <Suspense fallback={<Loading />}><Shifts searchParams={props.searchParams} /></Suspense>
    </>
  );
}
