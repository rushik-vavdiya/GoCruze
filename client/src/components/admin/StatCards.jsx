// Row of big numbers above a list. cards: [{ label, value, hot, onClick }]. `hot` = needs work now.
export default function StatCards({ cards }) {
  return (
    <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {cards.map(({ label, value, hot, onClick }) => {
        const Tag = onClick ? "button" : "div";
        return (
          <li key={label}>
            <Tag {...(onClick ? { type: "button", onClick } : {})} className={`flex size-full flex-col rounded-3xl p-4 text-left sm:p-5 ${hot ? "bg-amber-400" : "bg-white"} ${onClick ? "transition-colors hover:bg-amber-100" : ""}`}>
              <span className="block font-display text-[clamp(1.2rem,6.2vw,1.7rem)] leading-tight whitespace-nowrap text-stone-900 tabular-nums sm:text-[2rem]">{value}</span>
              <span className={`block text-sm leading-snug ${hot ? "text-stone-900" : "text-stone-600"}`}>{label}</span>
            </Tag>
          </li>
        );
      })}
    </ul>
  );
}
