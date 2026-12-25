import { useId } from "react";
import FieldLabel, { FieldNote } from "./FieldLabel.jsx";

// Multi-line text field with a label, hint and error message. `rows` sets the height.
export default function Textarea({ label, error, hint, rows = 4, className = "", id: givenId, ...props }) {
  const autoId = useId();
  const id = givenId || autoId;
  return (
    <div className={className}>
      {label && <FieldLabel htmlFor={id} className="mb-1.5">{label}</FieldLabel>}
      <textarea id={id} rows={rows} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined} className={`field ${error ? "wrong" : ""}`} {...props} />
      <FieldNote id={`${id}-note`} error={error} hint={hint} />
    </div>
  );
}
