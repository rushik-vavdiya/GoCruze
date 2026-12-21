import { useId } from "react";

export default function Select({ label, error, hint, options, placeholder, className = "", ...props }) {
  const id = useId();

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-stone-700">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`block h-11 w-full rounded-lg border bg-white px-3 text-sm text-stone-900 outline-none transition
          focus:ring-[3px] ${
            error
              ? "border-red-600 focus:ring-red-600/15"
              : "border-stone-300 hover:border-stone-400 focus:border-stone-900 focus:ring-stone-900/10"
          }`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {(error || hint) && <p className={`mt-1.5 text-xs ${error ? "text-red-700" : "text-stone-500"}`}>{error || hint}</p>}
    </div>
  );
}
