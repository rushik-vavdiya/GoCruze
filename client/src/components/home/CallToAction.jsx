import { Link } from "react-router-dom";
import { ArrowRight, BadgeCheck, ShieldCheck } from "lucide-react";
import { ctaImage } from "../../data/images.js";

const btn = "inline-flex h-12 items-center gap-2 rounded-md bg-amber-400 px-6 text-sm font-medium text-stone-900 transition hover:bg-amber-300";

export default function CallToAction({ user, onRegister }) {
  return (
    <section className="mx-auto max-w-[1700px] px-5 pb-14 sm:px-8 sm:pb-20">
      <div className="relative isolate grid overflow-hidden rounded-[2rem] bg-stone-950 lg:grid-cols-2">
        <div className="flex flex-col justify-center px-8 py-14 sm:px-14 lg:py-20">
          <p className="text-xs font-medium tracking-[0.14em] text-amber-400 uppercase">Ready when you are</p>
          <h2 className="mt-3 font-display text-4xl leading-tight text-white sm:text-6xl">Your next trip starts here.</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-stone-300">
            Create a free account and book your first car in minutes. No paperwork at pickup, no hidden charges.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            {user ? (
              <Link to="/profile" className={btn}>Go to your profile <ArrowRight className="size-4" /></Link>
            ) : (
              <button onClick={onRegister} className={btn}>Get started free <ArrowRight className="size-4" /></button>
            )}
            <Link to="/cars" className="inline-flex min-h-11 items-center text-sm font-medium text-white underline-offset-4 hover:underline">Browse cars</Link>
          </div>

          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-400">
            <li className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-amber-400" /> Insurance included</li>
            <li className="inline-flex items-center gap-2"><BadgeCheck className="size-4 text-amber-400" /> Free cancellation</li>
          </ul>
        </div>

        {/* Photo sits behind the whole panel on desktop and melts into the dark side with a fade */}
        <div className="relative order-first min-h-64 lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:order-none lg:min-h-0 lg:w-[68%] lg:[mask-image:linear-gradient(to_right,transparent,rgba(0,0,0,0.6)_30%,#000_65%)]">
          <img src={ctaImage} alt="Sports car driving along a winding mountain road" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[60%_50%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-transparent to-transparent lg:hidden" />
        </div>
      </div>
    </section>
  );
}
