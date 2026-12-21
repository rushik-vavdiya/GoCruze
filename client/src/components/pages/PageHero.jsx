// Dark banner at the top of About, Contact and FAQ.
export default function PageHero({ eyebrow, title, text }) {
  return (
    <section className="bg-stone-900 text-white">
      <div className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8 sm:py-20">
        <p className="text-xs font-medium tracking-[0.14em] text-amber-400 uppercase">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">{title}</h1>
        {text && <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-stone-300">{text}</p>}
      </div>
    </section>
  );
}
