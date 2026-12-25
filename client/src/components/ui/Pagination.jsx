import { ChevronLeft, ChevronRight } from "lucide-react";

// Builds the list of page buttons: 1 … 4 5 6 … 12
function pageNumbers(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);

  const numbers = new Set([1, pages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => numbers.add(n));
  if (page >= pages - 2) [pages - 3, pages - 2, pages - 1].forEach((n) => numbers.add(n));

  const sorted = [...numbers].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((n, index) => {
    if (index > 0 && n - sorted[index - 1] > 1) result.push(`gap-${n}`);
    result.push(n);
  });
  return result;
}

const button = "inline-flex size-11 items-center justify-center rounded-lg pt-0.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-30";

// Page controls: "Showing 1 to 10 of 84", rows per page and the page numbers.
// `onLimitChange(limit)` shows the rows-per-page select when it is given.
export default function Pagination({ page = 1, pages = 1, total, limit, onChange, onLimitChange, limitOptions = [10, 25, 50], className = "" }) {
  const hasTotal = typeof total === "number";
  if (!hasTotal && pages <= 1) return null;

  const size = limit || 10;
  const first = total === 0 ? 0 : (page - 1) * size + 1;
  const last = hasTotal ? Math.min(page * size, total) : 0;
  const arrow = `${button} text-stone-900 enabled:hover:bg-amber-400`;

  return (
    <nav aria-label="Pages" className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-stone-600 ${className}`}>
      {hasTotal && <span aria-live="polite">Showing <b className="text-stone-900">{first} to {last}</b> of <b className="text-stone-900">{total}</b></span>}

      {pages > 1 && (
        <div className="order-last flex items-center gap-0.5 rounded-xl bg-white p-1 sm:order-none">
          <button type="button" className={arrow} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft className="size-5" aria-hidden="true" /></button>
          {/* Phones show "2 of 9", bigger screens show the numbers */}
          <span className="px-2 font-bold text-stone-900 sm:hidden">{page} of {pages}</span>
          <div className="hidden items-center gap-0.5 sm:flex">
            {pageNumbers(page, pages).map((item) =>
              typeof item === "string" ? (
                <span key={item} className="w-6 text-center" aria-hidden="true">…</span>
              ) : (
                <button key={item} type="button" onClick={() => onChange(item)} aria-label={`Page ${item}`} aria-current={item === page ? "page" : undefined}
                  className={`${button} ${item === page ? "bg-stone-900 text-white" : "text-stone-700 hover:bg-stone-100"}`}>{item}</button>
              )
            )}
          </div>
          <button type="button" className={arrow} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight className="size-5" aria-hidden="true" /></button>
        </div>
      )}

      {onLimitChange && total > Math.min(...limitOptions) && (
        <label className="inline-flex items-center gap-2">
          Rows on a page
          <select value={size} onChange={(event) => onLimitChange(Number(event.target.value))} className="field" style={{ width: "5.2rem" }}>
            {limitOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>
      )}
    </nav>
  );
}
