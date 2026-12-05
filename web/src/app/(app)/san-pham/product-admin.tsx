"use client";
import { useActionState, useState, useTransition } from "react";
import { createProductAction, toggleActiveAction, updatePriceAction } from "./actions";
import { vnd } from "@/lib/format";
import { Alert, Badge, btn, input, label, Table } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

type P = { id: number; name: string; category: string; price: number; active: boolean };

function PriceCell({ p, isAdmin }: { p: P; isAdmin: boolean }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(p.price));
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!isAdmin || !editing) {
    return (
      <span className="flex items-center justify-end gap-2">
        <span className="tabular-nums">{vnd(p.price)}</span>
        {isAdmin && <button onClick={() => setEditing(true)} className={btn.small}>Sửa giá</button>}
      </span>
    );
  }
  return (
    <form className="flex items-center justify-end gap-1" onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await updatePriceAction(p.id, Number(value));
        if (r.ok) { setEditing(false); setErr(null); } else setErr(r.error);
      });
    }}>
      <input autoFocus type="number" step={1000} min={1000} value={value} onChange={(e) => setValue(e.target.value)}
        className="w-28 rounded border border-stone-300 px-2 py-1 text-right text-sm tabular-nums" aria-label={`Giá mới cho ${p.name}`} />
      <button disabled={pending} className={btn.small}>{pending ? "…" : "Lưu"}</button>
      <button type="button" onClick={() => { setEditing(false); setValue(String(p.price)); setErr(null); }} className={btn.small}>Hủy</button>
      {err && <span className="text-xs text-rose-700">{err}</span>}
    </form>
  );
}

export function ProductTable({ products, isAdmin }: { products: P[]; isAdmin: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Table head={["Món", "Nhóm", "Trạng thái", "Giá (size M)", ...(isAdmin ? [""] : [])]}>
      {products.map((p) => (
        <tr key={p.id} className={p.active ? "" : "opacity-60"}>
          <td className="px-3 py-2 font-medium">{p.name}</td>
          <td className="px-3 py-2 text-stone-600">{p.category}</td>
          <td className="px-3 py-2">{p.active ? <Badge tone="green">Đang bán</Badge> : <Badge>Ngừng bán</Badge>}</td>
          <td className="px-3 py-2 text-right"><PriceCell p={p} isAdmin={isAdmin} /></td>
          {isAdmin && (
            <td className="px-3 py-2 text-right">
              <button disabled={pending} onClick={() => start(async () => { await toggleActiveAction(p.id, !p.active); })} className={btn.small}>
                {p.active ? "Ngừng bán" : "Bán lại"}
              </button>
            </td>
          )}
        </tr>
      ))}
    </Table>
  );
}

export function AddProductForm({ categories }: { categories: string[] }) {
  const [state, action] = useActionState(createProductAction, undefined);
  return (
    <form action={action} className="space-y-3" key={state?.ok ? state.message : "form"}>
      {state && !state.ok && <Alert>{state.error}</Alert>}
      {state?.ok && <Alert tone="green">{state.message}</Alert>}
      <div><label className={label} htmlFor="name">Tên món</label><input id="name" name="name" required className={input} /></div>
      <div><label className={label} htmlFor="category">Nhóm</label>
        <input id="category" name="category" list="cats" required className={input} />
        <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
      <div><label className={label} htmlFor="price">Giá size M (đồng)</label><input id="price" name="price" type="number" step={1000} min={1000} required className={input} /></div>
      <SubmitButton className="w-full">Thêm món</SubmitButton>
    </form>
  );
}
