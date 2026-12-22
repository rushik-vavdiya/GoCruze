import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

// Small building blocks shared by the admin review pages.

export function BackLink({ to, children }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone-500 transition hover:text-stone-900">
      <ArrowLeft className="size-4" aria-hidden="true" /> {children}
    </Link>
  );
}

export function Panel({ title, description, aside, children, className = "" }) {
  return (
    <section className={`rounded-3xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] ${className}`}>
      {(title || aside) && (
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-4">
          <div>
            <h2 className="text-[15px] font-semibold text-stone-900">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-stone-500">{description}</p>}
          </div>
          {aside}
        </div>
      )}
      <div className="p-6">{children}</div>
    </section>
  );
}

// Label above value, laid out in a grid
export function Facts({ items, columns = "sm:grid-cols-2" }) {
  return (
    <dl className={`grid gap-x-8 gap-y-5 ${columns}`}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-medium tracking-wider text-stone-500 uppercase">{label}</dt>
          <dd className="mt-1 text-[15px] font-medium break-words text-stone-900">{value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Initials({ name = "", className = "size-14 text-lg", amber = false }) {
  const text = name.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase() || "?";
  return <span className={`grid shrink-0 place-items-center rounded-full font-semibold ${amber ? "bg-amber-400 text-stone-900" : "bg-stone-900 text-amber-400"} ${className}`}>{text}</span>;
}

// One line of a checklist: tone is "ok", "warn" or "bad"
export function Check({ tone = "ok", children }) {
  const styles = { ok: "bg-emerald-100 text-emerald-700", warn: "bg-amber-100 text-amber-700", bad: "bg-red-100 text-red-700" };
  const mark = { ok: "✓", warn: "!", bad: "✕" };
  return (
    <li className="flex items-center gap-3 text-sm text-stone-700">
      <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold ${styles[tone]}`}>{mark[tone]}</span>
      {children}
    </li>
  );
}

export const showDate = (value, opts = {}) =>
  value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", ...opts }) : "—";

export const showDateTime = (value) =>
  value ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

