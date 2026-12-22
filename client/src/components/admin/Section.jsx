export default function Section({ title, description, children }) {
  return (
    <section className="rounded-3xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
      <div className="px-6 pt-5 pb-1">
        <h2 className="text-base font-semibold text-stone-900">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-stone-500">{description}</p>}
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

