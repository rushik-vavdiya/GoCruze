import { Search, X } from "lucide-react";

// Search box with an icon and a clear button. `value` and `onChange(text)` work like a normal input.
export default function SearchInput({ value, onChange, placeholder = "Search", label = "Search", className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="h-11 w-full rounded-lg border border-stone-300 bg-white pr-11 pl-9 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-stone-400 hover:text-stone-900"
          aria-label="Clear search"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
