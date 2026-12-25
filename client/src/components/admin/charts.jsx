import { useId, useState } from "react";
import { Link } from "react-router-dom";

// The charts on the admin home page. Plain HTML and SVG, no library.
// Every number is also written as text, so nothing depends on colour alone.

const rupees = (paise) => "₹" + Math.round((paise || 0) / 100).toLocaleString("en-IN");
export const compactRupees = (paise) => {
  const r = (paise || 0) / 100;
  if (r >= 10000000) return `₹${(r / 10000000).toFixed(1).replace(".0", "")}Cr`;
  if (r >= 100000) return `₹${(r / 100000).toFixed(1).replace(".0", "")}L`;
  if (r >= 1000) return `₹${(r / 1000).toFixed(1).replace(".0", "")}k`;
  return `₹${Math.round(r)}`;
};
export { rupees };

// The next round number above the highest value: 1, 2, 2.5, 5 or 10 times a power of ten
function niceMax(v) {
  const power = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].find((x) => x * power >= v) * power;
}

// Area chart. data: [{ label, value }]. `format` turns a value into text for the tooltip.
export function AreaChart({ data, format = String, color = "#ffb900", height = 240, label = "Chart" }) {
  const [hover, setHover] = useState(null);
  const gid = useId().replace(/:/g, "");
  const max = niceMax(Math.max(...data.map((d) => d.value)) || 100000);
  const n = data.length;
  const x = (i) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const y = (v) => 100 - (v / max) * 88 - 4;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d.value)}`).join(" ");
  const area = `${line} L100,100 L0,100 Z`;
  const ticks = [0, 0.5, 1];
  const labelEvery = Math.ceil(n / 4);

  const best = data.reduce((a, b) => (b.value > a.value ? b : a), data[0]);
  // Arrow keys move along the line, the same as the mouse
  const onKeyDown = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setHover((i) => Math.min(n - 1, Math.max(0, (i ?? n - 1) + step)));
  };

  return (
    <div>
      <div className="relative rounded-lg focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#1b6cff]" style={{ height }} tabIndex={0} role="img" aria-label={`${label}. Highest: ${format(best.value)} on ${best.label}.`} onKeyDown={onKeyDown} onBlur={() => setHover(null)}>
        {ticks.map((t) => (
          <div key={t} className="absolute inset-x-0 flex items-center" style={{ bottom: `${t * 88 + 4}%` }}>
            <span className="w-12 shrink-0 pr-2 text-right text-xs text-stone-500">{format(max * t, true)}</span>
            <span className="h-px flex-1 bg-stone-100" />
          </div>
        ))}
        <div className="absolute inset-y-0 right-0 left-12">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.45" />
                <stop offset="100%" stopColor={color} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={area} fill={`url(#${gid})`} />
            <path d={line} fill="none" stroke="#16171b" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          {hover !== null && (
            <>
              <span className="absolute inset-y-0 w-px bg-stone-300" style={{ left: `${x(hover)}%` }} />
              <span className="absolute size-3 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-amber-400 shadow" style={{ left: `${x(hover)}%`, bottom: `${100 - y(data[hover].value)}%` }} />
              <div
                className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl px-3 py-2 text-xs whitespace-nowrap shadow-lg bg-stone-900 text-white"
                style={{ left: `${Math.min(88, Math.max(12, x(hover)))}%` }}
              >
                <p className="opacity-60">{data[hover].label}</p>
                <p className="font-semibold">{format(data[hover].value)}</p>
              </div>
            </>
          )}
          <div className="absolute inset-0 flex" onMouseLeave={() => setHover(null)}>
            {data.map((d, i) => (
              <div key={i} className="h-full flex-1" onMouseEnter={() => setHover(i)} onTouchStart={() => setHover(i)} />
            ))}
          </div>
        </div>
      </div>
      <div className="relative mt-2 mr-3 ml-12 h-5 text-xs text-stone-600">
        {data.map((d, i) => i % labelEvery === 0 && (
          <span key={i} className={`absolute whitespace-nowrap ${i ? "-translate-x-1/2" : ""}`} style={{ left: `${x(i)}%` }}>{d.label}</span>
        ))}
      </div>
    </div>
  );
}

