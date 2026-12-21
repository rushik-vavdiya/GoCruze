const map = {
  available: { label: "Available", style: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  not_available: { label: "Not available", style: "bg-stone-100 text-stone-600 ring-stone-500/20" },
  in_service: { label: "In service", style: "bg-amber-50 text-amber-800 ring-amber-600/20" },
};

export default function AvailabilityBadge({ value = "available", className = "" }) {
  const { label, style } = map[value] || map.not_available;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${style} ${className}`}>
      <span className="size-1.5 rounded-full bg-current" /> {label}
    </span>
  );
}
