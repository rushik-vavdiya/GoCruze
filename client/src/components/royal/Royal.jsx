import { useEffect, useState } from "react";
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

export function RoyalHero({ eyebrow, title, accent, text, image, srcSet, credit, gallery, compact, full, light, imagePosition = "object-center", children }) {
  return (
    <section className="relative isolate overflow-hidden bg-stone-950 text-white">
      {image && (
        // The photo fills the right side at full brightness and fades into the dark on the left, so the text stays readable.
        <div className={`absolute inset-0 -z-20 ${full ? "" : `lg:left-auto lg:[mask-image:linear-gradient(to_right,transparent,#000_26%)] ${compact ? "lg:w-[52%]" : "lg:w-[72%]"}`}`}>
          <img src={image} srcSet={srcSet} sizes={full ? "100vw" : compact ? "(min-width: 1024px) 52vw, 100vw" : "(min-width: 1024px) 72vw, 100vw"} alt="" fetchPriority="high" decoding="async" className={`h-full w-full object-cover ${imagePosition} contrast-[1.05] saturate-[1.1] ${full ? "brightness-100" : "brightness-[1.35]"}`} />
        </div>
      )}
      {image && <div className={`absolute inset-0 -z-10 ${full ? (light ? "bg-gradient-to-r from-stone-950/70 via-stone-950/25 to-transparent to-70%" : "bg-gradient-to-r from-stone-950/80 via-stone-950/40 to-transparent") : "bg-stone-950/45 lg:hidden"}`} />}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950/50 via-transparent to-transparent" />
      {gallery && <div className="absolute -top-32 -right-32 -z-10 size-[34rem] rounded-full bg-amber-500/15 blur-[130px]" />}
      <div className={`mx-auto max-w-[1700px] px-5 sm:px-8 ${gallery ? "grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-[1fr_1.05fr] lg:gap-14" : "flex min-h-[34rem] flex-col justify-center py-24 sm:py-32 lg:min-h-[40rem]"}`}>
        <div>
        <p className="inline-flex items-center gap-3 text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">
          <span className="h-px w-10 bg-amber-400" aria-hidden="true" /> {eyebrow}
        </p>
        <h1 className={`mt-5 font-display leading-[1.05] tracking-tight ${compact ? "max-w-xl text-4xl sm:text-5xl lg:text-6xl" : "max-w-3xl text-5xl sm:text-7xl"}`}>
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

// Booking form shell: one white card with numbered sections, and a sticky summary card beside it.
export function BookingLayout({ id = "book", children, summary, text = "Fill in three short steps. This is a request, nothing is charged until we confirm the final quote." }) {
  return (
    <section id={id} className="scroll-mt-20 bg-stone-100 py-16 sm:py-24">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
        <SectionTitle eyebrow="Book now" title="Your booking" text={text} />
        <div className="mt-12 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <div className="rounded-[2rem] bg-white p-5 shadow-[0_30px_70px_-45px_rgba(28,25,23,0.5)] ring-1 ring-stone-900/5 sm:p-10">{children}</div>
          {summary && <aside className="rounded-[2rem] bg-stone-950 p-7 text-white lg:sticky lg:top-24">{summary}</aside>}
        </div>
      </div>
    </section>
  );
}

// One numbered step of the form.
export function FormStep({ n, title, hint, children }) {
  return (
    <fieldset className="border-t border-stone-200 py-8 first:border-t-0 first:pt-0">
      <legend className="sr-only">{title}</legend>
      <div className="flex items-start gap-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-stone-900 text-sm font-semibold text-amber-400">{n}</span>
        <div>
          <h3 className="font-display text-2xl text-stone-900">{title}</h3>
          {hint && <p className="mt-0.5 text-sm text-stone-500">{hint}</p>}
        </div>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 sm:pl-[3.25rem]">{children}</div>
    </fieldset>
  );
}

// Package choice as big radio cards instead of a dropdown.
export function PackagePicker({ options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label="Package" className={`grid gap-3 sm:col-span-2 lg:gap-4 ${options.length === 4 ? "sm:grid-cols-2" : "lg:grid-cols-3"}`}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.id)}
            className={`rounded-2xl border p-4 text-left transition ${on ? "border-stone-900 bg-stone-900 text-white ring-2 ring-amber-400" : "border-stone-300 bg-white text-stone-900 hover:border-stone-500"}`}>
            <span className="flex items-center justify-between gap-2">
              <span className="font-semibold">{o.name}</span>
              <span className={`grid size-5 place-items-center rounded-full border ${on ? "border-amber-400 bg-amber-400" : "border-stone-300"}`}>{on && <span className="size-2 rounded-full bg-stone-900" />}</span>
            </span>
            <span className={`mt-1 block text-xs ${on ? "text-stone-300" : "text-stone-500"}`}>{o.meta}</span>
            <span className={`mt-3 block font-display text-xl ${on ? "text-amber-400" : "text-stone-900"}`}>{o.price}</span>
          </button>
        );
      })}
    </div>
  );
}

