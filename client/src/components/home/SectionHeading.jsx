export default function SectionHeading({ eyebrow, title, text, center = false }) {
  return (
    <div className={center ? "mx-auto max-w-xl text-center" : "max-w-xl"}>
      {eyebrow && (
        <p className={`inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-amber-600 uppercase ${center ? "justify-center" : ""}`}>
          <span className="h-px w-8 bg-amber-500" aria-hidden="true" /> {eyebrow}
        </p>
      )}
      <h2 className="mt-2 font-display text-4xl leading-tight tracking-tight text-stone-900 sm:text-5xl">{title}</h2>
      {text && <p className="mt-3 text-[15px] leading-relaxed text-stone-600">{text}</p>}
    </div>
  );
}
