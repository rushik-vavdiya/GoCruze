import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Mail, Phone, Plus, Search } from "lucide-react";
import { faqs } from "../data/faqs.js";
import { CONTACT } from "../config/app.js";

function Item({ q, a, open, onToggle }) {
  return (
    <div className="border-b border-stone-200">
      <h3>
        <button type="button" onClick={onToggle} aria-expanded={open} className="group flex min-h-16 w-full items-center justify-between gap-6 py-5 text-left">
          <span className={`text-base font-medium transition sm:text-lg ${open ? "text-stone-900" : "text-stone-700 group-hover:text-stone-900"}`}>{q}</span>
          <span className={`grid size-9 shrink-0 place-items-center rounded-full transition ${open ? "bg-amber-400 text-stone-900" : "bg-stone-100 text-stone-500 group-hover:bg-stone-200"}`}>
            <Plus className={`size-4 transition-transform duration-200 ${open ? "rotate-45" : ""}`} aria-hidden="true" />
          </span>
        </button>
      </h3>
      <div className={`grid transition-all duration-300 ${open ? "grid-rows-[1fr] pb-6" : "grid-rows-[0fr]"}`}>
        <p className="max-w-2xl overflow-hidden text-[15px] leading-relaxed text-stone-600">{a}</p>
      </div>
    </div>
  );
}

export default function Faq() {
  const [group, setGroup] = useState("All");
  const [query, setQuery] = useState("");
  const [openKey, setOpenKey] = useState(faqs[0].items[0].q);

  const groups = ["All", ...faqs.map((g) => g.group)];

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faqs
      .filter((g) => group === "All" || g.group === group)
      .map((g) => ({ ...g, items: g.items.filter((i) => !q || `${i.q} ${i.a}`.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length);
  }, [group, query]);

  return (
    <>
      <section className="relative overflow-hidden bg-stone-950 text-white">
        <div className="pointer-events-none absolute -top-32 right-0 size-[28rem] rounded-full bg-amber-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-[1700px] px-5 py-16 sm:px-8 sm:py-24">
          <p className="text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">FAQ</p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">Questions, answered.</h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">Everything about booking, pricing and driving with us.</p>
          <label className="relative mt-9 block max-w-xl">
            <span className="sr-only">Search questions</span>
            <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-stone-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for a question"
              className="h-14 w-full rounded-full border border-white/10 bg-white/10 pr-5 pl-13 text-[15px] text-white placeholder:text-stone-400 focus:border-amber-400 focus:outline-none"
            />
          </label>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1700px] gap-12 px-5 py-14 sm:px-8 sm:py-20 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-20">
        <div className="min-w-0">
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by topic">
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                aria-pressed={group === g}
                className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
                  group === g ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 text-stone-700 hover:border-stone-500"
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="mt-12 text-center">
              <p className="font-display text-3xl text-stone-900">No matching questions</p>
              <p className="mt-2 text-sm text-stone-500">Try different words, or ask our team directly.</p>
            </div>
          ) : (
            <div className="mt-10 space-y-14">
              {visible.map((g) => (
                <section key={g.group} className="grid gap-4 md:grid-cols-[11rem_1fr] md:gap-10">
                  <h2 className="font-display text-3xl text-stone-900 md:sticky md:top-28 md:self-start">{g.group}</h2>
                  <div className="border-t border-stone-200">
                    {g.items.map((i) => (
                      <Item key={i.q} {...i} open={openKey === i.q} onToggle={() => setOpenKey(openKey === i.q ? null : i.q)} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>

        <aside className="h-fit rounded-[2rem] bg-stone-900 p-7 text-white lg:sticky lg:top-28">
          <p className="text-xs font-medium tracking-[0.16em] text-amber-400 uppercase">Still stuck?</p>
          <h2 className="mt-3 font-display text-3xl leading-tight">Ask our team directly.</h2>
          <p className="mt-3 text-sm leading-relaxed text-stone-300">We usually reply within a few hours.</p>
          <ul className="mt-6 space-y-3 text-sm text-stone-200">
            <li><a href={`mailto:${CONTACT.email}`} className="inline-flex min-h-11 items-center gap-2 hover:text-amber-400"><Mail className="size-4 text-amber-400" aria-hidden="true" /> {CONTACT.email}</a></li>
            <li><a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center gap-2 hover:text-amber-400"><Phone className="size-4 text-amber-400" aria-hidden="true" /> {CONTACT.phone}</a></li>
          </ul>
          <Link to="/contact" className="group mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-medium text-stone-900 transition hover:bg-amber-300">
            Contact us <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </aside>
      </section>
    </>
  );
}
