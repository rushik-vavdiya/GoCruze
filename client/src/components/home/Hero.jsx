import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Star } from "lucide-react";
import { heroImage } from "../../data/images.js";
import { ratingSummary } from "../../data/reviews.js";
import BookingBar from "./BookingBar.jsx";

export default function Hero({ user, onRegister }) {
  return (
    <section className="relative isolate bg-stone-900">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <img src={heroImage} alt="" className="h-full w-full origin-[0%_65%] scale-[1.6] object-cover opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950/85 via-stone-950/50 to-stone-950/10" />
      </div>

      <div className="mx-auto max-w-[1700px] px-5 pt-20 pb-36 sm:px-8 sm:pt-28 sm:pb-44">
        <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs text-white backdrop-blur">
          <Star className="size-3.5 fill-amber-400 text-amber-400" />
          {ratingSummary.average} from {ratingSummary.total.toLocaleString()}+ happy trips
        </p>
        <h1 className="mt-6 max-w-2xl font-display text-[48px] leading-[1] tracking-tight text-white sm:text-[78px]">
          Drive somewhere worth remembering.
        </h1>
        <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-stone-200">
          Self-drive or with a driver. Clean cars, clear pricing and pickup points across the city.
        </p>

        <div className="mt-9 flex flex-wrap items-center gap-3">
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
          <span className="ml-1 hidden items-center gap-1.5 text-sm text-stone-300 sm:inline-flex">
            <ShieldCheck className="size-4" /> Insurance included
          </span>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 translate-y-1/2 px-5 sm:px-8">
        <BookingBar />
      </div>
    </section>
  );
}
