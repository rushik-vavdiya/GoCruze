export default function Section({ title, description, children }) {
  return (
    <section className="rounded-lg border border-stone-200 bg-white">
      <div className="border-b border-stone-100 px-5 py-4">
        <h2 className="text-[15px] font-semibold text-stone-900">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-stone-500">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}
