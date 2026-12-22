import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Search, Check } from "lucide-react";

export default function SearchSelect({ label, value, onChange, options, placeholder = "Choose", disabled, error, className = "" }) {
  const id = useId();
  const boxRef = useRef(null);
  const searchRef = useRef(null);
  const listRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0);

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
    const item = listRef.current?.children[active];
    item?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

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
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-stone-700">
          {label}
        </label>
      )}

      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-md border bg-white px-3 text-left text-sm outline-none transition
          focus:ring-[3px] disabled:cursor-not-allowed disabled:bg-stone-100 ${
            error
              ? "border-red-600 focus:ring-red-600/15"
              : "border-stone-300 hover:border-stone-400 focus:border-stone-900 focus:ring-stone-900/10"
          }`}
      >
        <span className={`truncate ${selected ? "text-stone-900" : "text-stone-400"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={`size-4 shrink-0 text-stone-400 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute z-20 mt-1 w-full min-w-[220px] animate-fade-in overflow-hidden rounded-md border border-stone-200 bg-white shadow-[0_12px_32px_-12px_rgba(28,25,23,0.25)]">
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
                className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm ${
                  index === active ? "bg-stone-100 text-stone-900" : "text-stone-700"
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

      {error && <p className="mt-1.5 text-xs text-red-700">{error}</p>}
    </div>
  );
}
