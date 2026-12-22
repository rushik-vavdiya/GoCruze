import { useEffect, useState } from "react";
import { getStats } from "../../api/stats.api.js";

const number = (n) => (n ?? 0).toLocaleString("en-IN");

// Real numbers from the server. Shows dashes while loading or if the server is down.
export default function Stats({ className = "pt-40 sm:pt-32" }) {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    getStats().then(setStats).catch(() => setStats({}));
  }, []);

  const items = [
    { value: stats?.cars, label: "Cars ready to go" },
    { value: stats?.locations, label: "Pickup points" },
    { value: stats?.trips, label: "Trips booked" },
    { value: stats?.rating, label: stats?.reviews ? `Average rating (${number(stats.reviews)} reviews)` : "Average rating", rating: true },
  ];

  return (
    <section className={`mx-auto max-w-[1700px] px-5 sm:px-8 ${className}`}>
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl bg-stone-200 text-center shadow-[0_20px_45px_-30px_rgba(28,25,23,0.35)] ring-1 ring-stone-200 sm:grid-cols-4">
        {items.map((s) => (
          <div key={s.label} className="bg-white px-3 py-7 sm:py-9">
            <dt className="font-display text-4xl text-stone-900 sm:text-5xl">
              {s.value == null ? <span className="text-stone-300">–</span> : s.rating ? (s.value || "–") : number(s.value)}
            </dt>
            <dd className="mt-1 text-sm text-stone-500">{s.label}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
