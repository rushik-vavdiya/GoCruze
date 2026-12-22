import { Link } from "react-router-dom";
import { CalendarDays, CarFront, MapPin } from "lucide-react";
import Button from "../ui/Button.jsx";
import { formatRupees, paymentSummary } from "../../utils/format.js";
import TripSummary from "./TripSummary.jsx";
import { imageUrl } from "../../utils/image.js";


const badge = {
  confirmed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  cancelled: "bg-stone-100 text-stone-600 ring-stone-500/20",
  completed: "bg-sky-50 text-sky-700 ring-sky-600/20",
};

const show = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// One booking in My bookings. `onCancel(booking)` asks for confirmation before cancelling.
export default function BookingItem({ booking, onCancel }) {
  const car = booking.carId;
  const today = new Date().toISOString().slice(0, 10);
  const canCancel = booking.status === "confirmed" && !booking.tripStartedAt && String(booking.endDate).slice(0, 10) >= today;
  const pay = paymentSummary(booking);
  const hasFinal = booking.finalPaise !== null && booking.finalPaise !== undefined;

  return (
    <li className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm transition hover:shadow-md">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
      <div className="grid h-32 w-full shrink-0 place-items-center overflow-hidden rounded-xl bg-stone-200 text-stone-400 sm:w-48">
        {car?.images?.[0] ? (
          <img loading="lazy" decoding="async" src={imageUrl(car.images[0].url, 500)} alt={car.displayName || "Car"} className="h-full w-full object-cover" />
        ) : (
          <CarFront className="size-8" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {car?._id ? (
            <Link to={`/cars/${car._id}`} className="inline-flex min-h-11 items-center text-base font-medium text-stone-900 hover:underline">{car.displayName || "Car"}</Link>
          ) : (
            <h3 className="text-base font-medium text-stone-900">{car?.displayName || "Car removed"}</h3>
          )}
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${badge[booking.status] || badge.cancelled}`}>
            {booking.status}
          </span>
        </div>
        <p className="mt-2 inline-flex items-center gap-2 text-sm text-stone-600">
          <CalendarDays className="size-4 text-stone-400" aria-hidden="true" />
          {show(booking.startDate)} → {show(booking.endDate)} · {booking.days} {booking.days === 1 ? "day" : "days"}
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
          <span>{booking.drivingOption === "driver" ? "With driver" : "Self drive"}</span>
          {car?.locationId?.name && (
            <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden="true" /> Pickup: {car.locationId.name}</span>
          )}
          <span className={pay.status === "paid" ? "font-medium text-emerald-700" : "text-stone-500"}>{pay.status === "paid" ? "Paid" : pay.status === "partial" ? `Paid ${formatRupees(pay.paid)}` : "Pay at office"}</span>
          {booking.pickupTime && <span>Pickup {booking.pickupTime}</span>}
          <span>Ref #{String(booking._id).slice(-6).toUpperCase()}</span>
          <span>{booking.pricingType === "perKm" ? "Per km" : "Per day"}</span>
          {booking.tripStartedAt && booking.status === "confirmed" && <span className="font-medium text-amber-700">Trip in progress</span>}
        </p>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-stone-100 pt-4 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
        <p className="text-lg font-semibold text-stone-900">
          {formatRupees(pay.total)}
          {booking.pricingType === "perKm" && (
            <span className="block text-right text-xs font-normal text-stone-500">{hasFinal ? "final amount" : "estimate"}</span>
          )}
        </p>
        <Link to={`/bookings/${booking._id}/invoice`} className="inline-flex min-h-11 items-center text-sm font-medium text-stone-700 underline hover:text-stone-900">
          View invoice
        </Link>
        {canCancel && (
          <Button variant="secondary" size="sm" onClick={() => onCancel(booking)}>
            Cancel booking
          </Button>
        )}
      </div>
      </div>

      <TripSummary booking={booking} />
    </li>
  );
}
