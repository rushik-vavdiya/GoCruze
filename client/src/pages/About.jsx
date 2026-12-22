import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Globe2, Headset, KeyRound, Leaf, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import { pageImages, stepImages } from "../data/images.js";
import { Reviews } from "../components/home";
import { useEffect, useState } from "react";
import { getStats } from "../api/stats.api.js";

const values = [
  { icon: ShieldCheck, title: "Honest pricing", text: "The price you see is the price you pay. No surprise fees at the counter, no fine print you find out about later." },
  { icon: Sparkles, title: "Spotless cars", text: "Every car is cleaned and inspected before each handover, so the first thing you notice is the drive, not the car." },
  { icon: Leaf, title: "Greener choices", text: "More electric and CNG cars join the fleet every month, so a good trip does not have to cost the earth." },
  { icon: Headset, title: "People who pick up", text: "A real person answers, day or night. Trips do not keep office hours, and neither do we." },
];

const highlights = [
  { icon: KeyRound, title: "Self-drive or driver", text: "Take the wheel or sit back." },
  { icon: Globe2, title: "100% online", text: "Book and verify from your phone." },
  { icon: MapPin, title: "Pickup near you", text: "Points across the city." },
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
      {/* Hero: dark panel on the left, photo fading in from the right */}
      <section className="relative isolate overflow-hidden bg-stone-950 text-white">
        <div className="absolute inset-0 -z-10 lg:left-auto lg:w-[70%] lg:[mask-image:linear-gradient(to_right,transparent,#000_40%)]">
          <img src={pageImages.aboutHero} alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-center opacity-60 lg:opacity-100" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950 via-stone-950/30 to-stone-950/60" />
        <div className="absolute -top-40 -left-40 -z-10 size-[34rem] rounded-full bg-amber-500/15 blur-[130px]" />
        <div className="mx-auto flex min-h-[26rem] max-w-[1700px] flex-col justify-end px-5 py-14 sm:min-h-[32rem] sm:px-8 sm:py-20">
          <p className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">
            <span className="h-px w-8 bg-amber-400" aria-hidden="true" /> About us
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            We make renting a car <span className="italic text-amber-400">feel easy.</span>
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-300">
            Getting a car should take minutes, not an afternoon of paperwork. That one idea shapes everything we build.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/cars" className="inline-flex h-12 items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-semibold text-stone-900 transition hover:bg-amber-300">
              Browse cars <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link to="/contact" className="inline-flex h-12 items-center rounded-full border border-white/30 px-6 text-sm font-medium transition hover:bg-white/10">Talk to us</Link>
          </div>
        </div>
      </section>

      {/* Story: text and highlights on the left, a photo mosaic on the right */}
      <section className="mx-auto grid max-w-[1700px] items-stretch gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col justify-center">
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase"><span className="h-px w-8 bg-amber-500" aria-hidden="true" /> Our story</p>
          <h2 className="mt-4 max-w-xl font-display text-4xl leading-[1.1] text-stone-900 sm:text-6xl">Built by drivers, for people who love the road.</h2>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-stone-600">
            We run a growing fleet across several cities, with self-drive cars and verified drivers. Everything is online: book, verify your documents once, and pick up your keys.
          </p>

          <ul className="mt-8 grid gap-3 sm:grid-cols-3">
            {highlights.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-2xl border border-stone-200 bg-white p-4">
                <span className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-700"><Icon className="size-5" aria-hidden="true" /></span>
                <p className="mt-3 text-[15px] font-semibold text-stone-900">{title}</p>
                <p className="mt-0.5 text-sm leading-snug text-stone-500">{text}</p>
              </li>
            ))}
          </ul>

          <Link
            to="/contact"
            className="group mt-9 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-stone-900 px-6 text-sm font-medium text-white transition hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            Talk to us
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>

        {/* Mosaic: tall photo on the left, detail photo and a note card on the right */}
        <div className="grid min-h-[30rem] grid-cols-2 grid-rows-[1.3fr_1fr] gap-3 sm:min-h-[36rem] sm:gap-5 lg:min-h-[40rem]">
          <img src={pageImages.aboutStory} alt="A black Audi parked on a country road" loading="lazy" className="col-start-1 row-span-2 h-full w-full rounded-[2rem] object-cover" />
          <img src={pageImages.aboutStoryDetail} alt="A glowing car speedometer" loading="lazy" className="col-start-2 row-start-1 h-full w-full rounded-[2rem] object-cover" />
          <div className="col-start-2 row-start-2 flex flex-col justify-between rounded-[2rem] bg-amber-400 p-5 text-stone-900 sm:p-7">
            <Headset className="size-8" aria-hidden="true" />
            <div>
              <p className="font-display text-3xl leading-tight sm:text-4xl">Always on call.</p>
              <p className="mt-2 text-sm leading-snug text-stone-800">Trips do not keep office hours, and neither do we.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Numbers on a dark band, no boxes */}
      <section className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <div className="rounded-[2rem] bg-stone-950 px-6 py-12 sm:px-14 sm:py-16">
          <StatsBand />
        </div>
      </section>

      {/* Values: centred heading, four equal cards in one row */}
      <section className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase"><span className="h-px w-8 bg-amber-500" aria-hidden="true" /> What we stand for <span className="h-px w-8 bg-amber-500" aria-hidden="true" /></p>
          <h2 className="mt-4 font-display text-4xl leading-[1.1] text-stone-900 sm:text-6xl">Four promises we keep on every trip.</h2>
        </div>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {values.map((v, i) => (
            <li key={v.title} className="group relative flex flex-col overflow-hidden rounded-[2rem] border border-stone-200 bg-white p-7 transition duration-300 hover:-translate-y-1.5 hover:border-stone-900 hover:bg-stone-900 hover:shadow-[0_30px_60px_-30px_rgba(28,25,23,0.6)] sm:p-8">
              <span className="pointer-events-none absolute -top-4 right-4 font-display text-[7rem] leading-none text-stone-100 transition group-hover:text-white/10" aria-hidden="true">0{i + 1}</span>
              <span className="relative grid size-14 place-items-center rounded-2xl bg-amber-100 text-amber-700 transition group-hover:bg-amber-400 group-hover:text-stone-900">
                <v.icon className="size-7" aria-hidden="true" />
              </span>
              <h3 className="relative mt-16 text-xl font-semibold text-stone-900 transition group-hover:text-white">{v.title}</h3>
              <p className="relative mt-3 text-[15px] leading-relaxed text-stone-600 transition group-hover:text-stone-300">{v.text}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* How it works: three photo cards with the step written over the picture */}
      <section className="bg-stone-100/70 py-20 sm:py-28">
        <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase"><span className="h-px w-8 bg-amber-500" aria-hidden="true" /> How it works</p>
              <h2 className="mt-4 max-w-xl font-display text-4xl leading-[1.1] text-stone-900 sm:text-5xl">From idea to keys in three steps.</h2>
            </div>
            <Link to="/cars" className="group inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone-900">
              Browse cars <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </Link>
          </div>
          <ol className="mt-12 grid gap-5 md:grid-cols-3 md:gap-6">
            {steps.map((s) => (
              <li key={s.n} className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[2rem] bg-stone-900 p-6 text-white sm:p-8 md:aspect-[3/4] lg:aspect-[4/5]">
                <img src={s.image} alt="" loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950 via-stone-950/55 to-stone-950/5" />
                <span className="absolute top-5 left-5 grid size-14 place-items-center rounded-full bg-amber-400 font-display text-2xl text-stone-900 shadow-lg sm:top-7 sm:left-7">{s.n}</span>
                <h3 className="font-display text-4xl leading-tight sm:text-5xl">{s.title}</h3>
                <span className="mt-3 block h-0.5 w-10 rounded-full bg-amber-400 transition-all duration-300 group-hover:w-20" aria-hidden="true" />
                <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-stone-200">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Peace of mind */}
      <section className="mx-auto max-w-[1700px] px-5 pb-20 sm:px-8 sm:pb-28">
        <div className="grid items-center gap-10 rounded-[2rem] bg-stone-900 px-6 py-12 text-white sm:px-14 sm:py-16 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-amber-400 uppercase"><span className="h-px w-8 bg-amber-400" aria-hidden="true" /> Peace of mind</p>
            <h2 className="mt-4 font-display text-4xl leading-[1.1] sm:text-5xl">Included, not an add-on.</h2>
            <Link to="/cars" className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-semibold text-stone-900 transition hover:bg-amber-300">
              Find your car <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="space-y-4">
            {promises.map((p) => (
              <li key={p} className="flex items-start gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-[16px] text-stone-200">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-amber-400 text-stone-900"><Check className="size-3.5" aria-hidden="true" /></span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="border-t border-stone-200/70 bg-white/60">
        <Reviews />
      </div>
    </>
  );
}
