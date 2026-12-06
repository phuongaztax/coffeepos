"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { timeOnly, vnd } from "@/lib/format";
import { Alert, btn } from "@/components/ui";

export type PaymentInfo = {
  id: string;
  code: string;
  total: number;
  status: string;
  paymentStatus: string;
  paymentRef: string | null;
  expiresAt: string;
  paidAt: string | null;
  warning: string | null;
  bank: { bankName: string; accountNo: string; accountName: string; demo: boolean } | null;
};

const POLL_MS = 2000;

function conLai(expiresAt: string, now: number) {
  const s = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** REQ-011: mã VietQR + tự hỏi trạng thái cho tới khi SePay báo tiền về, hết hạn, hoặc bị hủy. */
export function TransferPanel({ initial, qrSrc, canConfirm }: { initial: PaymentInfo; qrSrc: string | null; canConfirm: boolean }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const last = useRef(initial);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const waiting = p.paymentStatus === "unpaid" && p.status === "pending";

  useEffect(() => {
    if (!waiting) return;
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const check = async () => {
      try {
        const r = await fetch(`/api/orders/${p.id}/payment`, { cache: "no-store" });
        if (!r.ok) return;
        const next = (await r.json()) as PaymentInfo;
        const doi = next.paymentStatus !== last.current.paymentStatus || next.status !== last.current.status;
        last.current = next;
        setP(next);
        if (doi) router.refresh();   // cập nhật nhãn trạng thái trên hóa đơn
      } catch {
        /* mạng chập chờn: lần sau hỏi lại */
      }
    };
    const poll = setInterval(check, POLL_MS);
    // Tab bị ẩn thì trình duyệt (nhất là điện thoại) có thể ngừng hẹn giờ → quay lại là hỏi ngay
    const onVisible = () => { if (document.visibilityState === "visible") { setNow(Date.now()); check(); } };
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(tick); clearInterval(poll); document.removeEventListener("visibilitychange", onVisible); };
  }, [waiting, p.id, router]);

  async function act(url: string, method: string, body: object) {
    setBusy(true); setErr(null);
    try {
      const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => null);
      if (!r.ok) { setErr(j?.error ?? "Không thực hiện được"); return; }
      const again = await fetch(`/api/orders/${p.id}/payment`, { cache: "no-store" });
      if (again.ok) { last.current = await again.json(); setP(last.current); }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const huy = () => { if (confirm(`Hủy đơn ${p.code}?`)) act(`/api/orders/${p.id}/status`, "PATCH", { status: "cancelled" }); };
  const xacNhan = () => { if (confirm(`Xác nhận đã nhận ${vnd(p.total)} cho đơn ${p.code}?`)) act(`/api/orders/${p.id}/payment`, "POST", { action: "confirm" }); };

  return (
    <section aria-label="Chuyển khoản" className="mb-4 rounded-xl border border-stone-200 bg-white p-4 text-center shadow-sm print:hidden">
      {p.paymentStatus === "paid" && (
        <div className="rounded-lg bg-emerald-50 p-4 text-emerald-800">
          <div className="text-2xl">✓</div>
          <div className="text-lg font-semibold">Đã nhận tiền</div>
          <div className="text-sm">{vnd(p.total)}{p.paidAt ? ` · lúc ${timeOnly(p.paidAt)}` : ""}</div>
        </div>
      )}

      {p.paymentStatus === "expired" && (
        <Alert>Mã QR đã hết hạn, đơn đã tự hủy. Nếu khách vẫn mua, tạo đơn mới.</Alert>
      )}

      {p.paymentStatus === "unpaid" && p.status === "cancelled" && <Alert>Đơn đã hủy.</Alert>}

      {waiting && (
        <>
          <h2 className="font-semibold text-stone-900">Quét mã để chuyển khoản</h2>
          {p.bank?.demo && (
            <div className="mt-2"><Alert tone="amber"><b>Bản trải nghiệm</b> — mã QR mẫu, quét sẽ không chuyển được tiền. Dùng <b>Mô phỏng giao dịch</b> trên SePay để thử.</Alert></div>
          )}
          {qrSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- SVG sinh tại máy chủ
            <img src={qrSrc} alt="Mã VietQR" className="mx-auto my-3 size-60" />
          ) : (
            <div className="my-3"><Alert tone="amber">{p.bank ? "Chưa có mã ngân hàng (BANK_BIN) nên chưa tạo được mã QR. Khách chuyển tay theo thông tin dưới đây." : "Chưa cấu hình tài khoản nhận tiền (BANK_ACCOUNT_NO). Báo chủ quán."}</Alert></div>
          )}
          <div className="text-2xl font-bold tabular-nums text-stone-900">{vnd(p.total)}</div>
          <dl className="mt-3 space-y-1 text-left text-sm">
            {p.bank?.bankName && <div className="flex justify-between gap-2"><dt className="text-stone-500">Ngân hàng</dt><dd>{p.bank.bankName}</dd></div>}
            {p.bank && <div className="flex justify-between gap-2"><dt className="text-stone-500">Số tài khoản</dt><dd className="font-mono">{p.bank.accountNo}</dd></div>}
            {p.bank?.accountName && <div className="flex justify-between gap-2"><dt className="text-stone-500">Chủ tài khoản</dt><dd>{p.bank.accountName}</dd></div>}
            <div className="flex justify-between gap-2"><dt className="text-stone-500">Nội dung</dt><dd className="font-mono font-semibold">{p.paymentRef}</dd></div>
          </dl>
          {p.warning ? (
            <div className="mt-3"><Alert tone="amber">{p.warning}. Chờ quản lý duyệt ở màn Đối soát.</Alert></div>
          ) : (
            <p className="mt-3 text-sm text-stone-500">
              Đang chờ tiền về… <span className="font-medium tabular-nums text-stone-700">Còn {conLai(p.expiresAt, now)}</span>
            </p>
          )}
          {err && <div className="mt-2"><Alert>{err}</Alert></div>}
          <div className="mt-3 flex justify-center gap-2">
            <button onClick={huy} disabled={busy} className={btn.danger}>Hủy đơn</button>
            {canConfirm && <button onClick={xacNhan} disabled={busy} className={btn.secondary}>Xác nhận đã nhận tiền</button>}
          </div>
        </>
      )}
    </section>
  );
}
