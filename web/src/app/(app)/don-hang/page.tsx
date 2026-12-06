import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { listOrders } from "@/lib/services/orders";
import { dateTime, PAYMENT_LABEL, SOURCE_LABEL, STATUS_LABEL, vnd } from "@/lib/format";
import { Badge, btn, Card, Empty, input, label, Loading, PageHeader, Pager, STATUS_TONE, Table } from "@/components/ui";

export const metadata: Metadata = { title: "Đơn hàng" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

async function Orders({ searchParams }: { searchParams: Promise<SP> }) {
  await requirePageUser(["cashier", "manager", "admin"]);
  const sp = await searchParams;
  const f = { date: one(sp.ngay), status: one(sp.trang_thai), source: one(sp.nguon), q: one(sp.ma), page: Number(one(sp.trang) ?? 1) || 1 };
  const r = await listOrders(f);
  const href = (p: number) => {
    const u = new URLSearchParams();
    if (f.date) u.set("ngay", f.date); if (f.status) u.set("trang_thai", f.status);
    if (f.source) u.set("nguon", f.source); if (f.q) u.set("ma", f.q); u.set("trang", String(p));
    return `/don-hang?${u}`;
  };
  return (
    <>
      <Card className="mb-4">
        <form className="grid gap-3 sm:grid-cols-5" method="get">
          <div><label className={label} htmlFor="ngay">Ngày</label><input id="ngay" type="date" name="ngay" defaultValue={f.date} className={input} /></div>
          <div><label className={label} htmlFor="tt">Trạng thái</label>
            <select id="tt" name="trang_thai" defaultValue={f.status ?? ""} className={input}>
              <option value="">Tất cả</option>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          <div><label className={label} htmlFor="ng">Nguồn</label>
            <select id="ng" name="nguon" defaultValue={f.source ?? ""} className={input}>
              <option value="">Tất cả</option>{Object.entries(SOURCE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select></div>
          <div><label className={label} htmlFor="ma">Mã đơn</label><input id="ma" name="ma" defaultValue={f.q} placeholder="CP-261115" className={input} /></div>
          <div className="flex items-end gap-2"><button className={btn.primary}>Lọc</button><Link href="/don-hang" className={btn.secondary}>Xóa lọc</Link></div>
        </form>
      </Card>
      <Card title={<>{r.total.toLocaleString("vi-VN")} đơn · doanh thu {vnd(r.revenue)} <span className="text-xs font-normal text-stone-500">(không tính đơn hủy)</span></>}>
        {r.rows.length ? (
          <Table head={["Mã đơn", "Thời gian", "Nguồn", "Thanh toán", "Số ly", "Tổng", "Trạng thái", "Thu ngân"]}>
            {r.rows.map((o) => (
              <tr key={o.id} className="hover:bg-stone-50">
                <td className="px-3 py-2 font-mono"><Link className="text-amber-800 hover:underline" href={`/hoa-don/${o.code}`}>{o.code}</Link></td>
                <td className="whitespace-nowrap px-3 py-2">{dateTime(o.created_at)}</td>
                <td className="px-3 py-2">{SOURCE_LABEL[o.source]}</td>
                <td className="px-3 py-2">{PAYMENT_LABEL[o.payment_method]}{o.payment_method === "transfer" && o.payment_status === "unpaid" && o.status === "pending" && <> <Badge tone="amber">chờ tiền</Badge></>}</td>
                <td className="px-3 py-2 tabular-nums">{o.item_count}</td>
                <td className="px-3 py-2 text-right tabular-nums">{vnd(o.total)}</td>
                <td className="px-3 py-2"><Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge></td>
                <td className="px-3 py-2">{o.cashier_name}</td>
              </tr>
            ))}
          </Table>
        ) : <Empty>Không có đơn phù hợp bộ lọc.</Empty>}
        <Pager page={r.page} pages={r.pages} hrefFor={href} />
      </Card>
    </>
  );
}

export default function Page(props: PageProps<"/don-hang">) {
  return (
    <>
      <PageHeader title="Đơn hàng" subtitle="Tra cứu đơn theo ngày, trạng thái, nguồn hoặc mã đơn." />
      <Suspense fallback={<Loading />}><Orders searchParams={props.searchParams} /></Suspense>
    </>
  );
}
