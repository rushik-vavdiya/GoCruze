import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { MoreVertical } from "lucide-react";

const WIDTH = 224;

// "More" menu for one table row. `actions` is [{ label, icon, onClick, to, danger, hidden }].
// The menu is drawn on top of the page, so a table edge never cuts it off.
export default function RowActions({ actions = [], label = "More actions" }) {
  const [spot, setSpot] = useState(null); // where the open menu sits, null = closed
  const button = useRef(null);
  const menu = useRef(null);
  const visible = actions.filter((action) => !action.hidden);
  const open = Boolean(spot);

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector("a, button")?.focus({ preventScroll: true });
    const close = () => setSpot(null);
    const onDown = (e) => { if (!menu.current?.contains(e.target) && !button.current?.contains(e.target)) close(); };
    const onKey = (e) => {
      if (e.key === "Escape") { close(); button.current?.focus(); }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const items = [...menu.current.querySelectorAll("a, button")];
      const at = items.indexOf(document.activeElement);
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  if (visible.length === 0) return null;

  function toggle() {
    if (open) return setSpot(null);
    const r = button.current.getBoundingClientRect();
    const height = visible.length * 48 + 16;
    const top = r.bottom + 6 + height > window.innerHeight ? Math.max(8, r.top - height - 6) : r.bottom + 6;
    setSpot({ top, left: Math.max(8, Math.min(r.right - WIDTH, window.innerWidth - WIDTH - 8)) });
  }

  return (
    <>
      <button ref={button} type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label={label} title={label}
        className={`grid size-11 shrink-0 place-items-center rounded-lg transition-colors ${open ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-200/70 hover:text-stone-900"}`}>
        <MoreVertical className="size-5" aria-hidden="true" />
      </button>

      {open && createPortal(
        <div ref={menu} role="menu" style={{ ...spot, width: WIDTH }} className="fixed z-50 rounded-2xl border border-stone-200 bg-white p-1.5 shadow-[0_14px_34px_-14px_rgb(10_12_20/0.5)]">
          {visible.map((action) => {
            const Icon = action.icon;
            const look = `flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-semibold transition-colors ${action.danger ? "text-red-700 hover:bg-red-50" : "text-stone-800 hover:bg-amber-100"}`;
            const inside = <>{Icon && <Icon className="size-5 shrink-0" aria-hidden="true" />}{action.label}</>;
            return action.to
              ? <Link key={action.label} to={action.to} role="menuitem" className={look} onClick={() => setSpot(null)}>{inside}</Link>
              : <button key={action.label} type="button" role="menuitem" className={look} onClick={() => { setSpot(null); action.onClick?.(); }}>{inside}</button>;
          })}
        </div>,
        document.body
      )}
    </>
  );
}
