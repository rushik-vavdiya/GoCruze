import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, CalendarCheck, Check, FileCheck2, KeyRound, MapPin, Search } from "lucide-react";
import SectionHeading from "./SectionHeading.jsx";

// Small illustrated previews, drawn in code, so each step shows what you will actually see.
function ChooseDemo() {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-stone-500">
        <Search className="size-3.5 text-stone-400" aria-hidden="true" /> Surat · 12 – 14 Dec
      </div>
      <div className="flex gap-1.5 text-xs font-medium">
        <span className="rounded-full bg-stone-900 px-2.5 py-1 text-white">SUV</span>
        <span className="rounded-full bg-white px-2.5 py-1 text-stone-600 ring-1 ring-stone-200">Sedan</span>
        <span className="rounded-full bg-white px-2.5 py-1 text-stone-600 ring-1 ring-stone-200">Diesel</span>
      </div>
      <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2.5 ring-1 ring-stone-200">
        <div>
          <p className="text-[13px] font-medium text-stone-900">Tata Harrier</p>
          <p className="text-xs text-stone-500">5 seats · Manual</p>
        </div>
        <p className="text-[13px] font-semibold text-stone-900">₹4,000<span className="font-normal text-stone-500">/day</span></p>
      </div>
    </div>
  );
}

function BookDemo() {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-[13px] font-medium text-emerald-800 ring-1 ring-emerald-200">
        <BadgeCheck className="size-4" aria-hidden="true" /> Booking confirmed
      </div>
      <ul className="space-y-1.5 rounded-lg bg-white px-3 py-2.5 text-xs text-stone-600 ring-1 ring-stone-200">
        {["Licence verified", "Insurance included", "Free cancellation"].map((t) => (
          <li key={t} className="flex items-center gap-2">
            <Check className="size-3.5 text-emerald-600" aria-hidden="true" /> {t}
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between px-1 text-xs text-stone-500">
        <span className="inline-flex items-center gap-1.5"><FileCheck2 className="size-3.5" aria-hidden="true" /> No paperwork</span>
        <span className="font-medium text-stone-900">2 days · ₹8,000</span>
      </div>
    </div>
  );
}

function GoDemo() {
  return (
    <div className="space-y-2.5">
      <div className="flex items-start gap-2.5 rounded-lg bg-white px-3 py-2.5 ring-1 ring-stone-200">
        <MapPin className="mt-0.5 size-4 text-amber-600" aria-hidden="true" />
        <div>
          <p className="text-[13px] font-medium text-stone-900">Mota Varachha, Surat</p>
          <p className="text-xs text-stone-500">Pickup · 12 Dec, 10:00 am</p>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-lg bg-stone-900 px-3 py-3 text-white">
        <span className="grid size-9 place-items-center rounded-full bg-amber-400 text-stone-900"><KeyRound className="size-4" aria-hidden="true" /></span>
        <div>
          <p className="text-[13px] font-medium">Keys ready at the counter</p>
          <p className="text-xs text-stone-400">Or a driver meets you</p>
        </div>
      </div>
    </div>
  );
}

const steps = [
  { icon: Search, title: "Choose your car", text: "Filter by city, dates, seats and fuel. Prices show up front.", demo: ChooseDemo },
  { icon: CalendarCheck, title: "Book in minutes", text: "Verify your documents once and confirm online. No paperwork at pickup.", demo: BookDemo },
  { icon: KeyRound, title: "Pick up and go", text: "Collect the keys at your location or have a driver meet you.", demo: GoDemo },
];

export default function HowItWorks() {
  return (
    <section className="bg-stone-100 py-14 sm:py-20">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="How it works" title="On the road in three steps" text="From search to keys in your hand, it takes a few minutes." />
          <Link to="/cars" className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-stone-900 px-6 text-sm font-medium text-white transition hover:bg-stone-700">
            Find your car <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <ol className="relative mt-12 grid gap-5 md:grid-cols-3 md:gap-6">
          {/* Dashed line joining the number badges on wide screens */}
          <div className="pointer-events-none absolute top-6 right-[16.7%] left-[16.7%] hidden border-t-2 border-dashed border-amber-300 md:block" aria-hidden="true" />
          {steps.map(({ icon: Icon, title, text, demo: Demo }, i) => (
            <li key={title} className="relative flex flex-col items-start md:items-center md:text-center">
              <span className="relative z-10 grid size-12 place-items-center rounded-full bg-amber-400 font-display text-2xl text-stone-900 ring-8 ring-stone-100">{i + 1}</span>
              <div className="mt-5 flex w-full flex-1 flex-col rounded-3xl border border-stone-200 bg-white p-6 text-left shadow-[0_20px_45px_-30px_rgba(28,25,23,0.35)] transition duration-300 hover:-translate-y-1 sm:p-7">
                <div className="flex min-h-[11.5rem] flex-col justify-center rounded-2xl bg-stone-100 p-4">
                  <Demo />
                </div>
                <h3 className="mt-6 flex items-center gap-2.5 text-xl font-medium text-stone-900">
                  <Icon className="size-5 text-amber-600" aria-hidden="true" /> {title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-stone-600">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

