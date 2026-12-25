import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

// Small building blocks shared by the admin review pages.

export function BackLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center gap-2 pr-2 text-sm font-bold text-stone-600 transition-colors hover:text-stone-900">
      <ArrowLeft className="size-5" aria-hidden="true" /> {children}
    </Link>
  );
}

// Yellow block at the top of a page about one booking or one driver. `children` sit on the right.
export function DetailHeader({ title, text, children }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-3xl bg-amber-400 p-5 text-stone-900 sm:p-7">
      <div className="min-w-0">
        <h1 className="text-[1.9rem] leading-tight sm:text-[2.6rem]">{title}</h1>
        {text && <p className="mt-1 text-base">{text}</p>}
      </div>
      {children}
    </header>
  );
}

export function Panel({ title, description, aside, children, className = "" }) {
  return (
    <section className={`min-w-0 rounded-3xl bg-white p-4 pt-5 sm:p-6 ${className}`}>
      {(title || aside) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[1.25rem] leading-tight text-stone-900">{title}</h2>
            {description && <p className="mt-1 text-xs text-stone-600">{description}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

// Label on the left, value on the right, one per line. Empty values are left out.
export function Facts({ items }) {
  return (
    <dl className="divide-y divide-stone-200">
      {items.filter(([, value]) => value).map(([label, value]) => (
        <div key={label} className="grid grid-cols-[minmax(7rem,2fr)_3fr] gap-4 py-2.5 text-sm">
          <dt className="text-stone-600">{label}</dt>
          <dd className="min-w-0 font-bold break-words text-stone-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// Money lines: words on the left, amount on the right. `strong` makes the line big (the total).
export function MoneyLine({ label, strong, className = "", children }) {
  return (
    <div className={`flex items-baseline justify-between gap-4 py-2 ${strong ? "border-t-2 border-stone-900 pt-3 text-base font-bold text-stone-900" : "text-sm text-stone-600"} ${className}`}>
      <dt>{label}</dt><dd className={`text-right tabular-nums ${strong ? "font-display text-2xl" : "font-bold text-stone-900"}`}>{children}</dd>
    </div>
  );
}

export function Initials({ name = "", className = "size-12 text-base" }) {
  const text = name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
  return <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-xl bg-stone-900 pt-0.5 font-bold text-amber-400 ${className}`}>{text}</span>;
}

// One line of a checklist: tone is "ok", "warn" or "bad"
export function Check({ tone = "ok", children }) {
  const styles = { ok: "bg-emerald-700 text-white", warn: "bg-amber-400 text-stone-900", bad: "bg-red-700 text-white" };
  const mark = { ok: "✓", warn: "!", bad: "✕" };
  return (
    <li className="flex items-center gap-3 text-sm text-stone-900">
      <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-lg text-sm font-bold ${styles[tone]}`}>{mark[tone]}</span>
      {children}
    </li>
  );
}

export const showDate = (value, opts = {}) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", ...opts }) : "—";

export const showDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

