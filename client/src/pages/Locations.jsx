import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, CarFront, Clock, KeyRound, MapPin, Navigation, Phone, Search } from "lucide-react";
import * as locationApi from "../api/location.api.js";
import { pageImages } from "../data/images.js";
import { CONTACT } from "../config/app.js";
import EmptyState, { ErrorState } from "../components/ui/EmptyState.jsx";
import { getErrorMessage } from "../utils/errors.js";

// Free Google Maps embed (no key needed), centred on the chosen pickup point.
// It fills any container size, so it also works on small phones.
function mapSrc([lng, lat]) {
  return `https://maps.google.com/maps?q=${lat},${lng}&z=15&output=embed`;
}

// Our locations are open 7 am to 10 pm
const openNow = () => {
  const hour = new Date().getHours();
  return hour >= 7 && hour < 22;
};

const directionsUrl = (l) => `https://www.google.com/maps/dir/?api=1&destination=${l.coordinates[1]},${l.coordinates[0]}`;

const steps = [
  { icon: CalendarCheck, title: "Book online", text: "Pick the car, dates and a pickup time." },
  { icon: MapPin, title: "Visit the location", text: "Come to the pickup point you chose." },
  { icon: KeyRound, title: "Collect the keys", text: "Show your licence and ID, pay at the counter and go." },
];

const hasCoords = (l) => Array.isArray(l.coordinates) && l.coordinates.length === 2;

