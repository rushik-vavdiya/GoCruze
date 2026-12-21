import { Link } from "react-router-dom";
import { ArrowRight, Clock3, Handshake, Leaf, Sparkles } from "lucide-react";
import { aboutImage } from "../data/images.js";
import { Stats, Reviews } from "../components/home";

const values = [
  { icon: Handshake, title: "Honest pricing", text: "What you see is what you pay. No surprise fees at the counter." },
  { icon: Sparkles, title: "Spotless cars", text: "Every car is cleaned and inspected before each handover." },
  { icon: Leaf, title: "Greener choices", text: "More electric and CNG cars join our fleet every month." },
];

export default function About() {
  return (
    <>
      <section className="relative overflow-hidden bg-stone-950 text-white">
        <div className="pointer-events-none absolute -top-32 right-0 size-[28rem] rounded-full bg-amber-400/10 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-40 -left-20 size-80 rounded-full bg-stone-700/30 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-[1700px] items-end gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium tracking-[0.14em] text-amber-400 uppercase">
              <span className="size-1.5 rounded-full bg-amber-400" aria-hidden="true" />
              About us
            </p>
            <h1 className="mt-6 max-w-4xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">We make renting a car feel easy.</h1>
          </div>
          <p className="max-w-xl border-l border-amber-400/60 pl-5 text-[17px] leading-relaxed text-stone-300">
            We started with a simple idea: getting a car should take minutes, not an afternoon of paperwork.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1700px] items-center gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-2 lg:gap-20">
        <div className="group relative">
          <div className="absolute -top-4 -left-4 hidden size-32 rounded-3xl border border-amber-200 bg-amber-50 sm:block" aria-hidden="true" />
          <img
            src={aboutImage}
            alt="Car on a scenic road"
            loading="lazy"
            className="relative aspect-[4/3] w-full rounded-3xl object-cover shadow-[0_30px_70px_-35px_rgba(28,25,23,0.55)] ring-1 ring-stone-900/5 transition duration-700 group-hover:scale-[1.01]"
          />
          <div className="absolute right-4 bottom-4 flex items-center gap-3 rounded-2xl border border-white/60 bg-white/90 px-4 py-3 shadow-lg backdrop-blur-md sm:right-6 sm:bottom-6">
            <span className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-700">
              <Clock3 className="size-5" aria-hidden="true" />
            </span>
            <p className="text-sm font-medium text-stone-900">On call around the clock</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">Our story</p>
          <h2 className="mt-3 font-display text-4xl leading-tight text-stone-900 sm:text-5xl">Built by drivers, for drivers.</h2>
          <p className="mt-5 text-[15px] leading-relaxed text-stone-600">
            Today we run a growing fleet across several cities, with self-drive cars and verified drivers. Everything is online: book, verify your documents once, and pick up your keys.
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-stone-600">
            Our team is on call around the clock, because trips do not keep office hours.
          </p>
          <Link
            to="/contact"
            className="group mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-stone-900 px-6 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-stone-700 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
          >
            Talk to us
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <div className="rounded-3xl border border-stone-200/80 bg-white py-10 shadow-[0_18px_50px_-32px_rgba(28,25,23,0.35)] sm:py-12">
          <Stats className="" />
        </div>
      </div>

      <section className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">Our values</p>
          <h2 className="mt-3 font-display text-4xl text-stone-900 sm:text-5xl">What we stand for</h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {values.map(({ icon: Icon, title, text }, index) => (
            <div
              key={title}
              className="group relative overflow-hidden rounded-3xl border border-stone-200/80 bg-white p-7 shadow-[0_10px_30px_-22px_rgba(28,25,23,0.35)] transition-all duration-300 hover:-translate-y-1 hover:border-stone-300 hover:shadow-[0_22px_45px_-24px_rgba(28,25,23,0.35)]"
            >
              <span className="absolute top-5 right-6 font-display text-5xl text-stone-100 transition-colors duration-300 group-hover:text-amber-100" aria-hidden="true">
                0{index + 1}
              </span>
              <span className="relative grid size-12 place-items-center rounded-2xl bg-amber-100 text-amber-700 transition-colors duration-300 group-hover:bg-stone-900 group-hover:text-amber-400">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="relative mt-6 text-lg font-semibold text-stone-900">{title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-stone-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="border-t border-stone-200/70 bg-white/60">
        <Reviews />
      </div>
    </>
  );
}
