import { Search, X } from "lucide-react";

// Search box with an icon and a clear button. `value` and `onChange(text)` work like a normal input.
export default function SearchInput({ value, onChange, placeholder = "Search", label = "Search", className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-11 w-full rounded-full border border-stone-200 bg-white pr-11 pl-11 text-sm text-stone-800 shadow-[0_1px_2px_rgba(28,25,23,0.04)] outline-none transition hover:border-stone-300 focus:border-amber-400 focus:ring-[4px] focus:ring-amber-400/20 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded-full text-stone-400 hover:text-stone-900"
          aria-label="Clear search"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