export default function Locations() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [state, setState] = useState("All");
  const [selectedId, setSelectedId] = useState(null);

  function load() {
    setLoading(true);
    setError("");
    locationApi
      .getLocations({ limit: 100 })
      .then((result) => setLocations(result.items.filter((l) => l.active !== false)))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }
  useEffect(load, []);

  const states = useMemo(() => ["All", ...new Set(locations.map((l) => l.address.state))], [locations]);
  const totalCars = locations.reduce((sum, l) => sum + (l.carCount || 0), 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return locations.filter(
      (l) =>
        (state === "All" || l.address.state === state) &&
        (!q || `${l.name} ${l.address.city} ${l.address.state} ${l.address.pincode}`.toLowerCase().includes(q)),
    );
  }, [locations, query, state]);

  const selected = visible.find((l) => l._id === selectedId) || visible.find(hasCoords);

  const open = openNow();

  return (
    <>
      {/* Hero: dark panel on the left, photo fading in from the right, search inside */}
      <section className="relative isolate overflow-hidden bg-stone-950 text-white">
        <div className="absolute inset-0 -z-10 lg:left-auto lg:w-[62%] lg:[mask-image:linear-gradient(to_right,transparent,#000_45%)]">
          <img src={pageImages.locations} alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover opacity-50 lg:opacity-100" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950 via-stone-950/20 to-stone-950/50" />
        <div className="absolute -top-40 -left-40 -z-10 size-[34rem] rounded-full bg-amber-500/15 blur-[130px]" />
        <div className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8 sm:py-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-medium tracking-[0.16em] text-amber-300 uppercase backdrop-blur">
            <span className={`size-2 rounded-full ${open ? "bg-emerald-400" : "bg-stone-400"}`} aria-hidden="true" />
            {open ? "Open now · until 10 pm" : "Closed now · opens 7 am"}
          </p>
          <h1 className="mt-6 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Find a pickup point <span className="italic text-amber-400">near you.</span>
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-stone-300">
            See every location, the cars waiting there, and get directions in one tap.
          </p>

          <div className="mt-9 flex max-w-xl items-center gap-3 rounded-full bg-white p-2 pl-5 shadow-2xl">
            <Search className="size-5 shrink-0 text-stone-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search city, area or pincode"
              aria-label="Search locations"
              className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-stone-900 outline-none placeholder:text-stone-400"
            />
          </div>

          <dl className="mt-10 grid max-w-md grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-6">
            {[
              [locations.length || "–", "Locations"],
              [states.length > 1 ? states.length - 1 : "–", "States"],
              [totalCars || "–", "Cars ready"],
            ].map(([value, label]) => (
              <div key={label} className="px-4 first:pl-0">
                <dd className="font-display text-4xl leading-none text-white sm:text-5xl">{value}</dd>
                <dt className="mt-1.5 text-[13px] text-stone-300">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-[1700px] px-5 py-10 sm:px-8 sm:py-14">
        {/* State filter */}
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by state">
          {states.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setState(st)}
              aria-pressed={state === st}
              className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
                state === st ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"
              }`}
            >
              {st}
            </button>
          ))}
          {!loading && <span className="ml-auto hidden shrink-0 self-center text-sm text-stone-500 sm:block">{visible.length} {visible.length === 1 ? "location" : "locations"}</span>}
        </div>

        {error ? (
          <div className="mt-8"><ErrorState title="Could not load locations" text={error} onRetry={load} /></div>
        ) : loading ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="grid gap-4">{[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-3xl bg-stone-200" />)}</div>
            <div className="hidden h-[36rem] animate-pulse rounded-[2rem] bg-stone-200 lg:block" />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-8"><EmptyState icon={MapPin} title="No locations found" text="Try a different search or choose another state." /></div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-8">
            {/* Map first on phones, sticky on the right on desktop */}
            <div className="relative order-first min-w-0 overflow-hidden rounded-[2rem] bg-stone-200 shadow-[0_30px_70px_-40px_rgba(28,25,23,0.5)] ring-1 ring-stone-900/5 lg:sticky lg:top-24 lg:order-last">
              {selected && hasCoords(selected) ? (
                <div className="h-64 w-full sm:h-96 lg:h-[36rem]">
                  <iframe key={selected._id} title={`Map of ${selected.name}`} src={mapSrc(selected.coordinates)} width="100%" height="100%" style={{ width: "100%", height: "100%", border: 0 }} allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
                </div>
              ) : (
                <div className="grid h-64 place-items-center text-sm text-stone-500 sm:h-96 lg:h-[36rem]">Map not available for this location.</div>
              )}

              {selected && (
                <div className="border-t border-stone-200 bg-white p-4 sm:absolute sm:inset-x-5 sm:bottom-5 sm:rounded-2xl sm:border-0 sm:bg-white/95 sm:p-5 sm:shadow-xl sm:backdrop-blur">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-display text-2xl leading-tight text-stone-900">{selected.name}</p>
                      <p className="truncate text-sm text-stone-600">{selected.address.city}, {selected.address.state}{selected.address.pincode && ` ${selected.address.pincode}`}</p>
                    </div>
                    <div className="flex gap-2">
                      {hasCoords(selected) && (
                        <a href={directionsUrl(selected)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-amber-400 px-4 text-sm font-semibold text-stone-900 hover:bg-amber-300">
                          <Navigation className="size-4" aria-hidden="true" /> Directions
                        </a>
                      )}
                      <a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-stone-300 px-4 text-sm font-medium text-stone-800 hover:border-stone-900">
                        <Phone className="size-4" aria-hidden="true" /> Call
                      </a>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <ul className="min-w-0 space-y-4">
              {visible.map((l, index) => {
                const active = selected?._id === l._id;
                return (
                  <li key={l._id}>
                    <article className={`overflow-hidden rounded-3xl border bg-white transition ${active ? "border-amber-400 shadow-[0_18px_40px_-26px_rgba(28,25,23,0.45)] ring-2 ring-amber-400/30" : "border-stone-200 hover:border-stone-400"}`}>
                      <button
                        type="button"
                        onClick={() => { setSelectedId(l._id); window.matchMedia("(max-width: 1023px)").matches && window.scrollTo({ top: document.querySelector("iframe")?.getBoundingClientRect().top + scrollY - 90, behavior: "smooth" }); }}
                        className="flex w-full items-start gap-4 p-5 text-left sm:p-6"
                        aria-pressed={active}
                      >
                        <span className={`grid size-12 shrink-0 place-items-center rounded-2xl font-display text-xl transition ${active ? "bg-stone-900 text-amber-400" : "bg-stone-100 text-stone-500"}`}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-display text-2xl leading-tight text-stone-900 sm:text-[1.7rem]">{l.name}</span>
                          <span className="mt-1.5 flex items-start gap-1.5 text-sm text-stone-600">
                            <MapPin className="mt-0.5 size-4 shrink-0 text-stone-400" aria-hidden="true" />
                            <span>{[l.address.line1, l.address.city, l.address.state].filter(Boolean).join(", ")}{l.address.pincode && ` - ${l.address.pincode}`}</span>
                          </span>
                          <span className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 text-stone-700"><CarFront className="size-3.5" aria-hidden="true" /> {l.carCount || 0} {l.carCount === 1 ? "car" : "cars"}</span>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 text-stone-700"><Clock className="size-3.5" aria-hidden="true" /> 7 am – 10 pm</span>
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${open ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-500"}`}>
                              <span className={`size-1.5 rounded-full ${open ? "bg-emerald-500" : "bg-stone-400"}`} aria-hidden="true" /> {open ? "Open now" : "Closed"}
                            </span>
                          </span>
                        </span>
                      </button>

                      <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 bg-stone-50/70 px-5 py-3.5 sm:px-6">
                        <Link to={`/cars?location=${l._id}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-stone-900 px-5 text-sm font-medium text-white transition hover:bg-stone-700">
                          View cars <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                        {hasCoords(l) && (
                          <a href={directionsUrl(l)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 transition hover:border-stone-900">
                            <Navigation className="size-4" aria-hidden="true" /> Directions
                          </a>
                        )}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* How pickup works */}
      <section className="bg-stone-100/70">
        <div className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase"><span className="h-px w-8 bg-amber-500" aria-hidden="true" /> At the counter <span className="h-px w-8 bg-amber-500" aria-hidden="true" /></p>
            <h2 className="mt-4 font-display text-4xl leading-[1.1] text-stone-900 sm:text-6xl">Pickup is simple.</h2>
          </div>
          <ol className="mt-12 grid gap-4 sm:grid-cols-3 lg:gap-5">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="group relative overflow-hidden rounded-[2rem] border border-stone-200 bg-white p-7 transition duration-300 hover:-translate-y-1.5 hover:border-stone-900 hover:bg-stone-900 hover:shadow-[0_30px_60px_-30px_rgba(28,25,23,0.6)] sm:p-8">
                <span className="pointer-events-none absolute -top-4 right-4 font-display text-[7rem] leading-none text-stone-100 transition group-hover:text-white/10" aria-hidden="true">0{i + 1}</span>
                <span className="relative grid size-14 place-items-center rounded-2xl bg-amber-100 text-amber-700 transition group-hover:bg-amber-400 group-hover:text-stone-900"><Icon className="size-7" aria-hidden="true" /></span>
                <h3 className="relative mt-14 text-xl font-semibold text-stone-900 transition group-hover:text-white">{title}</h3>
                <p className="relative mt-3 text-[15px] leading-relaxed text-stone-600 transition group-hover:text-stone-300">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
