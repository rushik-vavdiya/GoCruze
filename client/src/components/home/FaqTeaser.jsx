import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, Headset, Mail, Phone } from "lucide-react";
import { faqs } from "../../data/faqs.js";
import { CONTACT } from "../../config/app.js";
import SectionHeading from "./SectionHeading.jsx";

const questions = faqs.flatMap((group) => group.items).slice(0, 5);

// A few common questions on the home page, with a support card and a link to the full FAQ page.
export default function FaqTeaser() {
  const [open, setOpen] = useState(0);

  return (
    <section className="bg-stone-100 py-14 sm:py-20">
      <div className="mx-auto grid max-w-[1700px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading eyebrow="FAQ" title="Good to know before you book" text="Quick answers about booking, pricing and driving with us." />

          <div className="mt-8 rounded-3xl bg-stone-900 p-6 text-white sm:p-7">
            <span className="grid size-12 place-items-center rounded-full bg-amber-400/15 text-amber-400">
              <Headset className="size-6" aria-hidden="true" />
            </span>
            <h3 className="mt-5 font-display text-3xl leading-tight">Still have a question?</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-stone-300">Our team is here every day, {CONTACT.hours.replace("Mon–Sun, ", "")}.</p>
            <div className="mt-5 grid gap-2 text-sm">
              <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center gap-3 rounded-lg bg-white/5 px-4 transition hover:bg-white/10">
                <Phone className="size-4 text-amber-400" aria-hidden="true" /> {CONTACT.phone}
              </a>
              <a href={`mailto:${CONTACT.email}`} className="inline-flex min-h-11 items-center gap-3 rounded-lg bg-white/5 px-4 transition hover:bg-white/10">
                <Mail className="size-4 text-amber-400" aria-hidden="true" /> {CONTACT.email}
              </a>
            </div>
            <Link to="/faq" className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 text-sm font-semibold text-stone-900 transition hover:bg-amber-300">
              See all questions <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="space-y-3">
          {questions.map((item, index) => {
            const isOpen = open === index;
            return (
              <div
                key={item.q}
                className={`rounded-2xl border bg-white transition duration-200 ${isOpen ? "border-amber-300 shadow-[0_20px_40px_-28px_rgba(28,25,23,0.4)]" : "border-stone-200 hover:border-stone-300"}`}
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : index)}
                  aria-expanded={isOpen}
                  className="flex min-h-16 w-full items-center gap-4 px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:px-6"
                >
                  <span className={`w-9 shrink-0 font-display text-3xl leading-none transition ${isOpen ? "text-amber-500" : "text-stone-300"}`}>0{index + 1}</span>
                  <span className="flex-1 text-base font-medium text-stone-900">{item.q}</span>
                  <ChevronDown className={`size-5 shrink-0 text-stone-400 transition-transform duration-200 ${isOpen ? "rotate-180 text-stone-900" : ""}`} aria-hidden="true" />
                </button>
                <div className={`grid transition-all duration-200 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden">
                    <p className="px-5 pb-5 pl-[4.75rem] text-[15px] leading-relaxed text-stone-600 sm:px-6 sm:pb-6 sm:pl-[5.25rem]">{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

