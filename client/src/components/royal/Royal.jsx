// Shared "royal" look for the wedding pages: deep maroon, gold lines, ivory sheets.
export const royal = {
  maroon: "bg-[#2a0b13]",
  gold: "text-[#d9b25c]",
};

// A thin gold line with a diamond in the middle.
export function Ornament({ className = "" }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-[#d9b25c] ${className}`} aria-hidden="true">
      <span className="h-px w-16 bg-gradient-to-r from-transparent to-[#d9b25c]" />
      <span className="size-2 rotate-45 border border-[#d9b25c]" />
      <span className="size-1.5 rotate-45 bg-[#d9b25c]" />
      <span className="size-2 rotate-45 border border-[#d9b25c]" />
      <span className="h-px w-16 bg-gradient-to-l from-transparent to-[#d9b25c]" />
    </div>
  );
}

export function RoyalHero({ eyebrow, title, accent, text, image, srcSet, credit, children }) {
  return (
    <section className="relative isolate overflow-hidden bg-[#2a0b13] text-[#fbf5e9]">
      {image && <img src={image} srcSet={srcSet} sizes="100vw" alt="" fetchPriority="high" decoding="async" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-90" />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#2a0b13]/95 via-[#2a0b13]/55 to-transparent" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2a0b13]/70 via-transparent to-transparent" />
      <div className="mx-auto flex min-h-[34rem] max-w-[1700px] flex-col justify-center px-5 py-24 sm:px-8 sm:py-32">
        <p className="inline-flex items-center gap-3 text-xs font-medium tracking-[0.3em] text-[#d9b25c] uppercase">
          <span className="h-px w-10 bg-[#d9b25c]" aria-hidden="true" /> {eyebrow}
        </p>
        <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
          {title} <span className="italic text-[#d9b25c]">{accent}</span>
        </h1>
        <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-[#eadfc8]">{text}</p>
        <div className="mt-9 flex flex-wrap gap-3">{children}</div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-[#d9b25c] to-transparent" />
      {credit}
    </section>
  );
}

export const GoldButton = ({ className = "", ...props }) => (
  <a className={`inline-flex min-h-12 items-center gap-2 rounded-full bg-gradient-to-b from-[#e6c675] to-[#c99a3b] px-7 text-sm font-semibold text-[#2a0b13] shadow-lg shadow-black/30 transition hover:brightness-110 ${className}`} {...props} />
);

export const GhostButton = ({ className = "", ...props }) => (
  <a className={`inline-flex min-h-12 items-center rounded-full border border-[#d9b25c]/60 px-7 text-sm font-medium text-[#fbf5e9] transition hover:bg-[#d9b25c]/10 ${className}`} {...props} />
);

export function SectionTitle({ eyebrow, title, text, dark }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-xs font-semibold tracking-[0.3em] text-[#a8802a] uppercase">{eyebrow}</p>
      <h2 className={`mt-3 font-display text-4xl sm:text-5xl ${dark ? "text-[#fbf5e9]" : "text-[#2a0b13]"}`}>{title}</h2>
      <Ornament className="mt-5" />
      {text && <p className={`mt-5 text-[15px] leading-relaxed ${dark ? "text-[#eadfc8]" : "text-stone-600"}`}>{text}</p>}
    </div>
  );
}

// Terms as two columns on an ivory sheet with gold-edged cards.
export function TermsSection({ conditions, rules, note }) {
  return (
    <section id="rules" className="bg-[#fbf5e9] py-16 sm:py-24">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <SectionTitle eyebrow="Please read" title="Conditions & rules" />
        <div className="mt-12 grid gap-10 lg:grid-cols-2">
          <div>
            <h3 className="font-display text-2xl text-[#2a0b13]">Conditions</h3>
            <ul className="mt-4 space-y-3">
              {conditions.map((c) => (
                <li key={c} className="flex gap-3 rounded-2xl border border-[#d9b25c]/40 bg-white p-4 text-sm leading-relaxed text-stone-700">
                  <span className="mt-1.5 size-2 shrink-0 rotate-45 bg-[#c99a3b]" aria-hidden="true" />{c}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-2xl text-[#2a0b13]">Rules</h3>
            <dl className="mt-4 space-y-3">
              {rules.map((r) => (
                <div key={r.title} className="rounded-2xl border border-[#d9b25c]/40 bg-white p-5">
                  <dt className="text-sm font-semibold text-[#2a0b13]">{r.title}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-stone-600">{r.text}</dd>
                </div>
              ))}
            </dl>
            {note && <p className="mt-4 rounded-2xl bg-[#2a0b13] p-4 text-sm leading-relaxed text-[#eadfc8]">{note}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Steps({ steps }) {
  return (
    <section className="bg-[#2a0b13] py-16 text-[#fbf5e9] sm:py-24">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <SectionTitle eyebrow="Simple" title="How it works" dark />
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, text], i) => (
            <li key={title} className="rounded-3xl border border-[#d9b25c]/30 bg-white/5 p-7 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full border border-[#d9b25c] font-display text-xl text-[#d9b25c]">{i + 1}</span>
              <p className="mt-5 font-display text-xl">{title}</p>
              <p className="mt-2 text-sm leading-relaxed text-[#eadfc8]">{text}</p>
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
    <section id={id} className="scroll-mt-24 bg-[#fbf5e9] py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-6 px-5 sm:px-8 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-[2rem] border border-[#d9b25c]/50 bg-white p-6 shadow-[0_30px_70px_-40px_rgba(42,11,19,0.5)] sm:p-10">{children}</div>
        {summary && <aside className="h-fit rounded-[2rem] bg-[#2a0b13] p-7 text-[#fbf5e9] ring-1 ring-[#d9b25c]/40 lg:sticky lg:top-24">{summary}</aside>}
      </div>
    </section>
  );
}