// Upright bars. data: [{ label, value }]. `now` is the position of the column to point out (this month).
export function Columns({ data, format = String, height = 230, color = "#ffb900", now }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div>
      <ul className="flex items-end gap-1 border-b border-stone-300 sm:gap-2" style={{ height }}>
        {data.map((d) => (
          <li key={d.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end" title={`${d.label}: ${format(d.value)}`}>
            <span className="sr-only">{d.label}: </span>
            <span className={`mb-1 text-xs whitespace-nowrap tabular-nums ${d.value ? "font-bold text-stone-900" : "text-stone-400"}`}>{format(d.value)}</span>
            <span className="w-full max-w-9 rounded-t-[4px]" style={{ height: `${(d.value / max) * 86}%`, background: color }} />
          </li>
        ))}
      </ul>
      <div aria-hidden="true" className="mt-2 flex gap-1 sm:gap-2">
        {data.map((d, i) => <span key={d.label} className={`min-w-0 flex-1 text-center text-xs ${i === now ? "font-bold text-stone-900" : "text-stone-600"}`}>{d.label}</span>)}
      </div>
    </div>
  );
}

function Key({ items }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-stone-900">
      {items.map((s) => <li key={s.name} className="flex items-center gap-2"><span className="size-3.5 rounded-[4px]" style={{ background: s.color }} aria-hidden="true" /> {s.name}</li>)}
    </ul>
  );
}

// The name and number of every part of a chart, with its colour. A part with `to` is a link to its list.
export function PartList({ parts, className = "mt-3" }) {
  return (
    <ul className={`divide-y divide-stone-200 ${className}`}>
      {parts.map((p) => {
        const inside = (
          <>
            <span className="size-3.5 shrink-0 rounded-[4px]" style={{ background: p.color }} aria-hidden="true" />
            <span className="min-w-0 flex-1 text-stone-900">{p.label}</span>
            <span className="font-bold text-stone-900 tabular-nums">{p.value}</span>
          </>
        );
        const line = "flex min-h-11 items-center gap-3 text-sm";
        return <li key={p.label}>{p.to ? <Link to={p.to} className={`${line} -mx-2 rounded-lg px-2 transition-colors hover:bg-amber-50`}>{inside}</Link> : <div className={line}>{inside}</div>}</li>;
      })}
    </ul>
  );
}

const totalOf = (parts) => parts.reduce((t, p) => t + p.value, 0);

// One bar cut into parts. parts: [{ label, value, color, to }]
export function SplitBar({ parts }) {
  return (
    <div>
      <div aria-hidden="true" className="flex h-6 gap-0.5 overflow-hidden rounded-[6px] bg-stone-100">
        {parts.filter((p) => p.value > 0).map((p) => <span key={p.label} className="min-w-1.5" style={{ flex: p.value, background: p.color }} title={`${p.label}: ${p.value}`} />)}
      </div>
      <PartList parts={parts} />
    </div>
  );
}

// Ring cut into parts, with one number in the middle
export function Donut({ parts, middle, text }) {
  const total = totalOf(parts);
  const shown = parts.filter((p) => p.value > 0);
  const gap = shown.length > 1 ? 1 : 0;
  let start = 0;
  return (
    <div>
      <div className="relative mx-auto size-44">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r="41" fill="none" stroke="#f1f2f4" strokeWidth="15" />
          {shown.map((p) => {
            const share = (p.value / total) * 100;
            const from = start;
            start += share;
            return <circle key={p.label} cx="50" cy="50" r="41" fill="none" stroke={p.color} strokeWidth="15" pathLength="100" strokeDasharray={`${Math.max(share - gap, 0.6)} 100`} strokeDashoffset={-from}><title>{`${p.label}: ${p.value} (${Math.round(share)}%)`}</title></circle>;
          })}
        </svg>
        <p className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="font-display text-[2rem] leading-none text-stone-900">{middle ?? total}</span><span className="text-xs text-stone-600">{text}</span></p>
      </div>
      <PartList parts={parts} />
    </div>
  );
}

