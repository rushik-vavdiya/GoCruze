import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, CarFront, Headset, Mail, Phone, Plus, Search, Wallet } from "lucide-react";
import { faqs } from "../data/faqs.js";
import { pageImages } from "../data/images.js";
import { CONTACT } from "../config/app.js";

// One icon per topic. Unknown topics fall back to the help icon.
const topicIcons = { Booking: CalendarCheck, "Pricing & payment": Wallet, "On the trip": CarFront };

function Item({ q, a, open, onToggle }) {
  return (
    <div className={`rounded-2xl border bg-white transition duration-200 ${open ? "border-amber-300 shadow-[0_20px_40px_-28px_rgba(28,25,23,0.4)]" : "border-stone-200 hover:border-stone-300"}`}>
      <h3>
        <button type="button" onClick={onToggle} aria-expanded={open} className="group flex min-h-16 w-full items-center justify-between gap-5 px-5 py-4 text-left sm:px-6">
          <span className="text-base font-medium text-stone-900 sm:text-[17px]">{q}</span>
          <span className={`grid size-9 shrink-0 place-items-center rounded-full transition ${open ? "bg-amber-400 text-stone-900" : "bg-stone-100 text-stone-500 group-hover:bg-stone-200"}`}>
            <Plus className={`size-4 transition-transform duration-200 ${open ? "rotate-45" : ""}`} aria-hidden="true" />
          </span>
        </button>
      </h3>
      <div className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <p className="max-w-2xl px-5 pb-6 text-[15px] leading-relaxed text-stone-600 sm:px-6">{a}</p>
        </div>
      </div>
    </div>
  );
}

export default function Faq() {
  const [group, setGroup] = useState("All");
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState(faqs[0].items[0].q);

  const total = faqs.reduce((n, g) => n + g.items.length, 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs
      .filter((g) => group === "All" || g.group === group)
      .map((g) => ({ ...g, items: g.items.filter((i) => !q || `${i.q} ${i.a}`.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length);
  }, [group, query]);

  const topics = [{ group: "All", count: total, icon: Headset }, ...faqs.map((g) => ({ group: g.group, count: g.items.length, icon: topicIcons[g.group] || Headset }))];

  return (
    <>
      <section className="relative isolate overflow-hidden bg-stone-950 text-white">
        <div className="absolute inset-0 -z-10 lg:left-auto lg:w-[60%] lg:[mask-image:linear-gradient(to_right,transparent,#000_45%)]">
          <img src={pageImages.faq} alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-[50%_60%] opacity-50 lg:opacity-100" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950 via-stone-950/20 to-stone-950/50" />
        <div className="absolute -top-40 -left-40 -z-10 size-[34rem] rounded-full bg-amber-500/15 blur-[130px]" />
        <div className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8 sm:py-24">
          <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">
            <span className="h-px w-8 bg-amber-400" aria-hidden="true" /> FAQ
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Questions, <span className="italic text-amber-400">answered.</span>
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">Everything about booking, pricing and driving with us.</p>
          <label className="relative mt-9 block max-w-xl">
            <span className="sr-only">Search questions</span>
            <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-stone-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for a question"
              className="h-14 w-full rounded-full border border-white/15 bg-white/10 pr-5 pl-13 text-[15px] text-white backdrop-blur placeholder:text-stone-400 focus:border-amber-400 focus:outline-none"
            />
          </label>
        </div>
      </section>

      <section className="mx-auto max-w-[1700px] px-5 py-12 sm:px-8 sm:py-20">
        {/* Topic tiles double as the filter */}
        <div className="-mx-5 flex gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-5 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter by topic">
          {topics.map(({ group: g, count, icon: Icon }) => {
            const active = group === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                aria-pressed={active}
                className={`flex min-h-20 w-56 shrink-0 items-center gap-3 rounded-2xl border p-4 text-left transition sm:w-auto ${
                  active ? "border-stone-900 bg-stone-900 text-white shadow-lg" : "border-stone-200 bg-white text-stone-900 hover:-translate-y-0.5 hover:border-stone-400"
                }`}
              >
                <span className={`grid size-11 shrink-0 place-items-center rounded-full ${active ? "bg-amber-400 text-stone-900" : "bg-amber-100 text-amber-700"}`}>
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-[15px] font-semibold">{g === "All" ? "All topics" : g}</span>
                  <span className={`block text-sm ${active ? "text-stone-300" : "text-stone-500"}`}>{count} questions</span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-16">
          <div className="min-w-0">
            {visible.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 py-16 text-center">
                <p className="font-display text-3xl text-stone-900">No matching questions</p>
                <p className="mt-2 text-sm text-stone-500">Try different words, or ask our team directly.</p>
              </div>
            ) : (
              <div className="space-y-12">
                {visible.map((g) => (
                  <div key={g.group}>
                    <h2 className="font-display text-3xl text-stone-900 sm:text-4xl">{g.group}</h2>
                    <div className="mt-5 space-y-3">
                      {g.items.map((i) => (
                        <Item key={i.q} {...i} open={openKey === i.q} onToggle={() => setOpenKey(openKey === i.q ? null : i.q)} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="h-fit rounded-[2rem] bg-stone-900 p-7 text-white sm:p-8 lg:sticky lg:top-28">
            <span className="grid size-12 place-items-center rounded-full bg-amber-400/15 text-amber-400"><Headset className="size-6" aria-hidden="true" /></span>
            <p className="mt-5 text-xs font-medium tracking-[0.16em] text-amber-400 uppercase">Still stuck?</p>
            <h2 className="mt-2 font-display text-3xl leading-tight">Ask our team directly.</h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-300">We usually reply within a few hours.</p>
            <ul className="mt-6 space-y-2 text-sm text-stone-200">
              <li><a href={`mailto:${CONTACT.email}`} className="flex min-h-11 items-center gap-3 rounded-xl bg-white/5 px-4 transition hover:bg-white/10"><Mail className="size-4 text-amber-400" aria-hidden="true" /> {CONTACT.email}</a></li>
              <li><a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="flex min-h-11 items-center gap-3 rounded-xl bg-white/5 px-4 transition hover:bg-white/10"><Phone className="size-4 text-amber-400" aria-hidden="true" /> {CONTACT.phone}</a></li>
            </ul>
            <Link to="/contact" className="group mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-semibold text-stone-900 transition hover:bg-amber-300">
              Contact us <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          </aside>
        </div>
      </section>
    </>
  );
}