// Consent, submit and a reassurance line.
export function FormFooter({ agree, onAgree, error, sending, label, children }) {
  return (
    <div className="border-t border-stone-200 pt-8">
      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input type="checkbox" checked={agree} onChange={(e) => onAgree(e.target.checked)} className="mt-0.5 size-4 accent-stone-900" />
        <span>I have read the conditions and rules above.</span>
      </label>
      {error && <p className="mt-1.5 text-xs text-red-700">{error}</p>}
      {children}
      <p className="mt-3 text-center text-xs text-stone-500">No payment now. We reply by email with the final quote.</p>
    </div>
  );
}

// Summary card rows.
export const SummaryRow = ({ label, value }) => (
  <div className="flex justify-between gap-3"><dt className="text-stone-400">{label}</dt><dd className="text-right font-medium">{value}</dd></div>
);

export function HelpBox({ phone }) {
  return (
    <div className="mt-6 rounded-2xl bg-white/5 p-4 text-sm ring-1 ring-white/10">
      <p className="font-semibold">Need help booking?</p>
      <p className="mt-1 text-stone-400">Call us any day, 7 am to 10 pm.</p>
      <a href={`tel:${phone.replace(/\s/g, "")}`} className="mt-2 inline-block font-display text-xl text-amber-400">{phone}</a>
    </div>
  );
}

// Photo gallery: one big photo, a grid of the others, and a full-screen viewer with arrows.
// Shopify and Cloudinary links are resized by the CDN so phones do not download huge files.
const sized = (url, w) => (url.includes("cdn.shopify.com") ? `${url}${url.includes("?") ? "&" : "?"}width=${w}` : url);

export function Gallery({ images = [], eyebrow = "Gallery", title = "See it for yourself", text }) {
  const [open, setOpen] = useState(-1);
  const count = images.length;

  useEffect(() => {
    if (open < 0) return;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(-1);
      if (e.key === "ArrowRight") setOpen((i) => (i + 1) % count);
      if (e.key === "ArrowLeft") setOpen((i) => (i - 1 + count) % count);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, count]);

  if (count === 0) return null;
  const [first, ...rest] = images;
  const tile = (img, i, cls) => (
    <button key={i} type="button" onClick={() => setOpen(i)} aria-label={`Open photo: ${img.alt || i + 1}`} className={`group relative overflow-hidden rounded-2xl bg-stone-200 ${cls}`}>
      <img loading="lazy" decoding="async" src={sized(img.url, i === 0 ? 1200 : 640)} alt={img.alt || ""} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
      <span className="absolute inset-0 bg-gradient-to-t from-stone-950/30 to-transparent opacity-0 transition group-hover:opacity-100" />
    </button>
  );

  return (
    <section id="gallery" className="scroll-mt-20 bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
        <SectionTitle eyebrow={eyebrow} title={title} text={text} />
        {rest.length < 4 ? (
          // Few photos: one wide photo, then the others in a row, so there are no empty gaps.
          <div className="mt-12 grid gap-3 sm:gap-4">
            {tile(first, 0, "aspect-[16/9] sm:aspect-[21/9]")}
            {rest.length > 0 && <div className={`grid gap-3 sm:gap-4 ${rest.length === 1 ? "" : rest.length === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"}`}>{rest.map((img, i) => tile(img, i + 1, "aspect-[4/3]"))}</div>}
          </div>
        ) : (
          <div className="mt-12 grid gap-3 sm:gap-4 md:grid-cols-4 md:grid-rows-[repeat(2,minmax(0,15rem))] lg:grid-rows-[repeat(2,minmax(0,18rem))]">
            {tile(first, 0, "aspect-[16/10] md:col-span-2 md:row-span-2 md:aspect-auto")}
            {rest.slice(0, 4).map((img, i) => tile(img, i + 1, "aspect-[4/3] md:aspect-auto"))}
          </div>
        )}
        {rest.length > 4 && (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:grid-cols-4 sm:gap-4">
            {rest.slice(4).map((img, i) => tile(img, i + 5, "aspect-[4/3]"))}
          </div>
        )}
      </div>

      {open >= 0 && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-[80] flex items-center justify-center bg-stone-950/95 p-4" onClick={() => setOpen(-1)}>
          <button type="button" onClick={() => setOpen(-1)} aria-label="Close" className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/10 text-2xl text-white hover:bg-white/20">×</button>
          {count > 1 && (
            <>
              <button type="button" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + count) % count); }} aria-label="Previous photo" className="absolute left-3 grid size-12 place-items-center rounded-full bg-white/10 text-3xl text-white hover:bg-white/20 sm:left-6">‹</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % count); }} aria-label="Next photo" className="absolute right-3 grid size-12 place-items-center rounded-full bg-white/10 text-3xl text-white hover:bg-white/20 sm:right-6">›</button>
            </>
          )}
          <figure className="max-h-full max-w-6xl" onClick={(e) => e.stopPropagation()}>
            <img src={sized(images[open].url, 1920)} alt={images[open].alt || ""} className="max-h-[80vh] w-auto max-w-full rounded-xl object-contain" />
            <figcaption className="mt-3 text-center text-sm text-stone-300">{images[open].alt} <span className="text-stone-500">· {open + 1} / {count}</span></figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}
