import { Link, useLocation } from "react-router-dom";
import { CalendarDays, CarFront, CheckCircle2, FileCheck, MapPin, Phone } from "lucide-react";
import { formatRupees } from "../utils/format.js";

const show = (value) =>
  new Date(value).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

const steps = [
  { icon: FileCheck, title: "Keep your documents ready", text: "Bring your driving licence and a photo ID to pickup." },
  { icon: Phone, title: "We may contact you", text: "Our team may call you to confirm the pickup time. You pay at our office when you collect the car." },
  { icon: MapPin, title: "Collect your car", text: "Go to the pickup location on your start date, or meet your driver there." },
];

// Confirmation shown after a booking. The booking and car details come from the booking form.
export default function BookingSuccess() {
  const { state } = useLocation();
  const booking = state?.booking;
  const car = state?.car;

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center sm:px-8">
        <h1 className="font-display text-4xl text-stone-900">Your bookings</h1>
        <p className="mt-3 text-stone-600">Open My bookings to see your confirmed trips.</p>
        <Link to="/bookings" className="mt-8 inline-flex h-11 items-center rounded-lg bg-stone-900 px-5 text-sm font-medium text-white hover:bg-stone-700">
          View my bookings
        </Link>
      </div>
    );
  }

  const address = car?.address;
  const place = [address?.city, address?.state].filter(Boolean).join(", ");
  const reference = String(booking._id || "").slice(-6).toUpperCase();

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
      <div className="text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-8" aria-hidden="true" />
        </span>
        <p className="mt-6 text-xs font-medium tracking-[0.2em] text-amber-700 uppercase">Booking confirmed</p>
        <h1 className="mt-2 font-display text-4xl text-stone-900 sm:text-5xl">You're all set for your trip.</h1>
        {reference && <p className="mt-3 text-sm text-stone-500">Booking reference <span className="font-medium text-stone-900">#{reference}</span></p>}
      </div>

      <div className="mt-10 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="grid sm:grid-cols-[240px_1fr]">
          <div className="aspect-[4/3] bg-stone-200 sm:aspect-auto">
            {car?.image ? (
              <img loading="lazy" src={car.image} alt={car.displayName} className="h-full w-full object-cover" />
            ) : (
              <div className="grid h-full min-h-40 place-items-center text-stone-400"><CarFront className="size-10" aria-hidden="true" /></div>
            )}
          </div>
          <div className="p-6">
            <h2 className="font-display text-3xl text-stone-900">{car?.displayName || "Your car"}</h2>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="inline-flex items-center gap-1.5 text-stone-500"><CalendarDays className="size-4" aria-hidden="true" /> Dates</dt>
                <dd className="mt-1 font-medium text-stone-900">{show(booking.startDate)} → {show(booking.endDate)}</dd>
                <dd className="text-xs text-stone-500">{booking.days} {booking.days === 1 ? "day" : "days"}</dd>
              </div>
              <div>
                <dt className="inline-flex items-center gap-1.5 text-stone-500"><MapPin className="size-4" aria-hidden="true" /> Pickup</dt>
                <dd className="mt-1 font-medium text-stone-900">{car?.location || "See booking details"}</dd>
                {place && <dd className="text-xs text-stone-500">{place}</dd>}
              </div>
              <div>
                <dt className="text-stone-500">Pickup time</dt>
                <dd className="mt-1 font-medium text-stone-900">{booking.pickupTime}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Driving option</dt>
                <dd className="mt-1 font-medium text-stone-900">{booking.drivingOption === "driver" ? "With driver" : "Self drive"}</dd>
              </div>
              <div>
                <dt className="text-stone-500">{booking.pricingType === "perKm" ? "Minimum charge" : "Total"}</dt>
                <dd className="mt-1 text-lg font-semibold text-stone-900">{formatRupees(booking.estimatedPaise)}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <section className="mt-10" aria-labelledby="next-steps">
        <h2 id="next-steps" className="font-display text-3xl text-stone-900">What happens next</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-lg bg-amber-100 text-amber-700"><Icon className="size-5" aria-hidden="true" /></span>
                <span className="font-display text-2xl text-stone-300">0{index + 1}</span>
              </div>
              <h3 className="mt-4 text-[15px] font-medium text-stone-900">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-stone-500">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to="/bookings" className="inline-flex h-12 items-center justify-center rounded-lg bg-stone-900 px-6 text-sm font-medium text-white hover:bg-stone-700">
          View my bookings
        </Link>
        <Link to="/cars" className="inline-flex h-12 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-sm font-medium text-stone-900 hover:bg-stone-50">
          Browse more cars
        </Link>
      </div>
    </div>
  );
}
