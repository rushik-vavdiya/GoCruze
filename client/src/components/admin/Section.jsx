// One white block of a form with a short title. `id` lets the list next to a long form jump to it.
export default function Section({ id, title, description, children }) {
  return (
    <section id={id} className="scroll-mt-24 lg:scroll-mt-8 rounded-3xl bg-white p-4 pt-5 sm:p-7">
      <h2 className="text-[1.35rem] leading-tight text-stone-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-stone-600">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
