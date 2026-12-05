import type { Metadata } from "next";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { openSessions, pendingApprovals, recentSessions } from "@/lib/services/cash";
import { CASH_STATUS_LABEL, dateTime, SOURCE_LABEL, vnd } from "@/lib/format";
import { Badge, Card, Empty, Loading, PageHeader, STATUS_TONE, Table } from "@/components/ui";
import { ApproveButton, CloseForm, OpenForm } from "./forms";

export const metadata: Metadata = { title: "Két & đóng ca" };

async function Cash() {
  const user = await requirePageUser(["cashier", "manager", "admin"]);
  const isManager = user.role !== "cashier";
  const [open, pending, recent] = await Promise.all([openSessions(), pendingApprovals(), recentSessions(30)]);
  const freeCounters = ["counter_1", "counter_2"].filter((c) => !open.some((s) => s.counter === c));
  return (
    <div className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-3">
        {open.map((s) => (
          <Card key={s.id} title={<>{SOURCE_LABEL[s.counter]} <Badge tone="blue">Đang mở</Badge></>}>
            <dl className="mb-4 grid grid-cols-2 gap-y-1 text-sm">
              <dt className="text-stone-500">Thu ngân</dt><dd>{s.cashier_name}</dd>
              <dt className="text-stone-500">Mở lúc</dt><dd>{dateTime(s.opened_at)}</dd>
              <dt className="text-stone-500">Tiền đầu ca</dt><dd className="tabular-nums">{vnd(s.opening_cash)}</dd>
              <dt className="text-stone-500">Tiền mặt đã bán</dt><dd className="tabular-nums">{vnd(s.cash_sales)} ({s.order_count} đơn)</dd>
            </dl>
            {(isManager || s.cashier_id === user.uid)
              ? <CloseForm sessionId={s.id} />
              : <p className="text-xs text-stone-500">Chỉ người mở két hoặc quản lý được đóng.</p>}
          </Card>
        ))}
        {freeCounters.length > 0 && (
          <Card title="Mở két">
            <OpenForm counters={freeCounters.map((c) => ({ value: c, label: SOURCE_LABEL[c] }))} />
          </Card>
        )}
      </div>

      {isManager && (
        <Card title={`Chờ quản lý duyệt (${pending.length})`}>
          {pending.length ? (
            <Table head={["Quầy", "Thu ngân", "Đóng lúc", "Kỳ vọng", "Đếm được", "Chênh lệch", ""]}>
              {pending.map((s) => (
                <tr key={s.id}>
                  <td className="whitespace-nowrap px-3 py-2">{SOURCE_LABEL[s.counter]}</td><td className="whitespace-nowrap px-3 py-2">{s.cashier_name}</td>
                  <td className="px-3 py-2">{dateTime(s.closed_at)}</td>
                  <td className="px-3 py-2 tabular-nums">{vnd(s.expected_cash)}</td><td className="px-3 py-2 tabular-nums">{vnd(s.counted_cash)}</td>
                  <td className="px-3 py-2 font-semibold tabular-nums text-rose-700">{vnd(s.difference)}</td>
                  <td className="px-3 py-2"><ApproveButton sessionId={s.id} /></td>
                </tr>
              ))}
            </Table>
          ) : <Empty>Không có két nào chờ duyệt.</Empty>}
        </Card>
      )}

      <Card title="Két đã đóng gần đây">
        {recent.length ? (
          <Table head={["Quầy", "Thu ngân", "Đóng lúc", "Đầu ca", "Kỳ vọng", "Đếm được", "Chênh lệch", "Trạng thái", "Ghi chú"]}>
            {recent.map((s) => (
              <tr key={s.id}>
                <td className="whitespace-nowrap px-3 py-2">{SOURCE_LABEL[s.counter]}</td><td className="whitespace-nowrap px-3 py-2">{s.cashier_name}</td>
                <td className="whitespace-nowrap px-3 py-2">{dateTime(s.closed_at)}</td>
                <td className="px-3 py-2 tabular-nums">{vnd(s.opening_cash)}</td>
                <td className="px-3 py-2 tabular-nums">{vnd(s.expected_cash)}</td><td className="px-3 py-2 tabular-nums">{vnd(s.counted_cash)}</td>
                <td className={`px-3 py-2 tabular-nums ${(s.difference ?? 0) < 0 ? "text-rose-700" : ""}`}>{vnd(s.difference)}</td>
                <td className="px-3 py-2"><Badge tone={STATUS_TONE[s.status]}>{CASH_STATUS_LABEL[s.status]}</Badge></td>
                <td className="px-3 py-2 text-xs text-stone-500">{s.note}{s.approved_by_name ? ` · duyệt: ${s.approved_by_name}` : ""}</td>
              </tr>
            ))}
          </Table>
        ) : <Empty>Chưa có két nào đóng.</Empty>}
      </Card>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Két & đóng ca" subtitle="Tiền kỳ vọng = tiền đầu ca + tiền mặt đã bán (máy chủ tự tính). Thiếu quá 20.000đ phải quản lý duyệt." />
      <Suspense fallback={<Loading />}><Cash /></Suspense>
    </>
  );
}
