"use client";
import { useActionState, useTransition } from "react";
import { approveAction, closeSessionAction, openSessionAction } from "./actions";
import { vnd } from "@/lib/format";
import { Alert, btn, input, label } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

export function OpenForm({ counters }: { counters: { value: string; label: string }[] }) {
  const [state, action] = useActionState(openSessionAction, undefined);
  return (
    <form action={action} className="space-y-3">
      {state && !state.ok && <Alert>{state.error}</Alert>}
      <div><label className={label} htmlFor="counter">Quầy</label>
        <select id="counter" name="counter" className={input}>{counters.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select></div>
      <div><label className={label} htmlFor="openingCash">Tiền đầu ca (đồng)</label>
        <input id="openingCash" name="openingCash" type="number" step={1000} min={0} defaultValue={500000} required className={input} /></div>
      <SubmitButton className="w-full">Mở két</SubmitButton>
    </form>
  );
}

export function CloseForm({ sessionId }: { sessionId: number }) {
  const [state, action] = useActionState(closeSessionAction.bind(null, sessionId), undefined);
  if (state?.ok && state.data) {
    const d = state.data;
    return (
      <Alert tone={d.status === "pending_approval" ? "amber" : "green"}>
        Kỳ vọng {vnd(d.expected)} · đếm {vnd(d.counted)} · chênh <b>{vnd(d.difference)}</b>.{" "}
        {d.status === "pending_approval" ? "Thiếu quá 20.000đ — chờ quản lý duyệt." : "Đã đóng két."}
      </Alert>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      {state && !state.ok && <div className="w-full"><Alert>{state.error}</Alert></div>}
      <div className="flex-1"><label className={label} htmlFor={`counted-${sessionId}`}>Tiền đếm được trong két</label>
        <input id={`counted-${sessionId}`} name="countedCash" type="number" step={1000} min={0} required className={input} /></div>
      <SubmitButton pendingText="Đang đóng…">Đóng két</SubmitButton>
    </form>
  );
}

export function ApproveButton({ sessionId }: { sessionId: number }) {
  const [pending, start] = useTransition();
  return <button disabled={pending} onClick={() => start(async () => { await approveAction(sessionId); })} className={btn.small}>{pending ? "…" : "Duyệt"}</button>;
}
