// A small yellow number: so many things wait for you. On the selected (yellow) menu row it turns dark. Shows nothing when there are none.
export default function CountBadge({ n, className = "" }) {
  if (!(n > 0)) return null;
  return <span className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-md bg-amber-400 px-1.5 pt-px text-[11px] leading-none font-bold text-stone-900 tabular-nums [[aria-current=page]_&]:bg-stone-900 [[aria-current=page]_&]:text-amber-400 ${className}`}>{n > 99 ? "99+" : n}<span className="sr-only"> waiting</span></span>;
}
