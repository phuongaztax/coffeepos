"use client";
import { useState, useTransition } from "react";
import { checkInAction, checkOutAction } from "./actions";
import { Alert, btn } from "@/components/ui";

export function ClockButtons({ inShift }: { inShift: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: typeof checkInAction) => start(async () => {
    const r = await fn();
    setMsg(r.ok ? { ok: true, text: r.message ?? "Xong" } : { ok: false, text: r.error });
  });
  return (
    <div className="space-y-3">
      {msg && <Alert tone={msg.ok ? "green" : "red"}>{msg.text}</Alert>}
      <div className="flex gap-3">
        <button disabled={pending || inShift} onClick={() => run(checkInAction)} className={`${btn.primary} flex-1 py-4 text-base`}>Vào ca</button>
        <button disabled={pending || !inShift} onClick={() => run(checkOutAction)} className={`${btn.secondary} flex-1 py-4 text-base`}>Ra ca</button>
      </div>
    </div>
  );
}
