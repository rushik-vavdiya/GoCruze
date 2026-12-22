import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { MoreVertical } from "lucide-react";

// Menu of actions for one table row. `actions` is [{ label, icon, onClick, to, danger, hidden }].
export default function RowActions({ actions = [], label = "Row actions" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const visible = actions.filter((action) => !action.hidden);

  useEffect(() => {
    if (!open) return;
    const onDown = (event) => !ref.current?.contains(event.target) && setOpen(false);
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (visible.length === 0) return null;

  const itemClass = (action) =>
    `flex min-h-11 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium transition hover:bg-stone-100 ${
      action.danger ? "text-red-700 hover:bg-red-50" : "text-stone-700"
    }`;

  return (
    <div ref={ref} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className="grid size-11 place-items-center rounded-full text-stone-400 transition hover:bg-stone-900 hover:text-white"
      >
        <MoreVertical className="size-4" aria-hidden="true" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 z-30 mt-2 w-48 overflow-hidden rounded-2xl border border-stone-200/70 bg-white p-1.5 shadow-[0_20px_50px_-12px_rgba(28,25,23,0.3)]">
          {visible.map((action) => {
            const Icon = action.icon;
            const content = (
              <>
                {Icon && <Icon className="size-4" aria-hidden="true" />}
                {action.label}
              </>
            );
            return action.to ? (
              <Link key={action.label} to={action.to} role="menuitem" className={itemClass(action)} onClick={() => setOpen(false)}>
                {content}
              </Link>
            ) : (
              <button
                key={action.label}
                type="button"
                role="menuitem"
                className={itemClass(action)}
                onClick={() => {
                  setOpen(false);
                  action.onClick?.();
                }}
              >
                {content}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
