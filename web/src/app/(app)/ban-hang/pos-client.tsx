"use client";
import { useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createOrderAction } from "./actions";
import { donGia, SIZE_L_PHU_THU, SO_LUONG_MAX, type Size } from "@/lib/domain/don-hang";
import { vnd, SOURCE_LABEL, PAYMENT_LABEL } from "@/lib/format";
import { Alert, btn } from "@/components/ui";

type P = { id: number; name: string; category: string; price: number; image?: string | null };
type Line = { key: string; productId: number; size: Size; qty: number };

const SOURCES = ["counter_1", "counter_2", "grabfood", "shopeefood"] as const;
type Source = (typeof SOURCES)[number];
const SOURCE_KEY = "coffeepos.source";
const isSource = (v: string | null): v is Source => !!v && (SOURCES as readonly string[]).includes(v);
const noSubscribe = () => () => {};
// Khóa dòng giỏ hàng. Không dùng crypto.randomUUID: hàm đó chỉ có trên https/localhost, bản chạy thật là http.
let lineSeq = 0;
const nextLineKey = () => `line-${++lineSeq}`;

export function PosClient({ products, openCounters }: { products: P[]; openCounters: string[] }) {
  const router = useRouter();
  const [cat, setCat] = useState<string>("Tất cả");
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [payment, setPayment] = useState<"cash" | "transfer">("cash");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Mỗi máy nhớ quầy của mình (đọc localStorage sau hydrate, server mặc định Quầy 1)
  const saved = useSyncExternalStore(noSubscribe, () => localStorage.getItem(SOURCE_KEY), () => null);
  const [picked, setPicked] = useState<Source | null>(null);
  const source: Source = picked ?? (isSource(saved) ? saved : "counter_1");
  const setSource = (s: Source) => { setPicked(s); localStorage.setItem(SOURCE_KEY, s); };

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const cats = useMemo(() => ["Tất cả", ...new Set(products.map((p) => p.category))], [products]);
  const shown = products.filter((p) => (cat === "Tất cả" || p.category === cat) && p.name.toLowerCase().includes(q.toLowerCase()));

  // Chỉ dành chỗ ảnh khi có ít nhất một món có ảnh (chưa ai tải ảnh thì lưới gọn như cũ)
  const hasImages = products.some((p) => p.image);
  const isApp = source === "grabfood" || source === "shopeefood";
  const counterOfSource = isApp ? "counter_1" : source;
  const needsCashDrawer = !isApp && payment === "cash" && !openCounters.includes(counterOfSource);
  const total = lines.reduce((s, l) => s + donGia(byId.get(l.productId)?.price ?? 0, l.size) * l.qty, 0);
  const cups = lines.reduce((s, l) => s + l.qty, 0);

  function add(p: P) {
    setError(null);
    setLines((ls) => {
      const i = ls.findIndex((l) => l.productId === p.id && l.size === "M");
      if (i >= 0) return ls.map((l, j) => (j === i ? { ...l, qty: Math.min(l.qty + 1, SO_LUONG_MAX) } : l));
      return [...ls, { key: nextLineKey(), productId: p.id, size: "M", qty: 1 }];
    });
  }
  const update = (key: string, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const remove = (key: string) => setLines((ls) => ls.filter((l) => l.key !== key));

  function checkout() {
    setError(null);
    start(async () => {
      const r = await createOrderAction({
        source,
        paymentMethod: isApp ? "app" : payment,
        items: lines.map(({ productId, size, qty }) => ({ productId, size, qty })),
      });
      if (!r.ok) { setError(r.error); return; }
      setLines([]);
      router.push(`/hoa-don/${r.data!.code}`);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)}
              className={`rounded-full px-3 py-1.5 text-sm font-medium ${c === cat ? "bg-stone-900 text-white" : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50"}`}>
              {c}
            </button>
          ))}
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm món…" aria-label="Tìm món"
            className="ml-auto w-48 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {shown.map((p) => (
            <button key={p.id} onClick={() => add(p)}
              className="flex min-h-24 flex-col justify-between overflow-hidden rounded-xl border border-stone-200 bg-white p-3 text-left shadow-sm transition hover:border-amber-600 hover:shadow active:scale-[0.98]">
              {hasImages && (p.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- ảnh nhỏ đã thu sẵn, cache theo ?v=
                <img src={p.image} alt="" loading="lazy" className="-mx-3 -mt-3 mb-2 aspect-[4/3] w-[calc(100%+1.5rem)] max-w-none object-cover" />
              ) : (
                <span aria-hidden className="-mx-3 -mt-3 mb-2 grid aspect-[4/3] w-[calc(100%+1.5rem)] max-w-none place-items-center bg-stone-100 text-3xl text-stone-300">☕</span>
              ))}
              <span className="font-medium text-stone-900">{p.name}</span>
              <span className="text-sm tabular-nums text-amber-800">{vnd(p.price)}</span>
            </button>
          ))}
          {!shown.length && <p className="col-span-full text-sm text-stone-500">Không có món phù hợp.</p>}
        </div>
      </div>

      <aside className="flex h-fit flex-col rounded-xl border border-stone-200 bg-white shadow-sm lg:sticky lg:top-8">
        <div className="border-b border-stone-100 p-4">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs font-medium text-stone-600">Nguồn đơn
              <select value={source} onChange={(e) => setSource(e.target.value as Source)}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-900">
                {SOURCES.map((s) => <option key={s} value={s}>{SOURCE_LABEL[s]}</option>)}
              </select>
            </label>
            <label className="text-xs font-medium text-stone-600">Thanh toán
              <select value={isApp ? "app" : payment} disabled={isApp} onChange={(e) => setPayment(e.target.value as "cash" | "transfer")}
                className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-2 py-1.5 text-sm text-stone-900 disabled:bg-stone-100">
                {isApp ? <option value="app">{PAYMENT_LABEL.app}</option> : (
                  <><option value="cash">{PAYMENT_LABEL.cash}</option><option value="transfer">{PAYMENT_LABEL.transfer}</option></>
                )}
              </select>
            </label>
          </div>
        </div>

        <ul data-testid="cart" className="max-h-[45vh] divide-y divide-stone-100 overflow-y-auto">
          {lines.map((l) => {
            const p = byId.get(l.productId)!;
            return (
              <li key={l.key} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium text-stone-900">{p.name}</span>
                  <button onClick={() => remove(l.key)} className="text-xs text-stone-400 hover:text-rose-600" aria-label={`Xóa ${p.name}`}>✕</button>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <div className="flex overflow-hidden rounded-lg ring-1 ring-stone-300" role="group" aria-label="Size">
                    {(["M", "L"] as const).map((s) => (
                      <button key={s} onClick={() => update(l.key, { size: s })}
                        className={`px-3 py-1 text-xs font-semibold ${l.size === s ? "bg-amber-700 text-white" : "bg-white text-stone-700"}`}>
                        {s}{s === "L" ? ` +${SIZE_L_PHU_THU / 1000}k` : ""}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => (l.qty <= 1 ? remove(l.key) : update(l.key, { qty: l.qty - 1 }))} className={btn.small} aria-label="Bớt">−</button>
                    <input type="number" min={1} max={SO_LUONG_MAX} value={l.qty} aria-label="Số lượng"
                      onChange={(e) => update(l.key, { qty: Math.trunc(Number(e.target.value)) || 1 })}
                      className="w-12 rounded border border-stone-300 px-1 py-0.5 text-center text-sm tabular-nums" />
                    <button onClick={() => update(l.key, { qty: Math.min(l.qty + 1, SO_LUONG_MAX) })} className={btn.small} aria-label="Thêm">+</button>
                  </div>
                  <span className="w-20 text-right text-sm tabular-nums">{vnd(donGia(p.price, l.size) * l.qty)}</span>
                </div>
              </li>
            );
          })}
          {!lines.length && <li className="p-8 text-center text-sm text-stone-400">Chạm vào món để thêm vào đơn</li>}
        </ul>

        <div className="space-y-3 border-t border-stone-100 p-4">
          {needsCashDrawer && (
            <Alert tone="amber">
              {SOURCE_LABEL[counterOfSource]} chưa mở két. <Link href="/ket" className="font-semibold underline">Mở két</Link> để nhận tiền mặt.
            </Alert>
          )}
          {error && <Alert>{error}</Alert>}
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-stone-500">{cups} ly · tạm tính</span>
            <span data-testid="cart-total" className="text-2xl font-bold tabular-nums text-stone-900">{vnd(total)}</span>
          </div>
          <button onClick={checkout} disabled={!lines.length || pending || needsCashDrawer} className={`${btn.primary} w-full py-3 text-base`}>
            {pending ? "Đang tạo đơn…" : "Thanh toán"}
          </button>
          <p className="text-center text-[11px] text-stone-400">Giá cuối cùng do máy chủ tính theo bảng giá hiện hành.</p>
        </div>
      </aside>
    </div>
  );
}
