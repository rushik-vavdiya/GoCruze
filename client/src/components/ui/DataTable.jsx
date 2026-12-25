import { ArrowDown, ArrowUp, ArrowUpDown, Inbox } from "lucide-react";
import Button from "./Button.jsx";
import Skeleton from "./Skeleton.jsx";
import EmptyState, { ErrorState } from "./EmptyState.jsx";
import RowActions from "./RowActions.jsx";

// Table built from a column list.
// columns: [{ key, label, render(row), sortable, className, hideOnMobile }]
// actions(row): list of actions for that row, see RowActions. `main: true` shows one as a button.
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

  // An action marked `main` is a visible button. The rest are in the "More" menu.
  function rowEnd(row) {
    const all = (actions?.(row) || []).filter((action) => !action.hidden);
    const main = all.find((action) => action.main);
    return { main, menu: <RowActions actions={all.filter((action) => action !== main)} /> };
  }
  const mainButton = (action, className = "") => (
    <Button size="sm" variant="secondary" to={action.to} onClick={action.onClick} className={className}>
      {action.icon && <action.icon className="size-4" aria-hidden="true" />} {action.label}
    </Button>
  );

  return (
    <>
      {/* Desktop. The buttons stay in view when the table is wider than the screen. */}
      <div className="relative hidden overflow-x-auto rounded-3xl bg-white xl:block">
        <table aria-label={label} className="w-full text-left text-sm" aria-busy={loading}>
          <thead>
            <tr className="border-b-2 border-stone-900">
              {columns.map((column) => {
                const active = column.sortable && sortField === column.key;
                const Icon = !active ? ArrowUpDown : sortDown ? ArrowDown : ArrowUp;
                return (
                  <th key={column.key} scope="col" className={`px-3 py-1.5 font-bold whitespace-nowrap text-stone-900 first:pl-5 ${column.className || ""}`} aria-sort={active ? (sortDown ? "descending" : "ascending") : undefined}>
                    {column.sortable && onSort ? (
                      <button type="button" onClick={() => changeSort(column.key)} title={`Sort by ${column.label.toLowerCase()}`} className="inline-flex min-h-11 items-center gap-1.5 hover:underline">
                        {column.label} <Icon className={`size-4 ${active ? "text-stone-900" : "text-stone-400"}`} aria-hidden="true" />
                      </button>
                    ) : column.label || <span className="sr-only">Actions</span>}
                  </th>
                );
              })}
              {actions && <th scope="col" className="px-4"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-200">
            {loading
              ? skeletonRows.map((index) => (
                  <tr key={index}>
                    {columns.map((column) => <td key={column.key} className="px-4 py-6 first:pl-5"><Skeleton className="h-4 w-full max-w-[160px]" /></td>)}
                    {actions && <td className="px-4 py-6"><Skeleton className="ml-auto size-6" /></td>}
                  </tr>
                ))
              : rows.map((row) => {
                  const { main, menu } = rowEnd(row);
                  return (
                    <tr key={rowKey(row)} {...rowProps(row)} className={`group/row transition-colors hover:bg-amber-50 ${onRowClick ? "cursor-pointer" : ""}`}>
                      {columns.map((column) => <td key={column.key} className={`px-3 py-4 align-middle first:pl-5 ${column.className || ""}`}>{cell(column, row)}</td>)}
                      {actions && <td className="sticky right-0 bg-white py-2 pr-4 pl-2 transition-colors group-hover/row:bg-amber-50"><div className="flex items-center justify-end gap-1">{main && mainButton(main)}{menu}</div></td>}
                    </tr>
                  );
                })}
          </tbody>
        </table>
      </div>

      {/* Phones and tablets: one card per row */}
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden" aria-label={label}>
        {loading
          ? skeletonRows.map((index) => (
              <li key={index} className="rounded-3xl bg-white p-5">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-2 h-4 w-2/3" />
              </li>
            ))
          : rows.map((row) => {
              const { main, menu } = rowEnd(row);
              return (
                <li key={rowKey(row)} {...rowProps(row)} className={`rounded-3xl bg-white p-4 ${onRowClick ? "cursor-pointer active:bg-amber-50" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 text-sm">{cell(columns[0], row)}</div>
                    {actions && menu}
                  </div>
                  <dl className="mt-3 divide-y divide-stone-200 border-t border-stone-200 text-sm">
                    {columns.slice(1).filter((column) => !column.hideOnMobile && column.label).map((column) => (
                      <div key={column.key} className="flex items-start justify-between gap-4 py-2.5">
                        <dt className="shrink-0 text-stone-500">{column.label}</dt>
                        <dd className="min-w-0 text-right text-stone-900">{cell(column, row)}</dd>
                      </div>
                    ))}
                  </dl>
                  {main && <div className="mt-2">{mainButton(main, "w-full")}</div>}
                </li>
              );
            })}
      </ul>
    </>
  );
}
