"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { changeStatusAction } from "./actions";
import { buocDuocBam } from "@/lib/domain/trang-thai";
import type { Role } from "@/lib/roles";
import { SOURCE_LABEL, timeOnly } from "@/lib/format";
import { Alert, Badge, btn } from "@/components/ui";

type Item = { name: string; size: string; qty: number };
type O = { id: string; code: string; source: string; status: string; created_at: string; done_at: string | null; items: Item[] | null };
type Board = { pending: O[]; preparing: O[]; done: O[] };

const COLS: { key: keyof Board; title: string; head: string }[] = [
  { key: "pending", title: "Chờ pha", head: "bg-amber-100 text-amber-900" },
  { key: "preparing", title: "Đang pha", head: "bg-sky-100 text-sky-900" },
  { key: "done", title: "Hoàn tất hôm nay", head: "bg-emerald-100 text-emerald-900" },
];

function waitMin(iso: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
}

export function BarBoard({ board, role }: { board: Board; role: Role }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const t = setInterval(() => { router.refresh(); setNow(Date.now()); }, 5000);
    return () => clearInterval(t);
  }, [router]);

  function act(o: O, to: string) {
    setError(null);
    setBusy(o.id + to);
    start(async () => {
      const r = await changeStatusAction(o.id, to);
      setBusy(null);
      if (!r.ok) setError(`${o.code}: ${r.error}`);
    });
  }

  return (
    <div className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 lg:grid-cols-3">
        {COLS.map((col) => (
          <section key={col.key} className="flex flex-col rounded-xl border border-stone-200 bg-white shadow-sm" aria-label={col.title}>
            <h2 className={`flex items-center justify-between rounded-t-xl px-4 py-2 font-semibold ${col.head}`}>
              {col.title}<span className="text-sm tabular-nums">{board[col.key].length}</span>
            </h2>
            <ul className="flex-1 space-y-3 p-3">
              {board[col.key].map((o) => {
                const mins = waitMin(o.created_at, now);
                const late = col.key !== "done" && mins >= 10;
                return (
                  <li key={o.id} className={`rounded-lg border p-3 ${late ? "border-rose-300 bg-rose-50" : "border-stone-200"}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold">{o.code}</span>
                      <Badge tone={o.source.startsWith("counter") ? "gray" : "blue"}>{SOURCE_LABEL[o.source]}</Badge>
                    </div>
                    <ul className="mt-2 space-y-0.5 text-sm">
                      {(o.items ?? []).map((i, k) => (
                        <li key={k}><span className="font-semibold tabular-nums">{i.qty}×</span> {i.name} <span className="rounded bg-stone-100 px-1 text-xs font-semibold">{i.size}</span></li>
                      ))}
                    </ul>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className={`text-xs ${late ? "font-semibold text-rose-700" : "text-stone-500"}`}>
                        {col.key === "done" ? `Xong lúc ${timeOnly(o.done_at)}` : `${timeOnly(o.created_at)} · chờ ${mins} phút`}
                      </span>
                      <div className="flex gap-1">
                        {buocDuocBam(o.status, role).map((b) => (
                          <button key={b.den} onClick={() => act(o, b.den)} disabled={busy !== null}
                            className={b.den === "cancelled" ? btn.danger : `${btn.primary} px-3 py-1.5`}>
                            {busy === o.id + b.den ? "…" : b.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}
              {!board[col.key].length && <li className="py-6 text-center text-sm text-stone-400">Trống</li>}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
