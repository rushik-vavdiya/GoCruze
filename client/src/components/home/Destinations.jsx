import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { destinationImages } from "../../data/images.js";
import SectionHeading from "./SectionHeading.jsx";

// Each tile opens the car list with a trip-style search.
const places = [
  { name: "Coastal drives", tag: "Beaches and sea roads", image: destinationImages.coast, search: "SUV", span: "lg:col-span-2 lg:row-span-2" },
  { name: "Hill escapes", tag: "Mountain weekends", image: destinationImages.mountains, search: "Thar", span: "" },
  { name: "Heritage trails", tag: "Forts, palaces and old cities", image: destinationImages.heritage, search: "Sedan", span: "" },
  { name: "Open highways", tag: "Long, easy road trips", image: destinationImages.highway, search: "City", span: "" },
  { name: "Lake getaways", tag: "Quiet, scenic stays", image: destinationImages.lake, search: "Innova", span: "" },
];

// Photo-led bento grid: one big tile and four smaller ones.
export default function Destinations() {
  return (
    <section className="mx-auto max-w-[1700px] px-5 py-14 sm:px-8 sm:py-24">
      <SectionHeading eyebrow="Where to next" title="Pick a mood, we'll find the car" text="The journeys our customers book most." />
      <div className="mt-10 grid auto-rows-[220px] grid-cols-2 gap-3 sm:auto-rows-[260px] sm:gap-5 lg:grid-cols-4">
        {places.map((p) => (
          <Link
            key={p.name}
            to={`/cars?search=${encodeURIComponent(p.search)}`}
            className={`group relative isolate col-span-1 flex flex-col justify-end overflow-hidden rounded-3xl bg-stone-800 p-4 text-white sm:p-6 ${p.span} ${p.span ? "col-span-2 row-span-2" : ""}`}
          >
            <img src={p.image} alt={p.name} loading="lazy" decoding="async" className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-stone-950/85 via-stone-950/15 to-transparent transition group-hover:from-stone-950/95" />
            <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/20 backdrop-blur transition duration-300 group-hover:rotate-45 group-hover:bg-amber-400 group-hover:text-stone-900 sm:top-5 sm:right-5 sm:size-11">
              <ArrowUpRight className="size-4 sm:size-5" aria-hidden="true" />
            </span>
            <p className="text-[11px] font-medium tracking-[0.14em] text-amber-300 uppercase sm:text-xs">{p.tag}</p>
            <h3 className={`mt-1 font-display leading-tight ${p.span ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}>{p.name}</h3>
          </Link>
        ))}
      </div>
    </section>
  );
}
