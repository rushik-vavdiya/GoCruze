import { useId } from "react";
import FieldLabel, { FieldNote } from "./FieldLabel.jsx";

// Drop-down list. options: [{ value, label }]
export default function Select({ label, error, hint, options, placeholder, className = "", ...props }) {
  const id = useId();
  return (
    <div className={className}>
      {label && <FieldLabel htmlFor={id} className="mb-1.5">{label}</FieldLabel>}
      <select id={id} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined} className={`field ${error ? "wrong" : ""}`} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      <FieldNote id={`${id}-note`} error={error} hint={hint} />
    </div>
  );
}
