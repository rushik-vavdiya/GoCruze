import { Arrow } from "./ui.jsx";

// Page buttons below a list: back, 1 2 3, next. Hidden when everything fits on one page.
export default function Pager({ page, pages, text, onChange }) {
  if (pages <= 1) return null;
  // At most five numbers, around the open page
  const first = Math.max(1, Math.min(page - 2, pages - 4)), numbers = Array.from({ length: Math.min(5, pages) }, (_, i) => first + i);
  return (
    <nav className="pager" aria-label="Pages">
      <span className="hint" aria-live="polite">{text}</span>
      <div>
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}><Arrow back /></button>
        {numbers.map((n) => <button type="button" key={n} aria-label={`Page ${n}`} aria-current={n === page ? "page" : undefined} onClick={() => onChange(n)}>{n}</button>)}
        <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)}><Arrow /></button>
      </div>
    </nav>
  );
}
