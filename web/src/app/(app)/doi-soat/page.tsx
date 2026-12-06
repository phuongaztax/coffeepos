import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { reconciliation } from "@/lib/services/payments";
import { dateTime, vnd } from "@/lib/format";
import { Badge, Card, Empty, Loading, PageHeader, Table } from "@/components/ui";
import { ConfirmOrderButton, ResolveButton } from "./buttons";

export const metadata: Metadata = { title: "Đối soát chuyển khoản" };

const TX_LABEL: Record<string, { label: string; tone: "green" | "gray" | "blue" }> = {
  matched: { label: "Tự khớp", tone: "green" },
  resolved: { label: "Đã xử lý", tone: "blue" },
  ignored: { label: "Bỏ qua", tone: "gray" },
};

async function NoiDung() {
  await requirePageUser(["manager", "admin"]);
  const { review, waiting, recent } = await reconciliation();
  return (
    <div className="space-y-6">
      <section aria-label="Giao dịch cần xử lý">
        <Card title={`Giao dịch cần xử lý (${review.length})`}>
          {review.length ? (
            <Table head={["Thời gian", "Số tiền", "Nội dung chuyển khoản", "Lý do", "Đơn", ""]}>
              {review.map((t) => {
                const coTheGhep = t.order_id && t.order_code && t.order_payment_status === "unpaid" && t.order_status === "pending";
                return (
                  <tr key={t.id} className="align-top">
                    <td className="whitespace-nowrap px-3 py-2">{dateTime(t.received_at)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{vnd(t.amount)}</td>
                    <td className="max-w-64 break-words px-3 py-2 font-mono text-xs">{t.content}</td>
                    <td className="px-3 py-2 text-amber-900">{t.reason}</td>
                    <td className="whitespace-nowrap px-3 py-2">
                      {t.order_code ? <Link href={`/hoa-don/${t.order_code}`} className="font-mono text-amber-800 hover:underline">{t.order_code}</Link> : "—"}
                      {t.order_total !== null && <div className="text-xs text-stone-500">Đơn {vnd(t.order_total)}</div>}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex flex-col items-end gap-1">
                        {coTheGhep && <ConfirmOrderButton txId={t.id} code={t.order_code!} amount={t.amount} />}
                        <ResolveButton txId={t.id} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </Table>
          ) : <Empty>Không có giao dịch nào cần xử lý.</Empty>}
        </Card>
      </section>

      <section aria-label="Đơn đang chờ chuyển khoản">
        <Card title={`Đơn đang chờ chuyển khoản (${waiting.length})`}>
          {waiting.length ? (
            <Table head={["Mã đơn", "Tạo lúc", "Tổng", "Thu ngân"]}>
              {waiting.map((o) => (
                <tr key={o.id}>
                  <td className="px-3 py-2"><Link href={`/hoa-don/${o.code}`} className="font-mono text-amber-800 hover:underline">{o.code}</Link></td>
                  <td className="whitespace-nowrap px-3 py-2">{dateTime(o.created_at)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{vnd(o.total)}</td>
                  <td className="px-3 py-2">{o.cashier_name}</td>
                </tr>
              ))}
            </Table>
          ) : <Empty>Không có đơn nào đang chờ tiền.</Empty>}
          <p className="mt-2 text-xs text-stone-500">Mở đơn để xác nhận tay nếu tiền đã về tài khoản mà hệ thống chưa nhận.</p>
        </Card>
      </section>

      <section aria-label="Giao dịch gần đây">
        <Card title="30 giao dịch gần đây">
          {recent.length ? (
            <Table head={["Thời gian", "Số tiền", "Nội dung", "Đơn", "Kết quả", "Ghi chú"]}>
              {recent.map((t) => (
                <tr key={t.id}>
                  <td className="whitespace-nowrap px-3 py-2">{dateTime(t.received_at)}</td>
                  <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">{vnd(t.amount)}</td>
                  <td className="max-w-64 break-words px-3 py-2 font-mono text-xs">{t.content}</td>
                  <td className="whitespace-nowrap px-3 py-2 font-mono">{t.order_code ?? "—"}</td>
                  <td className="px-3 py-2"><Badge tone={TX_LABEL[t.status]?.tone}>{TX_LABEL[t.status]?.label ?? t.status}</Badge></td>
                  <td className="px-3 py-2 text-xs text-stone-600">{t.note ?? t.reason}</td>
                </tr>
              ))}
            </Table>
          ) : <Empty>Chưa có giao dịch nào từ SePay.</Empty>}
        </Card>
      </section>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <PageHeader title="Đối soát chuyển khoản" subtitle="Giao dịch SePay không tự khớp được (chuyển thiếu/thừa, sai nội dung, tiền về muộn) chờ quản lý xử lý." />
      <Suspense fallback={<Loading />}><NoiDung /></Suspense>
    </>
  );
}
