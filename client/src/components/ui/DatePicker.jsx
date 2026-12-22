import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parse = (s) => (s ? new Date(`${s}T00:00:00`) : null);

export const formatDay = (s) =>
  s ? parse(s).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";

// Calendar popup. value / min / rangeStart are "YYYY-MM-DD" strings.
// `trigger({ open, toggle })` renders whatever opens it, so it fits any layout.
export default function DatePicker({ value, onChange, min, rangeStart, isDisabled, trigger, align = "left" }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => parse(value) || parse(min) || new Date());
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = () => {
    if (!open) setView(parse(value) || parse(min) || new Date());
    setOpen((o) => !o);
  };

  const year = view.getFullYear();
  const month = view.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // week starts Monday
  const count = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(offset).fill(null), ...Array.from({ length: count }, (_, i) => new Date(year, month, i + 1))];

  const today = iso(new Date());
  const lowest = min && min > today ? min : min || today;
  const start = rangeStart || null;
  const canGoBack = iso(new Date(year, month, 0)) >= lowest;

  return (
    <div ref={ref} className="relative min-w-0">
      {trigger({ open, toggle })}
      {open && (
        <div
          role="dialog"
          aria-label="Choose a date"
          className={`absolute z-40 mt-2 w-[19rem] max-w-[calc(100vw-2.5rem)] animate-pop-in rounded-2xl border border-stone-200 bg-white p-4 shadow-[0_24px_48px_-16px_rgba(28,25,23,0.35)] ${align === "right" ? "right-0" : "left-0"}`}
        >
          <div className="mb-3 flex items-center justify-between">
            <button type="button" disabled={!canGoBack} onClick={() => setView(new Date(year, month - 1, 1))} aria-label="Previous month"
              className="grid size-11 place-items-center rounded-full text-stone-600 transition hover:bg-stone-100 disabled:opacity-30 disabled:hover:bg-transparent">
              <ChevronLeft className="size-4" />
            </button>
            <p className="text-sm font-semibold text-stone-900">{view.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
            <button type="button" onClick={() => setView(new Date(year, month + 1, 1))} aria-label="Next month"
              className="grid size-11 place-items-center rounded-full text-stone-600 transition hover:bg-stone-100">
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-xs font-medium text-stone-500">
            {DAYS.map((d) => <span key={d} className="py-1">{d}</span>)}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-y-0.5">
            {cells.map((d, i) => {
              if (!d) return <span key={`e${i}`} />;
              const key = iso(d);
              const disabled = key < lowest || !!isDisabled?.(key);
              const selected = key === value;
              const inRange = start && value && key > start && key < value;
              const isStart = start && key === start && value && value > start;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={disabled}
                  onClick={() => { onChange(key); setOpen(false); }}
                  className={`mx-auto grid h-11 w-full place-items-center sm:h-9 text-sm transition
                    ${selected ? "rounded-full bg-stone-900 font-medium text-white" : ""}
                    ${isStart ? "rounded-l-full bg-amber-100" : ""}
                    ${inRange ? "bg-amber-100" : ""}
                    ${!selected && !inRange && !isStart && !disabled ? "rounded-full text-stone-800 hover:bg-stone-100" : ""}
                    ${key === today && !selected && !disabled ? "font-semibold text-amber-700" : ""}
                    ${disabled ? "cursor-not-allowed text-stone-300 line-through decoration-stone-200" : ""}`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex justify-between border-t border-stone-100 pt-3 text-xs">
            <button type="button" onClick={() => { onChange(""); setOpen(false); }} className="text-stone-500 hover:text-stone-900">Clear</button>
            <button type="button" disabled={today < lowest} onClick={() => { onChange(today); setOpen(false); }} className="font-medium text-stone-900 hover:underline disabled:text-stone-300 disabled:no-underline">Today</button>
          </div>
        </div>
      )}
    </div>
  );
}
