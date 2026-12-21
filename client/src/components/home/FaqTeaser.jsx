import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Plus } from "lucide-react";
import { faqs } from "../../data/faqs.js";
import SectionHeading from "./SectionHeading.jsx";

const questions = faqs.flatMap((group) => group.items).slice(0, 5);

// A few common questions on the home page, with a link to the full FAQ page.
export default function FaqTeaser() {
  const [open, setOpen] = useState(0);

  return (
    <section className="bg-white py-20">
      <div className="mx-auto grid max-w-[1700px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <SectionHeading eyebrow="FAQ" title="Good to know before you book" text="Quick answers about booking, pricing and driving with us." />
          <Link to="/faq" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-stone-900 px-5 text-sm font-medium text-white transition hover:bg-stone-700">
            All questions <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-stone-50 px-5 sm:px-7">
          {questions.map((item, index) => {
            const isOpen = open === index;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : index)}
                  aria-expanded={isOpen}
                  className="flex min-h-14 w-full items-center justify-between gap-6 py-5 text-left focus-visible:outline-2 focus-visible:outline-amber-500"
                >
                  <span className="text-[15px] font-medium text-stone-900">{item.q}</span>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full transition ${isOpen ? "bg-amber-400 text-stone-900" : "bg-white text-stone-500"}`}>
                    <Plus className={`size-4 transition-transform ${isOpen ? "rotate-45" : ""}`} aria-hidden="true" />
                  </span>
                </button>
                <div className={`grid transition-all duration-200 ${isOpen ? "grid-rows-[1fr] pb-5" : "grid-rows-[0fr]"}`}>
                  <p className="overflow-hidden text-sm leading-relaxed text-stone-600">{item.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
