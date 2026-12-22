import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { aboutImage, ctaImage, heroImage, stepImages } from "../data/images.js";
import { Reviews } from "../components/home";
import { useEffect, useState } from "react";
import { getStats } from "../api/stats.api.js";

const values = [
  { title: "Honest pricing", text: "The price you see is the price you pay. No surprise fees at the counter, no fine print you find out about later." },
  { title: "Spotless cars", text: "Every car is cleaned and inspected before each handover, so the first thing you notice is the drive, not the car." },
  { title: "Greener choices", text: "More electric and CNG cars join the fleet every month, so a good trip does not have to cost the earth." },
  { title: "People who pick up", text: "A real person answers, day or night. Trips do not keep office hours, and neither do we." },
];

const steps = [
  { n: "01", title: "Choose", text: "Pick a city, your dates and a car that fits the trip.", image: stepImages.choose },
  { n: "02", title: "Verify once", text: "Upload your documents one time. Every booking after that is instant.", image: stepImages.book },
  { n: "03", title: "Go", text: "Collect the keys at a pickup point near you and hit the road.", image: stepImages.go },
];

const promises = ["Comprehensive insurance in every rental", "Free cancellation before the window on your booking", "24/7 roadside help and replacement cars", "Refundable deposits, returned within days"];

const number = (n) => (n ?? 0).toLocaleString("en-IN");

function StatsBand() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    getStats().then(setStats).catch(() => setStats({}));
  }, []);
  const items = [
    [stats?.cars, "Cars ready to go"],
    [stats?.locations, "Pickup points"],
    [stats?.trips, "Trips booked"],
    [stats?.rating, "Average rating"],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4 lg:divide-x lg:divide-white/10">
      {items.map(([value, label], i) => (
        <div key={label} className={i ? "lg:pl-10" : ""}>
          <dd className="font-display text-5xl text-white sm:text-6xl">{value == null || value === 0 ? "–" : typeof value === "number" && label !== "Average rating" ? number(value) : value}</dd>
          <dt className="mt-2 text-sm text-stone-400">{label}</dt>
        </div>
      ))}
    </dl>
  );
}

export default function About() {
  return (
    <>
      {/* Hero: full-bleed photo with a single strong headline */}
      <section className="relative isolate overflow-hidden bg-stone-950 text-white">
        <img loading="lazy" src={heroImage} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-stone-950 via-stone-950/70 to-stone-950/20" />
        <div className="mx-auto flex min-h-[28rem] max-w-[1700px] flex-col justify-end px-5 py-16 sm:min-h-[34rem] sm:px-8 sm:py-24">
          <p className="text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">About us</p>
          <h1 className="mt-4 max-w-4xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">We make renting a car feel easy.</h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">
            Getting a car should take minutes, not an afternoon of paperwork. That one idea shapes everything we build.
          </p>
        </div>
      </section>

      {/* Story: statement on the left, overlapping photos on the right */}
      <section className="mx-auto grid max-w-[1700px] items-center gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.05fr_0.95fr] lg:gap-24">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">Our story</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.1] text-stone-900 sm:text-6xl">Built by drivers, for the people who love the road.</h2>
          <div className="mt-8 max-w-xl space-y-4 text-base leading-relaxed text-stone-600">
            <p>
              We run a growing fleet across several cities, with self-drive cars and verified drivers. Everything is online: book, verify your documents once, and pick up your keys.
            </p>
            <p>Our team is on call around the clock, because trips do not keep office hours.</p>
          </div>
          <Link
            to="/contact"
            className="group mt-10 inline-flex h-12 items-center gap-2 rounded-full bg-stone-900 px-6 text-sm font-medium text-white transition hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            Talk to us
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        <div className="relative pb-16 sm:pb-24">
          <img src={aboutImage} alt="A car on a scenic road" loading="lazy" className="aspect-[4/5] w-[78%] rounded-[2rem] object-cover" />
          <img
            src={ctaImage}
            alt="A parked car at golden hour"
            loading="lazy"
            className="absolute right-0 bottom-0 aspect-square w-[52%] rounded-[2rem] object-cover ring-8 ring-[#faf9f6]"
          />
        </div>
      </section>

      {/* Numbers on a dark band, no boxes */}
      <section className="bg-stone-950 py-16 sm:py-20">
        <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
          <StatsBand />
        </div>
      </section>

      {/* Values: a calm numbered list instead of a card grid */}
      <section className="mx-auto grid max-w-[1700px] gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">What we stand for</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.1] text-stone-900 sm:text-5xl">Four promises we keep on every trip.</h2>
        </div>
        <ol className="divide-y divide-stone-200 border-y border-stone-200">
          {values.map((v, i) => (
            <li key={v.title} className="grid gap-3 py-8 sm:grid-cols-[4rem_1fr] sm:gap-6">
              <span className="font-display text-3xl text-amber-600">0{i + 1}</span>
              <div>
                <h3 className="text-xl font-semibold text-stone-900">{v.title}</h3>
                <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-stone-600">{v.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* How it works: three tall photos with captions */}
      <section className="bg-stone-100/70 py-20 sm:py-28">
        <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">How it works</p>
              <h2 className="mt-4 max-w-xl font-display text-4xl leading-[1.1] text-stone-900 sm:text-5xl">From idea to keys in three steps.</h2>
            </div>
            <Link to="/cars" className="group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone-900">
              Browse cars <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {steps.map((s) => (
              <figure key={s.n}>
                <div className="relative overflow-hidden rounded-3xl">
                  <img src={s.image} alt="" loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-700 hover:scale-105" />
                  <span className="absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 font-display text-lg text-stone-900">{s.n}</span>
                </div>
                <figcaption className="mt-5">
                  <h3 className="text-lg font-semibold text-stone-900">{s.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-stone-600">{s.text}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Peace of mind + call to action */}
      <section className="mx-auto grid max-w-[1700px] items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:gap-24">
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">Peace of mind</p>
          <h2 className="mt-4 font-display text-4xl leading-[1.1] text-stone-900 sm:text-5xl">Included, not an add-on.</h2>
        </div>
        <ul className="space-y-4">
          {promises.map((p) => (
            <li key={p} className="flex items-start gap-3 text-[16px] text-stone-700">
              <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-amber-400 text-stone-900"><Check className="size-3.5" aria-hidden="true" /></span>
              {p}
            </li>
          ))}
        </ul>
      </section>

      <div className="border-t border-stone-200/70 bg-white/60">
        <Reviews />
      </div>
    </>
  );
}
