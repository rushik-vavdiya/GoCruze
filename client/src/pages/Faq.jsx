import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { faqs } from "../data/faqs.js";
import PageHero from "../components/pages/PageHero.jsx";

function Item({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-h-14 w-full items-center justify-between gap-6 py-5 text-left">
        <span className="text-[15px] font-medium text-stone-900">{q}</span>
        <span className={`grid size-8 shrink-0 place-items-center rounded-full transition ${open ? "bg-amber-400 text-stone-900" : "bg-stone-100 text-stone-500"}`}>
          <Plus className={`size-4 transition-transform ${open ? "rotate-45" : ""}`} aria-hidden="true" />
        </span>
      </button>
      <div className={`grid transition-all duration-200 ${open ? "grid-rows-[1fr] pb-5" : "grid-rows-[0fr]"}`}>
        <p className="overflow-hidden text-sm leading-relaxed text-stone-600">{a}</p>
      </div>
    </div>
  );
}

export default function Faq() {
  return (
    <>
      <PageHero eyebrow="FAQ" title="Questions, answered." text="Everything about booking, pricing and driving with us. Cannot find it? Ask our team." />
      <div className="mx-auto grid max-w-[1700px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-12">
          {faqs.map((g) => (
            <section key={g.group}>
              <h2 className="font-display text-3xl text-stone-900">{g.group}</h2>
              <div className="mt-3 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white px-5 shadow-sm sm:px-7">
                {g.items.map((i) => <Item key={i.q} {...i} />)}
              </div>
            </section>
          ))}
        </div>
        <aside className="h-fit rounded-2xl bg-stone-900 p-6 text-white lg:sticky lg:top-24">
          <h3 className="font-display text-2xl">Still need help?</h3>
          <p className="mt-2 text-sm text-stone-300">Our support team replies within a few hours.</p>
          <Link to="/contact" className="mt-5 inline-flex h-11 items-center rounded-lg bg-amber-400 px-5 text-sm font-medium text-stone-900 hover:bg-amber-300">Contact us</Link>
        </aside>
      </div>
    </>
  );
}
