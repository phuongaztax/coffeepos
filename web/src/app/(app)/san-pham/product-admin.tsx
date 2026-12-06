"use client";
import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createProductAction, renameProductAction, toggleActiveAction, updatePriceAction } from "./actions";
import { vnd } from "@/lib/format";
import { Alert, Badge, btn, input, label, Table } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";

type P = { id: number; name: string; category: string; price: number; active: boolean; image: string | null };

const CANH_TOI_DA = 800; // px — thu nhỏ trên trình duyệt trước khi gửi (REQ-009)

/** Thu nhỏ ảnh về cạnh dài ≤ 800px, xuất JPEG; giảm chất lượng tới khi < 1MB. */
async function thuNhoAnh(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, CANH_TOI_DA / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * k));
  canvas.height = Math.max(1, Math.round(bmp.height * k));
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // nền trắng cho ảnh PNG trong suốt
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  for (const q of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= 1024 * 1024) return blob;
  }
  throw new Error("Ảnh quá lớn");
}

function ImageCell({ p, isAdmin }: { p: P; isAdmin: boolean }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function send(method: "POST" | "DELETE", body?: FormData) {
    setBusy(true); setErr(null);
    try {
      const r = await fetch(`/api/products/${p.id}/image`, { method, body });
      if (!r.ok) setErr((await r.json().catch(() => null))?.error ?? "Lỗi tải ảnh");
      else router.refresh();
    } catch {
      setErr("Không gửi được ảnh");
    } finally {
      setBusy(false);
    }
  }

  async function onPick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setErr("Chọn file ảnh"); return; }
    try {
      const fd = new FormData();
      fd.append("file", await thuNhoAnh(file), "anh.jpg");
      await send("POST", fd);
    } catch {
      setErr("Không đọc được ảnh");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="flex items-center gap-2">
      {p.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ, cache theo ?v=
        <img src={p.image} alt={`Ảnh ${p.name}`} className="size-12 rounded-lg border border-stone-200 object-cover" />
      ) : (
        <span className="grid size-12 place-items-center rounded-lg border border-dashed border-stone-300 text-lg text-stone-300" aria-hidden>☕</span>
      )}
      {isAdmin && (
        <div className="flex flex-col items-start gap-1">
          <label className={`${btn.small} cursor-pointer ${busy ? "pointer-events-none opacity-50" : ""}`}>
            {busy ? "Đang tải…" : p.image ? "Đổi ảnh" : "Tải ảnh"}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
              aria-label={`Tải ảnh ${p.name}`} disabled={busy} onChange={(e) => onPick(e.target.files?.[0])} />
          </label>
          {p.image && (
            <button type="button" disabled={busy} onClick={() => send("DELETE")} aria-label={`Xóa ảnh ${p.name}`}
              className="text-xs text-stone-400 hover:text-rose-600">Xóa ảnh</button>
          )}
          {err && <span className="text-xs text-rose-700">{err}</span>}
        </div>
      )}
    </div>
  );
}

/** REQ-010: sửa tên + nhóm ngay trên dòng (chỉ chủ quán). Chiếm cả ô Món và ô Nhóm khi đang sửa. */
function NameCells({ p, isAdmin, categories }: { p: P; isAdmin: boolean; categories: string[] }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(p.name);
  const [cat, setCat] = useState(p.category);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!editing) {
    return (
      <>
        <td className="px-3 py-2 font-medium">
          {p.name}
          {isAdmin && (
            <button type="button" onClick={() => { setName(p.name); setCat(p.category); setErr(null); setEditing(true); }}
              aria-label={`Sửa tên ${p.name}`} title="Sửa tên, nhóm"
              className="block whitespace-nowrap text-xs font-normal text-stone-400 hover:text-amber-700">✎ Sửa tên</button>
          )}
        </td>
        <td className="whitespace-nowrap px-3 py-2 text-stone-600">{p.category}</td>
      </>
    );
  }
  return (
    <td colSpan={2} className="px-3 py-2">
      <form className="flex flex-wrap items-center gap-1" onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await renameProductAction(p.id, name, cat);
          if (r.ok) { setEditing(false); setErr(null); } else setErr(r.error);
        });
      }}>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label={`Tên mới cho ${p.name}`}
          className="w-40 rounded border border-stone-300 px-2 py-1 text-sm" />
        <input value={cat} onChange={(e) => setCat(e.target.value)} maxLength={80} list="cats-edit" aria-label={`Nhóm mới cho ${p.name}`}
          className="w-28 rounded border border-stone-300 px-2 py-1 text-sm" />
        <datalist id="cats-edit">{categories.map((c) => <option key={c} value={c} />)}</datalist>
        <button disabled={pending} className={btn.small}>{pending ? "…" : "Lưu tên"}</button>
        <button type="button" onClick={() => { setEditing(false); setErr(null); }} className={btn.small}>Hủy</button>
        {err && <span role="alert" className="w-full text-xs text-rose-700">{err}</span>}
      </form>
    </td>
  );
}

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
  const categories = [...new Set(products.map((p) => p.category))];
  return (
    <Table head={["Ảnh", "Món", "Nhóm", "Trạng thái", "Giá (size M)", ...(isAdmin ? [""] : [])]}>
      {products.map((p) => (
        <tr key={p.id} className={p.active ? "" : "opacity-60"}>
          <td className="px-3 py-2"><ImageCell p={p} isAdmin={isAdmin} /></td>
          <NameCells p={p} isAdmin={isAdmin} categories={categories} />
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
