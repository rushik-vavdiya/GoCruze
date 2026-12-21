const styles = {
  available: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  maintenance: "bg-amber-50 text-amber-800 ring-amber-600/20",
  unavailable: "bg-stone-100 text-stone-600 ring-stone-500/20",
  retired: "bg-red-50 text-red-700 ring-red-600/20",
  pending: "bg-amber-50 text-amber-800 ring-amber-600/20",
  verified: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rejected: "bg-red-50 text-red-700 ring-red-600/20",
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  cancelled: "bg-stone-100 text-stone-600 ring-stone-500/20",
  completed: "bg-sky-50 text-sky-700 ring-sky-600/20",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  published: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  hidden: "bg-stone-100 text-stone-600 ring-stone-500/20",
};

export default function StatusBadge({ status }) {
  const style = styles[status] || styles.unavailable;

  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${style}`}>
      {status}
    </span>
  );
}
