// Plain white panel with an optional title. Used by generated pages.
export default function Card({ title, description, children, className = "" }) {
  return (
    <section className={`rounded-3xl border border-stone-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(28,25,23,0.04)] ${className}`}>
      {title && <h2 className="text-base font-semibold text-stone-900">{title}</h2>}
      {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
      {children && <div className={title || description ? "mt-5" : ""}>{children}</div>}
    </section>
  );
}

