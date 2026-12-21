import { Link } from "react-router-dom";
import { CarFront, Fuel, MapPin, Settings2, Users } from "lucide-react";
import { formatRupees } from "../../utils/format.js";
import AvailabilityBadge from "./AvailabilityBadge.jsx";
import { capitalize, shownPlan } from "./filterOptions.js";
import { imageUrl } from "../../utils/image.js";

// Car card for lists. `drive` picks the price for that driving option. `query` is added to the detail link.
export default function CarCard({ car, drive = "", query = "" }) {
  const plan = shownPlan(car, drive);
  const bookable = car.availability === "available";
  const link = `/cars/${car._id}${query ? `?${query}` : ""}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-200">
        {car.images?.[0]?.url ? (
          <Link to={link} className="block h-full w-full" tabIndex={-1} aria-hidden="true">
            <img
              src={imageUrl(car.images[0].url, 800)}
              alt={car.displayName}
              loading="lazy"
              decoding="async"
              className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${bookable ? "" : "grayscale"}`}
            />
          </Link>
        ) : (
          <div className="grid h-full place-items-center text-stone-400">
            <CarFront className="size-10" aria-hidden="true" />
          </div>
        )}
        <AvailabilityBadge value={car.availability} className="absolute top-3 right-3 bg-white/95" />
        {car.categoryId?.name && (
          <span className="absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-stone-800">
            {car.categoryId.name}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[15px] font-medium text-stone-900">
            <Link to={link} className="hover:underline focus-visible:outline-2 focus-visible:outline-amber-500">{car.displayName}</Link>
          </h3>
          <span className="shrink-0 text-xs text-stone-500">{car.year}</span>
        </div>

        {car.locationId?.name && (
          <p className="mt-1 inline-flex items-center gap-1 text-xs text-stone-500">
            <MapPin className="size-3.5" aria-hidden="true" />
            {car.locationId.name}
          </p>
        )}

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
          <li className="inline-flex items-center gap-1"><Users className="size-3.5" aria-hidden="true" />{car.seats} seats</li>
          <li className="inline-flex items-center gap-1"><Fuel className="size-3.5" aria-hidden="true" />{capitalize(car.fuel)}</li>
          <li className="inline-flex items-center gap-1"><Settings2 className="size-3.5" aria-hidden="true" />{capitalize(car.transmission)}</li>
        </ul>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          {plan ? (
            <p>
              <span className="text-lg font-semibold text-stone-900">{formatRupees(plan.ratePaise)}</span>
              <span className="text-xs text-stone-500"> {plan.pricingType === "daily" ? "/ day" : "/ km"}</span>
            </p>
          ) : (
            <p className="text-sm text-stone-500">Price on request</p>
          )}
          <Link
            to={link}
            className="inline-flex min-h-10 items-center rounded-lg bg-stone-900 px-4 text-xs font-medium text-white transition hover:bg-stone-700"
          >
            {bookable ? "Book now" : "View"}
          </Link>
        </div>
      </div>
    </article>
  );
}
