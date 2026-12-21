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
    <section className="bg-stone-900 py-20 text-white">
      <div className="mx-auto grid max-w-[1700px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl">
          <img src={aboutImage} alt="Car on a scenic road" loading="lazy" className="aspect-[4/3] w-full object-cover" />
        </div>
        <div>
          <div className="[&_h2]:text-white [&_p]:text-stone-300">
            <SectionHeading eyebrow="Why choose us" title="Renting should feel easy" />
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {perks.map(({ icon: Icon, title, text }) => (
              <div key={title}>
                <Icon className="size-5 text-amber-400" />
                <h3 className="mt-3 text-[15px] font-medium">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
