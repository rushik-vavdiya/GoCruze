import { CalendarCheck, KeyRound, Search } from "lucide-react";
import SectionHeading from "./SectionHeading.jsx";

const steps = [
  { icon: Search, title: "Choose your car", text: "Filter by city, dates, seats and fuel. Prices show up front." },
  { icon: CalendarCheck, title: "Book in minutes", text: "Verify your documents once and confirm online. No paperwork at pickup." },
  { icon: KeyRound, title: "Pick up and go", text: "Collect the keys at your location or have a driver meet you." },
];

export default function HowItWorks() {
  return (
    <section className="bg-stone-100 py-20">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
      <SectionHeading center eyebrow="How it works" title="On the road in three steps" />
      <div className="mt-12 grid gap-8 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }, i) => (
          <div key={title} className="relative rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <span className="absolute top-5 right-5 font-display text-3xl text-stone-200 italic">0{i + 1}</span>
            <span className="grid size-11 place-items-center rounded-lg bg-amber-100 text-amber-700"><Icon className="size-5" /></span>
            <h3 className="mt-5 text-[15px] font-medium text-stone-900">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-stone-500">{text}</p>
          </div>
        ))}
      </div>
      </div>
    </section>
  );
}
