/**
 * Biểu đồ cột/thanh một chuỗi số liệu, không thư viện (theo hướng dẫn dataviz):
 * một màu xanh, cột ≤ 24px, đầu cột bo 4px, khe 2px, lưới mờ, chỉ ghi số ở cột cao nhất,
 * rê chuột/Tab vào cột để xem tooltip, luôn kèm bảng số liệu.
 */
const BAR = "#257de0";      // sequential blue 450
const GRID = "#e7e7e7";
const AXIS = "#c2c2c2";

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

export type ColumnDatum = { key: string; label: string; value: number; tooltip: string };

export function ColumnChart({ data, format, height = 220, ariaLabel }: {
  data: ColumnDatum[]; format: (n: number) => string; height?: number; ariaLabel: string;
}) {
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const peak = data.reduce((a, d) => (d.value > (a?.value ?? -1) ? d : a), data[0]);
  const step = data.length > 16 ? Math.ceil(data.length / 10) : 1;
  return (
    <figure aria-label={ariaLabel} className="w-full pt-4">
      <div className="flex gap-2">
        <div className="relative w-16 shrink-0 text-right text-[11px] tabular-nums text-[#666]" style={{ height }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / max) * 100}%` }}>{format(t)}</span>
          ))}
        </div>
        <div className="relative flex-1" style={{ height }}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0" style={{ bottom: `${(t / max) * 100}%`, borderTop: `1px solid ${t === 0 ? AXIS : GRID}` }} />
          ))}
          <div className="absolute inset-0 flex items-end">
            {data.map((d) => {
              const h = (d.value / max) * 100;
              return (
                <div key={d.key} tabIndex={0} aria-label={d.tooltip}
                  className="group relative flex h-full flex-1 items-end justify-center px-[1px] outline-none">
                  <div className="w-full max-w-6 rounded-t group-hover:opacity-80 group-focus-visible:ring-2 group-focus-visible:ring-stone-900"
                    style={{ height: `${h}%`, background: BAR, minHeight: d.value > 0 ? 2 : 0 }} />
                  {d === peak && d.value > 0 && (
                    <span className="pointer-events-none absolute -translate-y-full whitespace-nowrap pb-1 text-[11px] font-medium tabular-nums text-stone-800" style={{ bottom: `${h}%` }}>
                      {format(d.value)}
                    </span>
                  )}
                  <div role="tooltip" className="pointer-events-none absolute bottom-full z-10 mb-2 hidden whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-xs text-white shadow group-hover:block group-focus-visible:block">
                    {d.tooltip}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="ml-[4.5rem] mt-1 flex text-[11px] text-[#666]">
        {data.map((d, i) => (
          <div key={d.key} className="flex-1 text-center">{i % step === 0 ? d.label : ""}</div>
        ))}
      </div>
    </figure>
  );
}

export type BarDatum = { key: string; label: string; value: number; display: string; note?: string };

/** Thanh ngang: tên bên trái, số ở đầu thanh. */
export function BarList({ data, ariaLabel }: { data: BarDatum[]; ariaLabel: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul aria-label={ariaLabel} className="space-y-2">
      {data.map((d) => (
        <li key={d.key} className="grid grid-cols-[8.5rem_1fr] items-center gap-3 text-sm" title={d.note}>
          <span className="truncate text-stone-700">{d.label}</span>
          <span className="flex items-center gap-2">
            <span className="h-4 rounded-r" style={{ width: `${Math.max((d.value / max) * 80, 0.5)}%`, background: BAR }} />
            <span className="whitespace-nowrap tabular-nums text-stone-800">{d.display}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="cursor-pointer text-stone-500 hover:text-stone-800">Xem bảng số liệu</summary>
      <div className="mt-2 max-h-64 overflow-auto rounded border border-stone-200">
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 bg-stone-50 text-stone-500"><tr>{head.map((h) => <th key={h} className="px-2 py-1 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-stone-100">
            {rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="px-2 py-1 tabular-nums">{c}</td>)}</tr>)}
          </tbody>
        </table>
      </div>
    </details>
  );
}
