import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Inbox } from "lucide-react";
import Skeleton from "./Skeleton.jsx";
import EmptyState, { ErrorState } from "./EmptyState.jsx";
import RowActions from "./RowActions.jsx";

// Table built from a column list.
// columns: [{ key, label, render(row), sortable, className, hideOnMobile }]
// actions(row): list of menu actions for that row
// sort: "name" or "-name"; onSort(nextSort) is called when a sortable header is clicked
// On phones each row becomes a card.
export default function DataTable({
  columns,
  rows = [],
  rowKey = (row) => row._id || row.id,
  loading = false,
  error = "",
  onRetry,
  emptyTitle = "Nothing found",
  emptyText = "Try changing your search or filters.",
  emptyIcon = Inbox,
  sort = "",
  onSort,
  actions,
  onRowClick,
  label = "Data table",
}) {
  const sortField = sort.startsWith("-") ? sort.slice(1) : sort;
  const sortDown = sort.startsWith("-");

  function changeSort(key) {
    if (!onSort) return;
    if (sortField === key && !sortDown) onSort(`-${key}`);
    else onSort(key);
  }

  // Click anywhere on a row to open it, except on links, buttons and form fields inside it
  function rowProps(row) {
    if (!onRowClick) return {};
    return {
      onClick: (e) => {
        if (e.target.closest("a, button, select, input, textarea, label, [role=menu]")) return;
        onRowClick(row);
      },
      tabIndex: 0,
      onKeyDown: (e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onRowClick(row);
        }
      },
    };
  }

  function cell(column, row) {
    return column.render ? column.render(row) : row[column.key] ?? "—";
  }

  if (error) return <ErrorState title="Could not load this list" text={error} onRetry={onRetry} />;

  if (!loading && rows.length === 0) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} text={emptyText} />;
  }

  const skeletonRows = Array.from({ length: 5 }, (_, index) => index);

  return (
    <>
      {/* Desktop and tablet: every row is its own floating card */}
      <div className="hidden md:block">
        <div className="relative overflow-x-auto">
          <table aria-label={label} className="w-full border-separate border-spacing-y-2.5 text-left text-sm" aria-busy={loading}>
            <thead>
              <tr>
                {columns.map((column) => {
                  const active = column.sortable && sortField === column.key;
                  const Icon = !active ? ArrowUpDown : sortDown ? ArrowDown : ArrowUp;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      className={`px-5 pb-1 text-xs font-semibold tracking-[0.12em] whitespace-nowrap text-stone-500 uppercase ${column.className || ""}`}
                      aria-sort={active ? (sortDown ? "descending" : "ascending") : undefined}
                    >
                      {column.sortable && onSort ? (
                        <button
                          type="button"
                          onClick={() => changeSort(column.key)}
                          className={`inline-flex min-h-11 items-center gap-1.5 uppercase transition hover:text-stone-900 ${active ? "text-stone-900" : ""}`}
                        >
                          {column.label}
                          <Icon className={`size-3 ${active ? "text-amber-600" : "opacity-60"}`} aria-hidden="true" />
                        </button>
                      ) : (
                        column.label || <span className="sr-only">Actions</span>
                      )}
                    </th>
                  );
                })}
                {(actions || onRowClick) && (
                  <th scope="col" className="px-3 pb-1">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading
                ? skeletonRows.map((index) => (
                    <tr key={index}>
                      {columns.map((column, i) => (
                        <td key={column.key} className={`bg-white px-5 py-5 ${i === 0 ? "rounded-l-2xl" : ""} ${!actions && !onRowClick && i === columns.length - 1 ? "rounded-r-2xl" : ""}`}>
                          <Skeleton className="h-4 w-full max-w-[160px]" />
                        </td>
                      ))}
                      {(actions || onRowClick) && <td className="rounded-r-2xl bg-white px-3 py-5"><Skeleton className="ml-auto size-6" /></td>}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr
                      key={rowKey(row)}
                      {...rowProps(row)}
                      className={`group/row ${onRowClick ? "cursor-pointer focus-visible:outline-none" : ""}`}
                    >
                      {columns.map((column, i) => (
                        <td
                          key={column.key}
                          className={`bg-white px-5 py-4 align-middle transition duration-200 group-hover/row:bg-amber-50/70 group-focus-visible/row:bg-amber-50 ${i === 0 ? "rounded-l-2xl shadow-[inset_3px_0_0_transparent] group-hover/row:shadow-[inset_3px_0_0_#fbbf24]" : ""} ${!actions && !onRowClick && i === columns.length - 1 ? "rounded-r-2xl" : ""} ${column.className || ""}`}
                        >
                          {cell(column, row)}
                        </td>
                      ))}
                      {(actions || onRowClick) && (
                        <td className="rounded-r-2xl bg-white px-3 py-2 text-right transition duration-200 group-hover/row:bg-amber-50/70 group-focus-visible/row:bg-amber-50">
                          <div className="flex items-center justify-end gap-1">
                            {actions && <RowActions actions={actions(row)} />}
                            {onRowClick && <ChevronRight className="size-4 text-stone-300 transition duration-200 group-hover/row:translate-x-0.5 group-hover/row:text-amber-600" aria-hidden="true" />}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Phones: one card per row */}
      <ul className="space-y-3 md:hidden" aria-label={label}>
        {loading
          ? skeletonRows.map((index) => (
              <li key={index} className="rounded-3xl bg-white p-5">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </li>
            ))
          : rows.map((row) => (
              <li key={rowKey(row)} {...rowProps(row)} className={`rounded-3xl bg-white p-5 shadow-[0_1px_2px_rgba(28,25,23,0.06)] ring-1 ring-stone-900/[0.04] ${onRowClick ? "cursor-pointer active:bg-stone-50" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 text-sm">{cell(columns[0], row)}</div>
                  {actions && <RowActions actions={actions(row)} />}
                </div>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-stone-100 pt-3 text-sm">
                  {columns.slice(1).filter((column) => !column.hideOnMobile && column.label).map((column) => (
                    <div key={column.key} className="contents">
                      <dt className="text-stone-500">{column.label}</dt>
                      <dd className="min-w-0 text-stone-800">{cell(column, row)}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
      </ul>
    </>
  );
}
