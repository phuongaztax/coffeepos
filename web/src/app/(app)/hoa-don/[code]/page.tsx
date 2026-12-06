import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requirePageUser } from "@/lib/auth";
import { getOrder } from "@/lib/services/orders";
import { dateTime, PAYMENT_LABEL, PAYMENT_STATUS_LABEL, SOURCE_LABEL, STATUS_LABEL, vnd } from "@/lib/format";
import { Badge, btn, Loading, STATUS_TONE } from "@/components/ui";
import QRCode from "qrcode";
import { getPayment } from "@/lib/services/payments";
import { PrintButton } from "./print-button";
import { TransferPanel, type PaymentInfo } from "./transfer-panel";

export const metadata: Metadata = { title: "Hóa đơn" };

async function Receipt({ params }: { params: Promise<{ code: string }> }) {
  const user = await requirePageUser();
  const { code } = await params;
  const o = await getOrder(decodeURIComponent(code));
  if (!o) notFound();
  // REQ-011: đơn chuyển khoản → mã VietQR + theo dõi tiền về
  const pay = o.payment_method === "transfer" ? await getPayment(o.id) : null;
  const qrSrc = pay?.qr
    ? `data:image/svg+xml;base64,${Buffer.from(await QRCode.toString(pay.qr, { type: "svg", margin: 1, errorCorrectionLevel: "M" })).toString("base64")}`
    : null;
  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-4 flex gap-2 print:hidden">
        <Link href="/ban-hang" className={btn.primary}>+ Đơn mới</Link>
        <PrintButton />
        <Link href="/don-hang" className={btn.secondary}>Danh sách đơn</Link>
      </div>
      {pay && (
        <TransferPanel
          key={`${pay.status}-${pay.paymentStatus}`}
          initial={JSON.parse(JSON.stringify({ ...pay, qr: undefined })) as PaymentInfo}
          qrSrc={qrSrc}
          canConfirm={user.role === "manager" || user.role === "admin"}
        />
      )}
      <article className="rounded-xl border border-stone-200 bg-white p-6 font-mono text-sm shadow-sm print:border-0 print:p-0 print:shadow-none">
        <header className="text-center">
          <div className="text-lg font-bold">☕ CoffeePOS</div>
          <div className="text-xs text-stone-500">HÓA ĐƠN BÁN HÀNG</div>
          <div className="mt-2 text-base font-bold">{o.code}</div>
          <div className="text-xs text-stone-500">{dateTime(o.created_at)}</div>
          <div className="mt-2 print:hidden"><Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge></div>
        </header>
        <div className="my-3 border-t border-dashed border-stone-300" />
        <table className="w-full">
          <tbody>
            {o.items.map((i, k) => (
              <tr key={k} className="align-top">
                <td className="py-1">{i.name} <span className="text-stone-500">({i.size})</span><div className="text-xs text-stone-500">{i.qty} × {vnd(i.unit_price)}</div></td>
                <td className="py-1 text-right tabular-nums">{vnd(i.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="my-3 border-t border-dashed border-stone-300" />
        <div className="flex justify-between text-base font-bold"><span>TỔNG</span><span className="tabular-nums">{vnd(o.total)}</span></div>
        <div className="mt-2 space-y-0.5 text-xs text-stone-600">
          <div className="flex justify-between"><span>Thanh toán</span><span>{PAYMENT_LABEL[o.payment_method]}{o.payment_method === "transfer" ? ` · ${PAYMENT_STATUS_LABEL[o.payment_status] ?? o.payment_status}` : ""}</span></div>
          <div className="flex justify-between"><span>Nguồn</span><span>{SOURCE_LABEL[o.source]}</span></div>
          <div className="flex justify-between"><span>Thu ngân</span><span>{o.cashier_name}</span></div>
        </div>
        <p className="mt-4 text-center text-xs text-stone-500">Cảm ơn quý khách!</p>
      </article>
    </div>
  );
}

export default function Page(props: PageProps<"/hoa-don/[code]">) {
  return <Suspense fallback={<Loading />}><Receipt params={props.params} /></Suspense>;
}
