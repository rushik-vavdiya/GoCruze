import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarDays, Check } from "lucide-react";
import * as tripApi from "../../api/trip.api.js";
import { formatRupees, tripDates } from "../../utils/format.js";
import SectionHeading from "./SectionHeading.jsx";

const photo = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;
const images = {
  trips: photo("1551632811-561732d1e306", 1400), // hiker on a mountain ridge
  helicopter: photo("1536617104673-acccdcc3dce3", 1600), // helicopter over green mountain
  convoy: photo("1708077806955-9a1f71619e57", 1600), // wedding cars with ribbons in a row
};

// Big photo card with a dark fade, a title, a few points and a button.
function Card({ to, image, position = "object-center", photoTop = false, tag, title, text, points = [], cta, className = "", children }) {
  const body = (
    <>
      <p className="inline-flex w-fit rounded-full bg-amber-400 px-3 py-1 text-xs font-semibold text-stone-900">{tag}</p>
      <h3 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">{title}</h3>
      <p className="mt-2 max-w-md text-[15px] text-stone-100">{text}</p>
      {points.length > 0 && (
        <ul className="mt-4 grid gap-1.5 text-sm text-stone-200 sm:grid-cols-2">
          {points.map((p) => <li key={p} className="flex items-center gap-2"><Check className="size-4 shrink-0 text-amber-400" aria-hidden="true" />{p}</li>)}
        </ul>
      )}
      {children}
      <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-stone-900 transition group-hover:bg-amber-400">{cta}</span>
    </>
  );
  const arrow = (
    <span className="absolute top-5 right-5 z-10 grid size-11 place-items-center rounded-full bg-white/15 backdrop-blur transition group-hover:bg-amber-400 group-hover:text-stone-900 sm:top-7 sm:right-7">
      <ArrowUpRight className="size-5" aria-hidden="true" />
    </span>
  );

  // Photo on top in its own box, text below on a plain dark panel: nothing covers the photo.
  if (photoTop) {
    return (
      <Link to={to} className={`group relative flex flex-col overflow-hidden rounded-3xl bg-stone-900 text-white ${className}`}>
        <div className="relative h-56 shrink-0 overflow-hidden sm:h-64">
          <img src={image} alt="" loading="lazy" decoding="async" className={`h-full w-full object-cover ${position} transition duration-700 group-hover:scale-105`} />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-stone-900 to-transparent" />
        </div>
        {arrow}
        <div className="flex flex-1 flex-col p-6 pt-2 sm:p-8 sm:pt-3">{body}</div>
      </Link>
    );
  }

  return (
    <Link to={to} className={`group relative isolate flex flex-col justify-end overflow-hidden rounded-3xl bg-stone-900 p-6 text-white sm:p-8 ${className}`}>
      <img src={image} alt="" loading="lazy" decoding="async" className={`absolute inset-0 -z-10 h-full w-full object-cover ${position} transition duration-700 group-hover:scale-105`} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950 via-stone-950/55 to-transparent" />
      {arrow}
      {body}
    </Link>
  );
}

// Home page: group trips (with the next trips), helicopter wedding entry and wedding convoy.
export default function Experiences() {
  const [trips, setTrips] = useState([]);
  useEffect(() => {
    tripApi.getTrips().then((r) => setTrips(r.items.filter((t) => !t.isClosed).slice(0, 3))).catch(() => {});
  }, []);

  return (
    <section className="bg-stone-950 py-14 sm:py-20">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <div className="[&_h2]:text-white [&_p]:text-stone-300 [&_p:first-child]:text-amber-400">
          <SectionHeading eyebrow="Beyond the rental" title="Trips, weddings and big days" text="Join a group trip, arrive by helicopter, or lead a wedding convoy. We plan it, you enjoy it." />
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-[1.25fr_1fr] lg:gap-6">
          <Card to="/trips" image={images.trips} tag="Group trips" title="Travel together, drive happy" text="Planned routes, fixed dates and limited seats. Pick a trip and book your seats." cta="See all trips" className="min-h-[520px] lg:row-span-2 lg:min-h-[640px]">
            {trips.length > 0 && (
              <ul className="mt-5 space-y-2">
                {trips.map((t) => (
                  <li key={t._id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-4 py-3 text-sm backdrop-blur">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{t.title}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-300"><CalendarDays className="size-3.5" aria-hidden="true" />{tripDates(t)} · {t.seatsLeft} seats left</span>
                    </span>
                    <span className="shrink-0 font-semibold text-amber-300">{formatRupees(t.pricePerMember * 100)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card to="/helicopter" image={images.helicopter} position="object-[50%_25%]" tag="Weddings" title="Helicopter entry" text="Arrive from the sky on your big day, with licensed operators and ground crew." points={["Vidaai and entry flights", "Permissions handled"]} cta="View packages" position="object-[50%_15%]" className="min-h-[380px]" />
          <Card to="/convoy" image={images.convoy} tag="Weddings" title="Wedding convoy" text="A line of decorated cars with drivers for the baraat and the guests." points={["Ready-made packages", "Flower decoration"]} cta="View packages" className="min-h-[380px]" />
        </div>
      </div>
    </section>
  );
}
