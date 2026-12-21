import { ArrowDown, ArrowUp, ArrowUpDown, Inbox } from "lucide-react";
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
  label = "Data table",
}) {
  const sortField = sort.startsWith("-") ? sort.slice(1) : sort;
  const sortDown = sort.startsWith("-");

  function changeSort(key) {
    if (!onSort) return;
    if (sortField === key && !sortDown) onSort(`-${key}`);
    else onSort(key);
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
      {/* Desktop and tablet: table */}
      <div className="hidden rounded-2xl border border-stone-200 bg-white shadow-sm md:block">
        <div className="rounded-2xl">
          <table aria-label={label} className="w-full text-left text-sm" aria-busy={loading}>
            <thead className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50 text-xs font-medium text-stone-500">
              <tr>
                {columns.map((column) => {
                  const active = column.sortable && sortField === column.key;
                  const Icon = !active ? ArrowUpDown : sortDown ? ArrowDown : ArrowUp;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      className={`bg-stone-50 px-5 py-3 font-medium whitespace-nowrap ${column.className || ""}`}
                      aria-sort={active ? (sortDown ? "descending" : "ascending") : undefined}
                    >
                      {column.sortable && onSort ? (
                        <button
                          type="button"
                          onClick={() => changeSort(column.key)}
                          className={`inline-flex min-h-8 items-center gap-1.5 hover:text-stone-900 ${active ? "text-stone-900" : ""}`}
                        >
                          {column.label}
                          <Icon className="size-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        column.label || <span className="sr-only">Actions</span>
                      )}
                    </th>
                  );
                })}
                {actions && (
                  <th scope="col" className="bg-stone-50 px-3 py-3 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {loading
                ? skeletonRows.map((index) => (
                    <tr key={index}>
                      {columns.map((column) => (
                        <td key={column.key} className="px-5 py-4">
                          <Skeleton className="h-4 w-full max-w-[160px]" />
                        </td>
                      ))}
                      {actions && <td className="px-3 py-4"><Skeleton className="ml-auto size-6" /></td>}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr key={rowKey(row)} className="transition hover:bg-stone-50/70">
                      {columns.map((column) => (
                        <td key={column.key} className={`px-5 py-3 align-middle ${column.className || ""}`}>
                          {cell(column, row)}
                        </td>
                      ))}
                      {actions && (
                        <td className="px-3 py-2 text-right">
                          <RowActions actions={actions(row)} />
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
              <li key={index} className="rounded-2xl border border-stone-200 bg-white p-4">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </li>
            ))
          : rows.map((row) => (
              <li key={rowKey(row)} className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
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
