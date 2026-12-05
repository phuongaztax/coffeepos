import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { latestMonth, monthReport, monthsWithOrders } from "@/lib/services/reports";
import { num, PAYMENT_LABEL, SOURCE_LABEL, vnd } from "@/lib/format";
import { Card, Empty, Loading, PageHeader, StatTile } from "@/components/ui";
import { BarList, ColumnChart, DataTable } from "@/components/charts";

export const metadata: Metadata = { title: "Báo cáo" };

const WEEKDAY = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const shortVnd = (n: number) => (n >= 1e6 ? `${num(n / 1e6, 1)}tr` : n >= 1e3 ? `${num(n / 1e3)}k` : num(n));
const pct = (a: number, b: number) => (b ? `${num((a / b) * 100, 1)}%` : "0%");

async function Report({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePageUser(["manager", "admin"]);
  const sp = await searchParams;
  const months = await monthsWithOrders();
  const month = typeof sp.thang === "string" && months.includes(sp.thang) ? sp.thang : (await latestMonth());
  if (!month) return <Empty>Chưa có đơn hàng nào.</Empty>;
  const r = await monthReport(month);
  const days = r.daily.length || 1;
  const peakHours = r.hourly.filter((h) => h.hour >= 7 && h.hour < 9).reduce((s, h) => s + h.orders, 0);
  const totalOrders = r.hourly.reduce((s, h) => s + h.orders, 0);

  const daily = r.daily.map((d) => {
    const dt = new Date(d.day + "T00:00:00Z");
    return {
      key: d.day,
      label: `${dt.getUTCDate()}`,
      value: d.revenue,
      tooltip: `${WEEKDAY[dt.getUTCDay()]} ${d.day.slice(8)}/${d.day.slice(5, 7)}: ${vnd(d.revenue)} · ${d.orders} đơn`,
    };
  });
  const hourly = Array.from({ length: 24 }, (_, h) => r.hourly.find((x) => x.hour === h) ?? { hour: h, orders: 0 })
    .filter((h) => h.hour >= 6 && h.hour <= 22)
    .map((h) => ({ key: String(h.hour), label: `${h.hour}h`, value: h.orders, tooltip: `${h.hour}h–${h.hour + 1}h: ${num(h.orders)} đơn (TB ${num(h.orders / days, 1)}/ngày)` }));

  return (
    <div className="space-y-6">
      <nav aria-label="Chọn tháng" className="flex flex-wrap gap-1 text-sm">
        {months.map((m) => (
          <Link key={m} href={`/bao-cao?thang=${m}`} aria-current={m === month ? "page" : undefined}
            className={`rounded-md px-3 py-1 ${m === month ? "bg-stone-900 text-white" : "bg-white ring-1 ring-stone-300 hover:bg-stone-50"}`}>
            Tháng {m.slice(5)}/{m.slice(0, 4)}
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Doanh thu (trừ đơn hủy)" value={vnd(r.kpi.revenue)} note={`TB ${vnd(Math.round(r.kpi.revenue / days))}/ngày`} />
        <StatTile label="Số đơn" value={num(r.kpi.orders)} note={`TB ${num(r.kpi.orders / days)} đơn/ngày · ${r.kpi.cancelled} đơn hủy`} />
        <StatTile label="Giá trị TB mỗi đơn" value={vnd(r.kpi.orders ? Math.round(r.kpi.revenue / r.kpi.orders) : 0)} note={`${num(r.kpi.cups)} ly đã bán`} />
        <StatTile label="Đơn giờ cao điểm 7h–9h" value={pct(peakHours, totalOrders)} note={`${num(peakHours)} đơn`} />
      </div>

      <Card title="Doanh thu theo ngày">
        <ColumnChart data={daily} format={shortVnd} ariaLabel={`Doanh thu theo ngày tháng ${month}`} />
        <details className="mt-3 text-sm"><summary className="cursor-pointer text-stone-600">Xem bảng số liệu</summary>
          <DataTable head={["Ngày", "Số đơn", "Doanh thu"]} rows={r.daily.map((d) => [d.day, d.orders, vnd(d.revenue)])} />
        </details>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Số đơn theo giờ trong ngày">
          <ColumnChart data={hourly} format={(n) => num(n)} ariaLabel="Số đơn theo giờ" />
          <details className="mt-3 text-sm"><summary className="cursor-pointer text-stone-600">Xem bảng số liệu</summary>
            <DataTable head={["Giờ", "Số đơn", "TB/ngày"]} rows={hourly.map((h) => [h.label, h.value, num(h.value / days, 1)])} />
          </details>
        </Card>
        <Card title="Món bán chạy (số ly)">
          <BarList ariaLabel="Món bán chạy" data={r.top.map((t) => ({ key: t.name, label: t.name, value: t.cups, display: `${num(t.cups)} ly`, note: vnd(t.revenue) }))} />
        </Card>
        <Card title="Nguồn đơn">
          <BarList ariaLabel="Nguồn đơn" data={r.sources.map((s) => ({ key: s.source, label: SOURCE_LABEL[s.source] ?? s.source, value: s.orders, display: `${num(s.orders)} đơn · ${pct(s.orders, r.kpi.orders)}`, note: vnd(s.revenue) }))} />
        </Card>
        <Card title="Hình thức thanh toán">
          <BarList ariaLabel="Hình thức thanh toán" data={r.payments.map((p) => ({ key: p.payment_method, label: PAYMENT_LABEL[p.payment_method] ?? p.payment_method, value: p.orders, display: `${num(p.orders)} đơn · ${pct(p.orders, r.kpi.orders)}`, note: vnd(p.revenue) }))} />
        </Card>
      </div>
    </div>
  );
}

export default function Page(props: PageProps<"/bao-cao">) {
  return (
    <>
      <PageHeader title="Báo cáo" subtitle="Số liệu theo tháng, không tính đơn đã hủy." />
      <Suspense fallback={<Loading />}><Report searchParams={props.searchParams} /></Suspense>
    </>
  );
}