// Half circle that fills up: how much of a whole is done or taken
export function Gauge({ value, total, text, color = "#ffb900" }) {
  const percent = total ? Math.round((value / total) * 100) : 0;
  const arc = "M10,52 A42,42 0 0 1 94,52";
  return (
    <div className="relative mx-auto max-w-[17rem]" role="img" aria-label={`${percent}% ${text}`}>
      <svg viewBox="0 0 104 60" className="w-full" aria-hidden="true">
        <path d={arc} fill="none" stroke="#e8eaee" strokeWidth="13" strokeLinecap="round" />
        {percent > 0 && <path d={arc} fill="none" stroke={color} strokeWidth="13" strokeLinecap="round" pathLength="100" strokeDasharray={`${percent} 100`} />}
      </svg>
      <p aria-hidden="true" className="absolute inset-x-0 bottom-0 text-center"><span className="block font-display text-[2.1rem] leading-none text-stone-900">{percent}%</span><span className="text-xs text-stone-600">{text}</span></p>
    </div>
  );
}

// One small picture for every car or person, coloured by its group. With very many, one picture stands for several.
export function Pictures({ parts, icon: Icon, one }) {
  const each = Math.max(1, Math.ceil(totalOf(parts) / 60));
  return (
    <div>
      <ul aria-hidden="true" className="flex flex-wrap gap-1.5">
        {parts.flatMap((p) => Array.from({ length: Math.ceil(p.value / each) }, (_, i) => (
          <li key={p.label + i} title={p.label} className="grid size-9 place-items-center rounded-lg" style={{ background: p.color, color: p.dark ? "#16171b" : "#fff" }}><Icon className="size-5" /></li>
        )))}
      </ul>
      {each > 1 && <p className="mt-2 text-xs text-stone-600">One picture is {each} {one}.</p>}
      <PartList parts={parts} />
    </div>
  );
}

