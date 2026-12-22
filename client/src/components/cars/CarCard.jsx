import { Link } from "react-router-dom";
import { CarFront, Heart, Fuel, MapPin, Settings2, Users } from "lucide-react";
import { formatRupees } from "../../utils/format.js";
import AvailabilityBadge from "./AvailabilityBadge.jsx";
import { capitalize, shownPlan } from "./filterOptions.js";
import { useWishlist } from "../../context/WishlistContext.js";
import { imageUrl } from "../../utils/image.js";

// Car card for lists. `drive` picks the price for that driving option. `query` is added to the detail link.
export default function CarCard({ car, drive = "", query = "" }) {
  const plan = shownPlan(car, drive);
  const { isSaved, toggle } = useWishlist();
  const saved = isSaved(car._id);
  const bookable = car.availability === "available";
  const link = `/cars/${car._id}${query ? `?${query}` : ""}`;

  return (
    <article className="group relative flex flex-col">
      <Link to={link} className="relative block aspect-[4/3] overflow-hidden rounded-3xl bg-stone-200" tabIndex={-1} aria-hidden="true">
        {car.images?.[0]?.url ? (
          <img
            src={imageUrl(car.images[0].url, 800)}
            alt=""
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${bookable ? "" : "grayscale"}`}
          />
        ) : (
          <div className="grid h-full place-items-center text-stone-400">
            <CarFront className="size-10" aria-hidden="true" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-stone-950/40 to-transparent" />
        {car.categoryId?.name && (
          <span className="absolute top-4 left-4 rounded-full bg-stone-950/70 px-3 py-1 text-xs font-medium tracking-wide text-white backdrop-blur">
            {car.categoryId.name}
          </span>
        )}
        <AvailabilityBadge value={car.availability} className="absolute bottom-3.5 left-4 bg-white/95" />
      </Link>

      <button
        type="button"
        onClick={() => toggle(car._id)}
        aria-label={saved ? "Remove from saved cars" : "Save this car"}
        aria-pressed={saved}
        className="absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-white/90 text-stone-700 transition hover:bg-white"
      >
        <Heart className={`size-4 ${saved ? "fill-red-500 text-red-500" : ""}`} aria-hidden="true" />
      </button>

      <div className="px-1 pt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="truncate font-display text-2xl leading-tight text-stone-900">
              <Link to={link} className="-my-2 block truncate py-2 hover:underline focus-visible:outline-2 focus-visible:outline-amber-500">{car.displayName}</Link>
            </h3>
            {car.locationId?.name && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-stone-500">
                <MapPin className="size-3.5" aria-hidden="true" />
                {car.locationId.name} · {car.year}
              </p>
            )}
          </div>
          <div className="shrink-0 text-right">
            {plan ? (
              <p>
                <span className="block text-lg leading-tight font-semibold text-stone-900">{formatRupees(plan.ratePaise)}</span>
                <span className="text-xs text-stone-500">{plan.pricingType === "daily" ? "per day" : "per km"}</span>
              </p>
            ) : (
              <p className="text-sm text-stone-500">On request</p>
            )}
          </div>
        </div>

        <ul className="mt-4 flex items-center gap-4 border-t border-stone-200 pt-3.5 text-xs text-stone-600">
          <li className="inline-flex items-center gap-1.5"><Users className="size-3.5 text-stone-400" aria-hidden="true" />{car.seats} seats</li>
          <li className="inline-flex items-center gap-1.5"><Fuel className="size-3.5 text-stone-400" aria-hidden="true" />{capitalize(car.fuel)}</li>
          <li className="inline-flex items-center gap-1.5"><Settings2 className="size-3.5 text-stone-400" aria-hidden="true" />{capitalize(car.transmission)}</li>
        </ul>
      </div>
    </article>
  );
}
