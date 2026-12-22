import { BadgeCheck, Headset, ShieldCheck, Wallet } from "lucide-react";
import { aboutImage } from "../../data/images.js";
import SectionHeading from "./SectionHeading.jsx";

const perks = [
  { icon: Wallet, title: "No hidden charges", text: "Daily or per-km plans with a clear invoice." },
  { icon: ShieldCheck, title: "Insured every trip", text: "Comprehensive cover is part of the price." },
  { icon: BadgeCheck, title: "Inspected cars", text: "Cleaned and checked before every handover." },
  { icon: Headset, title: "24/7 support", text: "Real people on call if anything goes wrong." },
];

export default function WhyUs() {
  return (
    <section className="relative overflow-hidden bg-stone-900 py-14 text-white sm:py-20">
      <div className="mx-auto grid max-w-[1700px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
        <div className="relative">
          <img src={aboutImage} alt="A dark sedan parked on a quiet street" loading="lazy" className="aspect-[4/3] w-full rounded-3xl object-cover sm:aspect-[5/4]" />
          <div className="absolute right-4 bottom-4 flex items-center gap-3 rounded-2xl bg-white/95 p-4 text-stone-900 shadow-lg backdrop-blur sm:right-6 sm:bottom-6">
            <ShieldCheck className="size-8 text-amber-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold">Insurance included</p>
              <p className="text-xs text-stone-500">On every single trip</p>
            </div>
          </div>
        </div>
        <div>
          <div className="[&_h2]:text-white [&_p]:text-stone-300">
            <SectionHeading eyebrow="Why choose us" title="Renting should feel easy" />
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5">
            {perks.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-4 sm:p-5">
                <span className="grid size-10 place-items-center rounded-lg bg-amber-400/15 text-amber-400"><Icon className="size-5" /></span>
                <h3 className="mt-4 text-[15px] font-medium">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
