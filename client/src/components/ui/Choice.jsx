import { useId } from "react";
import FieldLabel, { FieldNote } from "./FieldLabel.jsx";

// Pick one of a few options, all visible at once. options: [{ value, label, text? }], onChange(value).
// Options with `text` become bigger boxes that explain themselves.
export default function Choice({ label, options, value, onChange, error, hint, className = "" }) {
  const name = useId();
  const boxes = options.some((o) => o.text);
  return (
    <fieldset className={className} aria-describedby={error || hint ? `${name}-note` : undefined}>
      {label && <FieldLabel as="legend" className="mb-1.5">{label}</FieldLabel>}
      <div className={boxes ? "grid gap-2.5 sm:grid-cols-2" : "flex flex-wrap gap-2"}>
        {options.map((o) => (
          <label key={o.value} className={`relative flex min-h-12 cursor-pointer gap-3 rounded-xl border-2 px-4 transition has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#1b6cff] ${boxes ? "items-start py-3" : "items-center"} ${o.value === value ? "border-stone-900 bg-amber-400 text-stone-900" : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"}`}>
            <input type="radio" name={name} value={o.value} checked={o.value === value} onChange={() => onChange(o.value)} className="absolute size-px opacity-0" />
            <span>
              <span className="block pt-0.5 text-sm leading-snug font-bold">{o.label}</span>
              {o.text && <span className={`block text-xs leading-snug ${o.value === value ? "text-stone-800" : "text-stone-500"}`}>{o.text}</span>}
            </span>
          </label>
        ))}
      </div>
      <FieldNote id={`${name}-note`} error={error} hint={hint} />
    </fieldset>
  );
}
