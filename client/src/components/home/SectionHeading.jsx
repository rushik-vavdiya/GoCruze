export default function SectionHeading({ eyebrow, title, text, center = false }) {
  return (
    <div className={center ? "mx-auto max-w-xl text-center" : "max-w-xl"}>
      {eyebrow && <p className="text-xs font-medium tracking-[0.14em] text-amber-600 uppercase">{eyebrow}</p>}
      <h2 className="mt-2 font-display text-4xl leading-tight tracking-tight text-stone-900 sm:text-5xl">{title}</h2>
      {text && <p className="mt-3 text-[15px] leading-relaxed text-stone-600">{text}</p>}
    </div>
  );
}
