import { Search, X } from "lucide-react";

// Search box with an icon and a clear button. `value` and `onChange(text)` work like a normal input.
export default function SearchInput({ value, onChange, placeholder = "Search", label = "Search", className = "" }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-stone-900" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        className="field text-ellipsis [&::-webkit-search-cancel-button]:hidden"
        style={{ paddingLeft: "2.9rem", paddingRight: "3rem" }}
      />
      {value && (
        <button type="button" onClick={() => onChange("")} className="absolute top-1/2 right-0.5 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-stone-500 hover:text-stone-900" aria-label="Clear search">
          <X className="size-5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
