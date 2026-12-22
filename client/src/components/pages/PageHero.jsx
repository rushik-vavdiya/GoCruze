// Dark banner at the top of the account pages (documents, bookings, saved cars).
// Pass `image` for a photo that fades in from the right, and `children` for extra content under the text.
export default function PageHero({ eyebrow, title, text, image, children }) {
  return (
    <section className="relative isolate overflow-hidden bg-stone-950 text-white">
      {image && (
        <>
          <div className="absolute inset-0 -z-10 lg:left-auto lg:w-[62%] lg:[mask-image:linear-gradient(to_right,transparent,#000_45%)]">
            <img src={image} alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-[50%_60%] opacity-55 lg:opacity-100" />
          </div>
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950 via-stone-950/10 to-stone-950/50" />
          <div className="absolute -top-40 -left-40 -z-10 size-[34rem] rounded-full bg-amber-500/15 blur-[130px]" />
        </>
      )}
      <div className={`mx-auto max-w-[1700px] px-5 sm:px-8 ${image ? "py-16 sm:py-24" : "py-16 sm:py-20"}`}>
        <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-amber-400 uppercase">
          {image && <span className="h-px w-8 bg-amber-400" aria-hidden="true" />}
          {eyebrow}
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">{title}</h1>
        {text && <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-stone-300">{text}</p>}
        {children}
      </div>
    </section>
  );
}
