import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Search, Check } from "lucide-react";
import FieldLabel, { FieldNote } from "../ui/FieldLabel.jsx";

// Drop-down with a search box, for long lists such as cities.
export default function SearchSelect({ label, value, onChange, options, placeholder = "Choose", disabled, error, className = "" }) {
  const id = useId();
  const boxRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0);
  const [up, setUp] = useState(false);

  const text = search.trim().toLowerCase();
  const filtered = options.filter((option) => option.label.toLowerCase().includes(text));
  const shown = filtered.slice(0, 200);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, []);

  useEffect(() => {
    if (open) {
      setSearch("");
      const index = options.findIndex((option) => option.value === value);
      setActive(index > -1 ? index : 0);
      setTimeout(() => searchRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    // Moves only the list, never the page behind it
    const list = listRef.current, item = list?.children[active];
    if (!item) return;
    const top = item.offsetTop - list.offsetTop, bottom = top + item.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }, [active, open]);

  // The list opens upwards when there is no room for it below, for example above the Save bar
  function toggle(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const below = window.innerHeight - box.bottom - 90;
    setUp(below < 330 && box.top > 330);
    setOpen(!open);
  }

  function choose(option) {
    onChange(option.value);
    setOpen(false);
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(Math.min(active + 1, shown.length - 1));
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(Math.max(active - 1, 0));
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (shown[active]) choose(shown[active]);
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    }
  }

  return (
    <div className={`relative ${className}`} ref={boxRef}>
      {label && (
        <FieldLabel htmlFor={id} className="mb-1.5">{label}</FieldLabel>
      )}

      <div className="relative">
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={toggle}
        aria-haspopup="listbox"
        aria-invalid={!!error}
        aria-expanded={open}
        className={`field flex items-center justify-between gap-2 text-left ${error ? "wrong" : ""}`}
        style={{ display: "flex" }}
      >
        <span className={`truncate ${selected ? "text-stone-900" : "text-stone-400"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={`size-5 shrink-0 text-stone-900 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className={`absolute z-40 ${up ? "bottom-full mb-1" : "top-full mt-1"} w-full min-w-[220px] animate-fade-in overflow-hidden rounded-xl border-2 border-stone-900 bg-white shadow-[0_14px_34px_-14px_rgb(10_12_20/0.5)]`}>
          <div className="relative border-b border-stone-100">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setActive(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Type to search"
              className="h-11 w-full bg-transparent pr-3 pl-9 text-sm text-stone-900 outline-none placeholder:text-stone-400"
            />
          </div>

          <ul ref={listRef} role="listbox" className="max-h-60 overflow-y-auto py-1">
            {shown.length === 0 && <li className="px-3 py-2 text-sm text-stone-500">Nothing found</li>}
            {shown.map((option, index) => (
              <li
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(option);
                }}
                className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-sm ${
                  index === active ? "bg-amber-100 text-stone-900" : "text-stone-700"
                }`}
              >
                <span className="truncate">{option.label}</span>
                {option.value === value && <Check className="size-4 shrink-0 text-stone-900" />}
              </li>
            ))}
          </ul>

          {filtered.length > shown.length && (
            <p className="border-t border-stone-100 px-3 py-1.5 text-xs text-stone-500">Keep typing to see more</p>
          )}
        </div>
      )}
      </div>

      <FieldNote error={error} />
    </div>
  );
}
