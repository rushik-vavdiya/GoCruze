import { useId, useState } from "react";

// Small dependency-free charts for the admin dashboard.

const rupees = (paise) => "₹" + Math.round((paise || 0) / 100).toLocaleString("en-IN");
export const compactRupees = (paise) => {
  const r = (paise || 0) / 100;
  if (r >= 10000000) return `₹${(r / 10000000).toFixed(1)}Cr`;
  if (r >= 100000) return `₹${(r / 100000).toFixed(1)}L`;
  if (r >= 1000) return `₹${(r / 1000).toFixed(1)}k`;
  return `₹${Math.round(r)}`;
};
export { rupees };

// Area chart. data: [{ label, value }]. `format` turns a value into text for the tooltip.
export function AreaChart({ data, format = String, color = "#f59e0b", height = 240, dark = false }) {
  const [hover, setHover] = useState(null);
  const gid = useId().replace(/:/g, "");
  const max = Math.max(...data.map((d) => d.value), 1);
  const n = data.length;
  const x = (i) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v) => 100 - (v / max) * 88 - 4;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const area = `${line} L100,100 L0,100 Z`;
  const ticks = [0, 0.5, 1];
  const labelEvery = Math.ceil(n / 7);

  return (
    <div>
      <div className="relative" style={{ height }}>
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 flex items-center" style={{ bottom: `${t * 88 + 4}%` }}>
            <span className={`w-12 shrink-0 pr-2 text-right text-xs ${dark ? "text-stone-500" : "text-stone-500"}`}>{format(max * t, true)}</span>
            <span className={`h-px flex-1 ${dark ? "bg-white/10" : "bg-stone-100"}`} />
          </div>
        ))}
        <div className="absolute inset-y-0 right-0 left-12">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.35" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gid})`} />
            <path d={line} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          {hover !== null && (
            <>
              <span className={`absolute inset-y-0 w-px ${dark ? "bg-white/30" : "bg-stone-300"}`} style={{ left: `${x(hover)}%` }} />
              <span className="absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-amber-400 shadow" style={{ left: `${x(hover)}%`, bottom: `${100 - y(data[hover].value)}%` }} />
              <div
                className={`pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl px-3 py-2 text-xs whitespace-nowrap shadow-lg ${dark ? "bg-white text-stone-900" : "bg-stone-900 text-white"}`}
                style={{ left: `${Math.min(88, Math.max(12, x(hover)))}%` }}
              >
                <p className="opacity-60">{data[hover].label}</p>
                <p className="font-semibold">{format(data[hover].value)}</p>
              </div>
            </>
          )}
          <div className="absolute inset-0 flex" onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => (
              <div key={i} className="h-full flex-1" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} />
            ))}
          </div>
        </div>
      </div>
      <div className={`mt-2 ml-12 flex justify-between text-xs ${dark ? "text-stone-500" : "text-stone-500"}`}>
        {data.map((d, i) => (
          <span key={i} className={i % labelEvery === 0 ? "" : "invisible"}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}

// Vertical bars. data: [{ label, value }]
export function BarChart({ data, format = String, height = 220 }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const last = data.length - 1;
  return (
    <div>
      <div className="flex items-end gap-3 sm:gap-5" style={{ height }}>
        {data.map((d, i) => (
          <div key={d.label} className="group relative flex h-full flex-1 flex-col justify-end">
            <span className="mb-1.5 text-center text-xs font-medium text-stone-500 opacity-0 transition group-hover:opacity-100">{format(d.value)}</span>
            <div
              className={`w-full rounded-t-xl transition-all ${i === last ? "bg-amber-400" : "bg-stone-200 group-hover:bg-stone-300"}`}
              style={{ height: `${Math.max((d.value / max) * 85, d.value ? 3 : 1)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3 sm:gap-5">
        {data.map((d) => (
          <span key={d.label} className="flex-1 text-center text-xs text-stone-500">{d.label}</span>
        ))}
      </div>
    </div>
  );
}

// Donut with a legend. segments: [{ label, value, color }]
export function Donut({ segments, centerLabel, centerValue }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const r = 42;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row lg:flex-col xl:flex-row">
      <div className="relative size-40 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={segments.map((s) => `${s.label} ${s.value}`).join(", ")}>
          <circle cx="50" cy="50" r={r} fill="none" stroke="#f5f5f4" strokeWidth="14" />
          {total > 0 &&
            segments.map((s) => {
              const len = (s.value / total) * c;
              const el = (
                <circle key={s.label} cx="50" cy="50" r={r} fill="none" stroke={s.color} strokeWidth="14" strokeDasharray={`${Math.max(len - 1.5, 0)} ${c}`} strokeDashoffset={-offset} />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-display text-4xl leading-none text-stone-900">{centerValue ?? total}</p>
            <p className="mt-1 text-xs text-stone-500">{centerLabel}</p>
          </div>
        </div>
      </div>
      <ul className="w-full space-y-2.5">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2.5 text-sm">
            <span className="size-2.5 rounded-full" style={{ background: s.color }} />
            <span className="text-stone-600">{s.label}</span>
            <span className="ml-auto font-medium text-stone-900 tabular-nums">{s.value}</span>
            <span className="w-10 text-right text-xs text-stone-500 tabular-nums">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Ranked horizontal bars. rows: [{ label, value, note }]
export function RankBars({ rows, format = String }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-4">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-stone-100 text-xs font-semibold text-stone-500">{i + 1}</span>
              <span className="truncate font-medium text-stone-900">{r.label}</span>
            </span>
            <span className="shrink-0 text-stone-600 tabular-nums">{format(r.value)}{r.note && <span className="text-stone-500"> · {r.note}</span>}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-stone-100">
            <div className="h-2 rounded-full bg-amber-400" style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

// Half-circle gauge. value 0-100.
export function Gauge({ value, label, sub }) {
  const pct = Math.max(0, Math.min(100, value));
  const r = 80;
  const len = Math.PI * r;
  return (
    <div className="relative mx-auto w-full max-w-[260px]">
      <svg viewBox="0 0 200 112" className="w-full" role="img" aria-label={`${label}: ${pct}%`}>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#f5f5f4" strokeWidth="16" strokeLinecap="round" />
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="#f59e0b" strokeWidth="16" strokeLinecap="round" strokeDasharray={`${(pct / 100) * len} ${len}`} />
      </svg>
      <div className="absolute inset-x-0 bottom-1 text-center">
        <p className="font-display text-5xl leading-none text-stone-900">{pct}<span className="text-2xl text-stone-500">%</span></p>
        <p className="mt-1 text-xs text-stone-500">{sub}</p>
      </div>
    </div>
  );
}

// Activity grid, one square per day, oldest first, 7 rows. days: [{ label, value }]
export function Heatmap({ days }) {
  const max = Math.max(...days.map((d) => d.value), 1);
  const shade = (v) => {
    if (!v) return "bg-stone-100";
    const t = v / max;
    return t > 0.75 ? "bg-amber-500" : t > 0.5 ? "bg-amber-400" : t > 0.25 ? "bg-amber-300" : "bg-amber-200";
  };
  return (
    <div>
      <div className="grid grid-flow-col grid-rows-7 gap-1.5">
        {days.map((d, i) => (
          <span key={i} title={`${d.label}: ${d.value} ${d.value === 1 ? "booking" : "bookings"}`} className={`h-6 rounded-md sm:h-7 ${d.blank ? "opacity-0" : shade(d.value)}`} />
        ))}
      </div>
      <div className="mt-4 flex items-center justify-end gap-1.5 text-xs text-stone-500">
        Less
        {["bg-stone-100", "bg-amber-200", "bg-amber-300", "bg-amber-400", "bg-amber-500"].map((c) => <span key={c} className={`size-3 rounded-[4px] ${c}`} />)}
        More
      </div>
    </div>
  );
}

