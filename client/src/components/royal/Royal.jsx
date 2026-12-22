// Shared "royal" look for the wedding pages: deep maroon, gold lines, ivory sheets.
export const royal = {
  maroon: "bg-stone-900",
  gold: "text-amber-400",
};

// A thin gold line with a diamond in the middle.
export function Ornament({ className = "" }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-amber-400 ${className}`} aria-hidden="true">
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-amber-400" />
      <span className="size-2 rotate-45 border border-amber-400" />
      <span className="size-1.5 rotate-45 bg-amber-400" />
      <span className="size-2 rotate-45 border border-amber-400" />
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-amber-400" />
    </div>
  );
}

export function RoyalHero({ eyebrow, title, accent, text, image, srcSet, credit, gallery, children }) {
  return (
    <section className="relative isolate overflow-hidden bg-stone-950 text-white">
      {image && (
        // The photo fills the right side at full brightness and fades into the dark on the left, so the text stays readable.
        <div className="absolute inset-0 -z-20 lg:left-auto lg:w-[72%] lg:[mask-image:linear-gradient(to_right,transparent,#000_26%)]">
          <img src={image} srcSet={srcSet} sizes="(min-width: 1024px) 72vw, 100vw" alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-center brightness-[1.35] contrast-[1.05] saturate-[1.1]" />
        </div>
      )}
      {image && <div className="absolute inset-0 -z-10 bg-stone-950/45 lg:hidden" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950/50 via-transparent to-transparent" />
      {gallery && <div className="absolute -top-32 -right-32 -z-10 size-[34rem] rounded-full bg-amber-500/15 blur-[130px]" />}
      <div className={`mx-auto max-w-[1700px] px-5 sm:px-8 ${gallery ? "grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.05fr] lg:gap-14" : "flex min-h-[34rem] flex-col justify-center py-24 sm:py-32 lg:min-h-[40rem]"}`}>
        <div>
        <p className="inline-flex items-center gap-3 text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">
          <span className="h-px w-10 bg-amber-400" aria-hidden="true" /> {eyebrow}
        </p>
        <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
          {title} <span className="italic text-amber-400">{accent}</span>
        </h1>
        <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">{text}</p>
        <div className="mt-9 flex flex-wrap gap-3">{children}</div>
        </div>
        {gallery && (
          <ul className="grid grid-cols-2 gap-3 sm:gap-4">
            {gallery.map((g, i) => (
              <li key={g.label} className={`relative aspect-[4/3] overflow-hidden rounded-3xl bg-stone-800 ring-1 ring-white/10 ${i % 2 ? "lg:translate-y-6" : ""}`}>
                {g.src ? <img src={g.src} alt={g.label} decoding="async" className="h-full w-full object-cover" /> : <div className="size-full animate-pulse bg-stone-800" />}
                <span className="absolute bottom-2 left-2 rounded-full bg-stone-950/75 px-3 py-1 text-xs font-medium text-white backdrop-blur">{g.label}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
      {credit}
    </section>
  );
}

export const GoldButton = ({ className = "", ...props }) => (
  <a className={`inline-flex min-h-12 items-center gap-2 rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-7 text-sm font-semibold text-stone-900 shadow-lg shadow-black/30 transition hover:brightness-110 ${className}`} {...props} />
);

export const GhostButton = ({ className = "", ...props }) => (
  <a className={`inline-flex min-h-12 items-center rounded-full border border-amber-400/60 px-7 text-sm font-medium text-white transition hover:bg-amber-400/10 ${className}`} {...props} />
);

export function SectionTitle({ eyebrow, title, text, dark }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-semibold tracking-[0.18em] text-amber-700 uppercase">{eyebrow}</p>
      <h2 className={`mt-3 font-display text-4xl sm:text-5xl ${dark ? "text-white" : "text-stone-900"}`}>{title}</h2>
      <Ornament className="mt-5" />
      {text && <p className={`mt-5 text-[15px] leading-relaxed ${dark ? "text-stone-300" : "text-stone-600"}`}>{text}</p>}
    </div>
  );
}

// Terms: key facts as tiles, then conditions as a clean list and rules as open-and-close rows.
export function TermsSection({ highlights = [], conditions, rules, note }) {
  return (
    <section id="rules" className="scroll-mt-20 bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <SectionTitle eyebrow="Please read" title="Conditions & rules" text="The important points first. Open any rule to read the details." />

        {highlights.length > 0 && (
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {highlights.map(({ icon: Icon, value, label }) => (
              <li key={label} className="rounded-3xl bg-stone-950 p-6 text-white">
                <span className="grid size-11 place-items-center rounded-2xl bg-amber-400 text-stone-900"><Icon className="size-5" aria-hidden="true" /></span>
                <p className="mt-5 font-display text-3xl text-amber-400">{value}</p>
                <p className="mt-1 text-sm text-stone-300">{label}</p>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-14 grid gap-12 lg:grid-cols-[1fr_1fr] lg:gap-16">
          <div>
            <h3 className="font-display text-3xl text-stone-900">Conditions</h3>
            <ol className="mt-5 divide-y divide-stone-200 border-y border-stone-200">
              {conditions.map((c, i) => (
                <li key={c} className="flex gap-4 py-4 text-[15px] leading-relaxed text-stone-700">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-100 text-xs font-semibold text-amber-800">{i + 1}</span>
                  <span>{c}</span>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h3 className="font-display text-3xl text-stone-900">Rules</h3>
            <div className="mt-5 space-y-3">
              {rules.map((r) => (
                <details key={r.title} className="group rounded-2xl bg-stone-100 open:bg-amber-50 open:ring-1 open:ring-amber-200">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 text-[15px] font-semibold text-stone-900 [&::-webkit-details-marker]:hidden">
                    {r.title}
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-lg leading-none text-stone-700 transition group-open:rotate-45 group-open:bg-amber-400" aria-hidden="true">+</span>
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-stone-600">{r.text}</p>
                </details>
              ))}
            </div>
            {note && <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-stone-700">{note}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Steps({ steps }) {
  return (
    <section className="bg-stone-900 py-16 text-white sm:py-24">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <SectionTitle eyebrow="Simple" title="How it works" dark />
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, text], i) => (
            <li key={title} className="rounded-3xl border border-amber-400/30 bg-white/5 p-7 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full border border-amber-400 font-display text-xl text-amber-400">{i + 1}</span>
              <p className="mt-5 font-display text-xl">{title}</p>
              <p className="mt-2 text-sm leading-relaxed text-stone-300">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// Booking form shell: ivory sheet with a gold border, and a maroon summary card beside it.
export function BookingLayout({ id = "book", children, summary }) {
  return (
    <section id={id} className="scroll-mt-24 bg-stone-100 py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-6 px-5 sm:px-8 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-[2rem] border border-amber-400/50 bg-white p-6 shadow-[0_30px_70px_-40px_rgba(28,25,23,0.5)] sm:p-10">{children}</div>
        {summary && <aside className="h-fit rounded-[2rem] bg-stone-900 p-7 text-white ring-1 ring-amber-400/40 lg:sticky lg:top-24">{summary}</aside>}
      </div>
    </section>
  );
}
