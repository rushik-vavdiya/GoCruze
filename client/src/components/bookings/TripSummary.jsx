import { Gauge } from "lucide-react";
import { formatRupees } from "../../utils/format.js";

// Price of a per-km trip. Same rules as the server: km × rate, at least the minimum charge, plus driver allowance.
export function perKmPrice(booking, km) {
  const kmCharge = Math.round(km * booking.ratePaise);
  const minimum = booking.minimumBlockPaise || booking.ratePaise;
  const ride = Math.max(minimum, kmCharge);
  const allowance = (booking.allowancePaise || 0) * booking.days;
  return { kmCharge, minimum, ride, allowance, total: ride + allowance };
}

function MeterPhoto({ label, image, reading }) {
  if (!image?.url) return null;
  return (
    <a href={image.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-stone-200 bg-white">
      <img loading="lazy" src={image.url} alt={`${label} meter photo`} className="aspect-[4/3] w-full object-cover" />
      <span className="block px-3 py-2 text-xs text-stone-600">
        {label}: <span className="font-medium text-stone-900">{reading} km</span>
      </span>
    </a>
  );
}

// Meter photos, kilometres and final amount of a per-km booking.
export default function TripSummary({ booking }) {
  if (booking.pricingType !== "perKm") return null;

  const finished = booking.actualKm !== null && booking.actualKm !== undefined && booking.finalPaise !== null && booking.finalPaise !== undefined;
  const price = finished ? perKmPrice(booking, booking.actualKm) : null;

  return (
    <section className="mt-4 rounded-xl border border-stone-200 bg-stone-50 p-4" aria-label="Per km trip details">
      <h4 className="flex items-center gap-2 text-sm font-medium text-stone-900">
        <Gauge className="size-4 text-amber-600" aria-hidden="true" />
        Per km trip
      </h4>

      {!booking.tripStartedAt && !finished && (
        <p className="mt-2 text-sm text-stone-600">
          {formatRupees(booking.ratePaise)} per km. The final amount is calculated from the kilometres driven when the trip ends.
          {booking.estimatedKm > 0 && ` Estimated distance: ${booking.estimatedKm} km.`}
        </p>
      )}

      {booking.tripStartedAt && !finished && (
        <p className="mt-2 text-sm text-stone-600">Trip started at {booking.startOdometer} km on the meter. The final amount is calculated when the trip ends.</p>
      )}

      {(booking.startMeterImage?.url || booking.endMeterImage?.url) && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          <MeterPhoto label="Start" image={booking.startMeterImage} reading={booking.startOdometer} />
          <MeterPhoto label="End" image={booking.endMeterImage} reading={booking.endOdometer} />
        </div>
      )}

      {finished && (
        <dl className="mt-3 space-y-1.5 text-sm">
          <div className="flex justify-between text-stone-600">
            <dt>Kilometres driven ({booking.endOdometer} − {booking.startOdometer})</dt>
            <dd className="font-medium text-stone-900">{booking.actualKm}&nbsp;km</dd>
          </div>
          <div className="flex justify-between text-stone-600">
            <dt>{booking.actualKm} km × {formatRupees(booking.ratePaise)}</dt>
            <dd>{formatRupees(price.kmCharge)}</dd>
          </div>
          {price.kmCharge < price.minimum && (
            <div className="flex justify-between text-stone-600">
              <dt>Minimum charge applied</dt>
              <dd>{formatRupees(price.minimum)}</dd>
            </div>
          )}
          {price.allowance > 0 && (
            <div className="flex justify-between text-stone-600">
              <dt>Driver allowance × {booking.days} {booking.days === 1 ? "day" : "days"}</dt>
              <dd>{formatRupees(price.allowance)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-semibold text-stone-900">
            <dt>Amount to pay</dt>
            <dd>{formatRupees(booking.finalPaise)}</dd>
          </div>
        </dl>
      )}

      {booking.tripNote && <p className="mt-3 text-xs text-stone-500">Note: {booking.tripNote}</p>}
    </section>
  );
}
