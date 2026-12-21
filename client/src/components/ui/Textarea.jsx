import { useId } from "react";

// Multi-line text field with a label, hint and error message. `rows` sets the height.
export default function Textarea({ label, error, hint, rows = 4, className = "", id: givenId, ...props }) {
  const autoId = useId();
  const id = givenId || autoId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-stone-700">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        aria-invalid={!!error}
        aria-describedby={error || hint ? `${id}-note` : undefined}
        className={`block w-full rounded-lg border bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition
          placeholder:text-stone-400 focus:ring-[3px] disabled:bg-stone-100 disabled:text-stone-500 ${
            error
              ? "border-red-600 focus:ring-red-600/15"
              : "border-stone-300 hover:border-stone-400 focus:border-stone-900 focus:ring-stone-900/10"
          }`}
        {...props}
      />
      {(error || hint) && (
        <p id={`${id}-note`} className={`mt-1.5 text-xs ${error ? "text-red-700" : "text-stone-500"}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
