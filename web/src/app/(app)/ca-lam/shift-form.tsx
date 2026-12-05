"use client";
import { useActionState, useState, useTransition } from "react";
import { createShiftAction, deleteShiftAction } from "./actions";
import { Alert, input, label } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

const PRESETS = [
  { name: "Ca sáng", start: "07:00", end: "12:00" },
  { name: "Ca chiều", start: "12:00", end: "17:00" },
  { name: "Ca tối", start: "17:00", end: "22:00" },
];
const STATIONS = [["counter_1", "Quầy 1"], ["counter_2", "Quầy 2"], ["bar", "Quầy pha"], ["manager", "Quản lý"]];

export function ShiftForm({ staff, defaultDate }: { staff: { id: number; label: string }[]; defaultDate: string }) {
  const [state, action] = useActionState(createShiftAction, undefined);
  const [preset, setPreset] = useState(PRESETS[0]);
  return (
    <form action={action} className="space-y-3">
      {state && !state.ok && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">{state.message}</Alert>}
      <div><label className={label} htmlFor="userId">Nhân viên</label>
        <select id="userId" name="userId" required className={input}>{staff.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
      <div><label className={label} htmlFor="date">Ngày</label><input id="date" name="date" type="date" defaultValue={defaultDate} required className={input} /></div>
      <div><span className={label}>Ca</span>
        <div className="flex gap-1">{PRESETS.map((p) => (
          <button type="button" key={p.name} onClick={() => setPreset(p)}
            className={`flex-1 rounded-md px-2 py-1 text-xs font-medium ring-1 ${preset.name === p.name ? "bg-amber-700 text-white ring-amber-700" : "ring-stone-300"}`}>{p.name}</button>
        ))}</div></div>
      <input type="hidden" name="name" value={preset.name} />
      <div className="grid grid-cols-2 gap-2">
        <div><label className={label} htmlFor="start">Bắt đầu</label><input id="start" name="start" type="time" key={preset.start} defaultValue={preset.start} required className={input} /></div>
        <div><label className={label} htmlFor="end">Kết thúc</label><input id="end" name="end" type="time" key={preset.end} defaultValue={preset.end} required className={input} /></div>
      </div>
      <div><label className={label} htmlFor="station">Vị trí</label>
        <select id="station" name="station" className={input}>{STATIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <SubmitButton className="w-full">Xếp ca</SubmitButton>
    </form>
  );
}

export function DeleteShiftButton({ id }: { id: number }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <span className="flex items-center gap-1">
      {err && <span className="text-[10px] text-rose-700" title={err}>!</span>}
      <button aria-label="Xóa ca" title={err ?? "Xóa ca"} disabled={pending}
        onClick={() => start(async () => { const r = await deleteShiftAction(id); setErr(r.ok ? null : r.error); })}
        className="text-xs text-stone-400 hover:text-rose-600">✕</button>
    </span>
  );
}
