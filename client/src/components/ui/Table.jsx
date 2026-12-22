// Table wrapper that scrolls sideways on small screens. `label` describes the table for screen readers.
export default function Table({ children, label, minWidth = "min-w-[720px]", className = "" }) {
  return (
    <div className={`overflow-hidden rounded-3xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] ${className}`}>
      <div className="relative overflow-x-auto">
        <table aria-label={label} className={`w-full ${minWidth} text-left text-sm`}>
          {children}
        </table>
      </div>
    </div>
  );
}

// Header row. `columns` is a list of labels; an empty label is hidden from view but read by screen readers.
export function TableHead({ columns }) {
  return (
    <thead className="border-b border-stone-200 bg-stone-50 text-xs font-semibold tracking-wider text-stone-500 uppercase">
      <tr>
        {columns.map((column, index) => (
          <th key={index} scope="col" className="px-5 py-3 font-medium">
            {column || <span className="sr-only">Actions</span>}
          </th>
        ))}
      </tr>
    </thead>
  );
}

export function TableBody({ children }) {
  return <tbody className="divide-y divide-stone-100">{children}</tbody>;
}

export function TableRow({ children, className = "" }) {
  return <tr className={`transition hover:bg-stone-50/70 ${className}`}>{children}</tr>;
}

export function TableCell({ children, className = "" }) {
  return <td className={`px-5 py-3 align-middle ${className}`}>{children}</td>;
}
