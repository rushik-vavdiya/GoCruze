// The words above a field. A label that ends with " *" shows a red star: this field must be filled.
export default function FieldLabel({ children, as: Tag = "label", className = "", ...props }) {
  const must = typeof children === "string" && children.endsWith(" *");
  return (
    <Tag className={`block text-sm font-bold text-stone-900 ${className}`} {...props}>
      {must ? <>{children.slice(0, -2)} <span className="text-red-700" aria-hidden="true">*</span><span className="sr-only"> (must be filled)</span></> : children}
    </Tag>
  );
}

// Help or error text under a field
export function FieldNote({ id, error, hint }) {
  if (!error && !hint) return null;
  return <p id={id} className={`mt-1.5 text-xs ${error ? "font-semibold text-red-700" : "text-stone-500"}`}>{error || hint}</p>;
}
