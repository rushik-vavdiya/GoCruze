import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import Button from "../ui/Button.jsx";

// Bottom sheet that holds the filters on phones and tablets. `resultCount` is shown on the button.
export default function FilterSheet({ open, onClose, resultCount, children }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    const onKey = (event) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 animate-fade-in bg-stone-950/40 backdrop-blur-sm" onClick={onClose} />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Filters"
        className="absolute inset-x-0 bottom-0 flex max-h-[88vh] animate-pop-in flex-col rounded-t-2xl bg-white shadow-2xl outline-none"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-3">
          <h2 className="font-display text-2xl text-stone-900">Filters</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid size-11 place-items-center rounded-lg text-stone-500 hover:bg-stone-100"
            aria-label="Close filters"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        <div className="border-t border-stone-200 p-4">
          <Button size="lg" className="w-full" onClick={onClose}>
            Show {resultCount} {resultCount === 1 ? "car" : "cars"}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
