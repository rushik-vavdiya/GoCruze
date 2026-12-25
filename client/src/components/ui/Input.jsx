import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import FieldLabel, { FieldNote } from "./FieldLabel.jsx";

// Text input with label, hint and error message.
// `right` puts something inside the input on the right (e.g. the show-password button).
export default function Input({ label, error, hint, right, labelAside, className = "", ...props }) {
  const id = useId();
  return (
    <div className={className}>
      {label && (
        <div className="mb-1.5 flex items-baseline justify-between">
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          {labelAside}
        </div>
      )}
      <div className="relative">
        <input id={id} aria-invalid={!!error} aria-describedby={error || hint ? `${id}-note` : undefined} className={`field ${right ? "pr-12" : ""} ${error ? "wrong" : ""}`} {...props} />
        {right && <div className="absolute inset-y-0 right-0 flex items-center pr-2">{right}</div>}
      </div>
      <FieldNote id={`${id}-note`} error={error} hint={hint} />
    </div>
  );
}

// Password input with a show / hide button
export function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <Input
      type={show ? "text" : "password"}
      right={
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="rounded p-1.5 text-stone-400 transition hover:text-stone-700"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      }
      {...props}
    />
  );
}