// Two numbers a day around one line: the first goes up, the second goes down
export function UpDown({ data, up, down }) {
  const max = Math.max(...data.flatMap((d) => [d.up, d.down]), 1);
  const bar = (v) => ({ height: `${(v / max) * 74}%` });
  const num = (v) => `text-xs tabular-nums ${v ? "font-bold text-stone-900" : "text-stone-400"}`;
  return (
    <div>
      <Key items={[up, down]} />
      <ul className="flex gap-1 sm:gap-2">
        {data.map((d, i) => (
          <li key={d.label} className="min-w-0 flex-1 text-center" title={`${d.label}: ${up.name} ${d.up}, ${down.name} ${d.down}`}>
            <div className="flex h-20 flex-col items-center justify-end"><span className="sr-only">{up.name} </span><span className={num(d.up)}>{d.up}</span><span className="w-full max-w-6 rounded-t-[4px]" style={{ ...bar(d.up), background: up.color }} /></div>
            <p className={`my-0.5 flex h-10 items-center justify-center border-y border-stone-200 text-xs leading-tight ${i === 0 ? "font-bold text-stone-900" : "text-stone-600"}`}>{d.label}</p>
            <div className="flex h-20 flex-col items-center"><span className="w-full max-w-6 rounded-b-[4px]" style={{ ...bar(d.down), background: down.color }} /><span className="sr-only">{down.name} </span><span className={num(d.down)}>{d.down}</span></div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Table of coloured squares: the darker the square, the higher the number. rows: [{ label, values }]
const heat = ["#f1f2f4", "#ffeebb", "#ffd766", "#ffb900", "#d18f00"];
export function HeatMap({ rows, columns }) {
  const max = Math.max(...rows.flatMap((r) => r.values), 1);
  return (
    <table className="w-full table-fixed border-separate border-spacing-[3px] text-center text-xs">
      <thead><tr><td className="w-10" />{columns.map((c) => <th key={c} scope="col" className="pb-1 font-normal text-stone-600">{c}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row" className="text-left font-normal text-stone-600">{r.label}</th>
            {r.values.map((v, i) => <td key={i} title={`${r.label}, ${columns[i]}: ${v}`} className={`h-7 rounded-[5px] tabular-nums ${v ? "font-bold text-stone-900" : "text-stone-500"}`} style={{ background: heat[v ? Math.max(1, Math.ceil((v / max) * 4)) : 0] }}>{v}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Splits a box into tiles whose size matches their number, as square as possible
function tilesOf(items, w, h) {
  const total = items.reduce((t, x) => t + x.value, 0);
  let rest = items.map((x) => ({ ...x, area: (x.value / total) * w * h }));
  let [x, y, width, height] = [0, 0, w, h];
  const out = [];
  const worst = (row, side) => { const sum = row.reduce((t, r) => t + r.area, 0); return Math.max(...row.map((r) => Math.max((side * side * r.area) / (sum * sum), (sum * sum) / (side * side * r.area)))); };
  while (rest.length) {
    const side = Math.min(width, height);
    let n = 1;
    while (n < rest.length && worst(rest.slice(0, n + 1), side) <= worst(rest.slice(0, n), side)) n += 1;
    const row = rest.slice(0, n);
    const deep = row.reduce((t, r) => t + r.area, 0) / side;
    let at = 0;
    row.forEach((r) => {
      const long = r.area / deep;
      out.push(width >= height ? { ...r, x, y: y + at, w: deep, h: long } : { ...r, x: x + at, y, w: long, h: deep });
      at += long;
    });
    if (width >= height) { x += deep; width -= deep; } else { y += deep; height -= deep; }
    rest = rest.slice(n);
  }
  return out;
}

// Tiles: the bigger the tile, the more of that kind. Names that do not fit are written below.
export function TreeMap({ items }) {
  const tiles = tilesOf(items, 360, 240);
  const small = tiles.filter((t) => t.w < 84 || t.h < 46);
  return (
    <div>
      <ul className="relative h-60">
        {tiles.map((t) => (
          <li key={t.label} title={`${t.label}: ${t.value}`} className="absolute p-px" style={{ left: `${t.x / 3.6}%`, top: `${t.y / 2.4}%`, width: `${t.w / 3.6}%`, height: `${t.h / 2.4}%` }}>
            <div className={`flex size-full flex-col overflow-hidden rounded-lg bg-amber-300 text-stone-900 ${small.includes(t) ? "items-center justify-center" : "justify-between p-2.5"}`}>
              <span className="font-display text-xl leading-none">{t.value}</span>
              <span className={small.includes(t) ? "sr-only" : "line-clamp-2 text-xs leading-tight font-bold"}>{t.label}</span>
            </div>
          </li>
        ))}
      </ul>
      {small.length > 0 && <p aria-hidden="true" className="mt-2 text-xs text-stone-600">Small tiles: {small.map((t) => `${t.label} ${t.value}`).join(", ")}</p>}
    </div>
  );
}

// A thin line with a big dot that holds the number. rows: [{ label, value }]
export function DotRows({ rows }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <p className="truncate text-sm text-stone-900">{r.label}</p>
          <div className="mr-9 flex h-9 items-center">
            <span aria-hidden="true" className="h-0.5 bg-stone-900" style={{ width: `${(r.value / max) * 100}%` }} />
            <span className="-mr-9 grid h-9 min-w-9 shrink-0 place-items-center rounded-full bg-stone-900 px-1.5 pt-0.5 text-sm font-bold text-amber-400 tabular-nums">{r.value}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

// Names with a bar each, longest first. rows: [{ label, value, text, note, media }]
export function BarRows({ rows, color = "#ffb900", empty = "Nothing here yet." }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  if (rows.length === 0) return <p className="text-sm text-stone-600">{empty}</p>;
  return (
    <ul className="space-y-4">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center gap-4">
          {r.media}
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-bold text-stone-900">{r.label}</span>
              <span className="shrink-0 text-stone-900 tabular-nums">{r.text ?? r.value}</span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-3 rounded-r-[4px] bg-stone-100"><div className="h-full rounded-r-[4px]" style={{ width: `${(r.value / max) * 100}%`, background: color }} /></div>
            {r.note && <p className="mt-1 text-xs text-stone-600">{r.note}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
