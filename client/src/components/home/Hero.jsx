import { Link } from "react-router-dom";
import { ArrowRight, Headset, ShieldCheck, Star, BadgeCheck } from "lucide-react";
import { heroImage, heroSrcSet } from "../../data/images.js";
import { ratingSummary } from "../../data/reviews.js";
import BookingBar from "./BookingBar.jsx";

export default function Hero({ user, onRegister }) {
  return (
    <section className="relative isolate bg-stone-900">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <img src={heroImage} srcSet={heroSrcSet} sizes="max(100vw, 150vh)" alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-[62%_55%] lg:object-[75%_55%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950/90 via-stone-950/55 to-stone-950/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/70 via-transparent to-stone-950/30" />
      </div>

      <div className="mx-auto max-w-[1700px] px-5 pt-14 pb-8 sm:px-8 sm:pt-24 lg:pt-28 lg:pb-44">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white backdrop-blur">
          <Star className="size-3.5 fill-amber-400 text-amber-400" />
          {ratingSummary.average} from {ratingSummary.total.toLocaleString()}+ happy trips
        </p>
        <h1 className="mt-6 max-w-2xl font-display text-[42px] leading-[1.02] tracking-tight text-white min-[400px]:text-[48px] sm:text-[64px] lg:text-[78px]">
          Drive somewhere worth remembering.
        </h1>
        <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-stone-200">
          Self-drive or with a driver. Clean cars, clear pricing and pickup points across the city.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-9">
          {user ? (
            <Link to="/profile" className="inline-flex h-11 items-center gap-2 rounded-md bg-amber-400 px-5 text-sm font-medium text-stone-900 transition hover:bg-amber-300">
              Open your profile <ArrowRight className="size-4" />
            </Link>
          ) : (
            <button onClick={onRegister} className="inline-flex h-11 items-center gap-2 rounded-md bg-amber-400 px-5 text-sm font-medium text-stone-900 transition hover:bg-amber-300">
              Create your account <ArrowRight className="size-4" />
            </button>
          )}
          <Link to="/cars" className="inline-flex h-11 items-center rounded-md border border-white/30 px-5 text-sm font-medium text-white transition hover:bg-white/10">
            Browse cars
          </Link>
        </div>

        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-200">
          <li className="inline-flex items-center gap-2"><ShieldCheck className="size-4 text-amber-400" /> Insurance included</li>
          <li className="inline-flex items-center gap-2"><BadgeCheck className="size-4 text-amber-400" /> Free cancellation</li>
          <li className="inline-flex items-center gap-2"><Headset className="size-4 text-amber-400" /> 24/7 support</li>
        </ul>
      </div>

      <div className="px-5 pb-8 sm:px-8 sm:pb-10 lg:absolute lg:inset-x-0 lg:bottom-0 lg:translate-y-1/2 lg:pb-0">
        <BookingBar />
      </div>
    </section>
  );
}
