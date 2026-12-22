import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Star } from "lucide-react";
import { heroImage, heroSrcSet } from "../../data/images.js";
import { getStats } from "../../api/stats.api.js";
import BookingBar from "./BookingBar.jsx";

const number = (n) => (n ?? 0).toLocaleString("en-IN");

// Live numbers from the server, shown as one quiet row inside the hero.
function HeroStats() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    getStats().then(setStats).catch(() => setStats({}));
  }, []);

  const items = [
    { value: stats?.cars, label: "Cars ready" },
    { value: stats?.locations, label: "Pickup points" },
    { value: stats?.trips, label: "Trips booked" },
    { value: stats?.rating, label: "Avg. rating", rating: true },
  ];

  return (
    <dl className="mt-8 grid max-w-xl grid-cols-4 divide-x divide-white/15 border-t border-white/15 pt-6">
      {items.map((s) => (
        <div key={s.label} className="px-3 first:pl-0 sm:px-5">
          <dt className="font-display text-3xl leading-none text-white sm:text-4xl">
            {s.value == null ? <span className="text-white/30">–</span> : s.rating ? s.value || "–" : number(s.value)}
          </dt>
          <dd className="mt-1.5 text-[13px] leading-tight text-stone-300">{s.label}</dd>
        </div>
      ))}
    </dl>
  );
}

// Rating badge with the real average and review count from the database
function RatingBadge() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    getStats().then(setStats).catch(() => setStats({}));
  }, []);

  const ready = stats?.rating > 0 && stats?.reviews > 0;

  return (
    <p className="inline-flex min-h-8 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs text-white backdrop-blur">
      <Star className="size-3.5 fill-amber-400 text-amber-400" />
      {ready ? `${stats.rating} from ${number(stats.reviews)} customer reviews` : stats ? "Rated by our customers" : <span className="inline-block h-3 w-40 animate-pulse rounded bg-white/20" aria-hidden="true" />}
    </p>
  );
}

export default function Hero({ user, onRegister }) {
  const primary =
    "inline-flex h-12 items-center gap-2 rounded-full bg-amber-400 px-6 text-sm font-semibold text-stone-900 transition hover:bg-amber-300";

  return (
    <section className="relative isolate z-20 bg-stone-950">
      <div className="absolute inset-0 -z-10 overflow-hidden">
        {/* The photo fills the right side on wide screens and fades into the dark background on the left */}
        <div className="absolute inset-0 lg:left-auto lg:w-[72%] lg:[mask-image:linear-gradient(to_right,transparent,#000_35%)]">
          <img src={heroImage} srcSet={heroSrcSet} sizes="(min-width: 1024px) 72vw, 100vw" alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-[52%_55%] lg:object-[45%_55%]" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-stone-950/90 via-stone-950/50 to-transparent lg:from-stone-950/50 lg:via-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950 via-transparent to-stone-950/40" />
        <div className="absolute -top-40 -left-40 size-[36rem] rounded-full bg-amber-500/15 blur-[130px]" />
      </div>

      <div className="mx-auto flex max-w-[1700px] flex-col justify-between gap-9 px-5 pt-10 pb-8 sm:px-8 sm:pt-12 sm:pb-9 lg:pt-14">
        <div>
          <RatingBadge />
          <h1 className="mt-6 max-w-3xl font-display text-[44px] leading-[1.02] tracking-tight text-white min-[400px]:text-[52px] sm:text-[72px] lg:text-[72px] xl:text-[80px]">
            Drive somewhere <span className="italic text-amber-400">worth remembering.</span>
          </h1>
          <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-stone-300 sm:text-lg">
            Self-drive or with a driver. Clean cars, clear pricing and pickup points across the city.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link to="/cars" className={primary}>Browse cars <ArrowRight className="size-4" /></Link>
            {user ? (
              <Link to="/bookings" className="inline-flex h-12 items-center rounded-full border border-white/30 px-6 text-sm font-medium text-white transition hover:bg-white/10">
                My bookings
              </Link>
            ) : (
              <button onClick={onRegister} className="inline-flex h-12 items-center rounded-full border border-white/30 px-6 text-sm font-medium text-white transition hover:bg-white/10">
                Create your account
              </button>
            )}
          </div>


          <HeroStats />
        </div>

        <BookingBar />
      </div>
    </section>
  );
}
