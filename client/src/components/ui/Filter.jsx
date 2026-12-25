// Drop-down that filters or sorts a list. options: [[value, label]], onChange(value).
export default function Filter({ label, value, onChange, options, className = "" }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} className={`field ${className}`} style={{ width: "auto", minWidth: "8.75rem" }}>
      {options.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
    </select>
  );
}
