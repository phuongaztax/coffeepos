"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { vnd } from "@/lib/format";
import { btn } from "@/components/ui";

function useAct(txId: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function act(body: object) {
    setBusy(true); setErr(null);
    try {
      const r = await fetch(`/api/bank-transactions/${txId}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) setErr((await r.json().catch(() => null))?.error ?? "Không thực hiện được");
      else router.refresh();
    } finally {
      setBusy(false);
    }
  }
  return { busy, err, act };
}

/** Chấp nhận số tiền đã nhận cho đơn (chuyển thiếu/thừa) → đơn thành đã thanh toán, vào Quầy pha. */
export function ConfirmOrderButton({ txId, code, amount }: { txId: string; code: string; amount: number }) {
  const { busy, err, act } = useAct(txId);
  return (
    <>
      <button disabled={busy} aria-label={`Xác nhận đơn ${code}`} className={btn.small}
        onClick={() => { if (confirm(`Chấp nhận ${vnd(amount)} cho đơn ${code}? Đơn sẽ chuyển sang Quầy pha.`)) act({ action: "confirm-order" }); }}>
        Xác nhận đơn
      </button>
      {err && <span className="text-xs text-rose-700">{err}</span>}
    </>
  );
}

/** Đánh dấu đã xử lý ngoài hệ thống (hoàn tiền, ghép tay…) kèm ghi chú. */
export function ResolveButton({ txId }: { txId: string }) {
  const { busy, err, act } = useAct(txId);
  return (
    <>
      <button disabled={busy} className={btn.small}
        onClick={() => { const note = prompt("Ghi chú cách xử lý (vd: đã hoàn tiền cho khách):"); if (note !== null) act({ action: "resolve", note }); }}>
        Đã xử lý…
      </button>
      {err && <span className="text-xs text-rose-700">{err}</span>}
    </>
  );
}
