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

const button =
  "inline-flex h-11 min-w-11 items-center sm:h-9 sm:min-w-9 justify-center rounded-full px-2 text-sm font-medium transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 disabled:cursor-not-allowed disabled:opacity-35";

// Page controls with page numbers, previous/next, rows per page and "Showing 1–10 of 84".
// `onLimitChange(limit)` shows the rows-per-page select when it is given.
export default function Pagination({ page = 1, pages = 1, total, limit, onChange, onLimitChange, limitOptions = [10, 25, 50], className = "" }) {
  const hasTotal = typeof total === "number";
  if (!hasTotal && pages <= 1) return null;

  const size = limit || 10;
  const first = total === 0 ? 0 : (page - 1) * size + 1;
  const last = hasTotal ? Math.min(page * size, total) : 0;

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-col gap-4 rounded-[2rem] bg-white px-4 py-2.5 shadow-[0_1px_2px_rgba(28,25,23,0.06)] ring-1 ring-stone-900/[0.04] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-500">
        {hasTotal && (
          <span aria-live="polite" className="inline-flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            <span>
              Showing <span className="font-semibold text-stone-900">{first}–{last}</span> of{" "}
              <span className="font-semibold text-stone-900">{total}</span>
              <span className="ml-1">results</span>
            </span>
          </span>
        )}
        {onLimitChange && (
          <label className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-stone-50 py-1 pr-1 pl-3">
            <span className="text-xs font-medium text-stone-500">Rows per page</span>
            <select
              value={size}
              onChange={(event) => onLimitChange(Number(event.target.value))}
              className="h-11 cursor-pointer sm:h-7 rounded-full border border-stone-200 bg-white px-2.5 text-sm font-semibold text-stone-900 outline-none transition hover:border-stone-300 focus:border-amber-500 focus:ring-[3px] focus:ring-amber-400/25"
              aria-label="Rows per page"
            >
              {limitOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {pages > 1 && (
        <div className="flex flex-wrap items-center gap-1 rounded-full border border-stone-200 bg-stone-50 p-1">
          <button
            type="button"
            className={`${button} gap-1 bg-white pr-3 pl-2 text-stone-700 shadow-sm ring-1 ring-stone-200 hover:text-stone-900 hover:ring-stone-300`}
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Previous</span>
          </button>

          <div className="flex items-center gap-0.5 px-0.5">
            {pageNumbers(page, pages).map((item) =>
              typeof item === "string" ? (
                <span key={item} className="grid h-11 w-6 place-items-center sm:h-9 text-stone-400" aria-hidden="true">…</span>
              ) : (
                <button
                  key={item}
                  type="button"
                  onClick={() => onChange(item)}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  className={`${button} ${
                    item === page
                      ? "bg-stone-900 text-white shadow-[0_6px_14px_-6px_rgba(28,25,23,0.7)] ring-2 ring-amber-400"
                      : "text-stone-600 hover:bg-white hover:text-stone-900 hover:shadow-sm"
                  }`}
                >
                  {item}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            className={`${button} gap-1 bg-white pr-2 pl-3 text-stone-700 shadow-sm ring-1 ring-stone-200 hover:text-stone-900 hover:ring-stone-300`}
            disabled={page >= pages}
            onClick={() => onChange(page + 1)}
            aria-label="Next page"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  );
}
