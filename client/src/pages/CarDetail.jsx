import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft, Check, ChevronRight, Fuel, MapPin, Palette, Settings2, Users } from "lucide-react";
import * as carApi from "../api/car.api.js";
import AvailabilityBadge from "../components/cars/AvailabilityBadge.jsx";
import BookingCard from "../components/cars/BookingCard.jsx";
import CarGallery from "../components/cars/CarGallery.jsx";
import MobileBookingBar from "../components/cars/MobileBookingBar.jsx";
import SimilarCars from "../components/cars/SimilarCars.jsx";
import NumberPlate from "../components/admin/NumberPlate.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import EmptyState, { ErrorState } from "../components/ui/EmptyState.jsx";
import { getErrorMessage } from "../utils/errors.js";

const capitalize = (text = "") => (text === "cng" ? "CNG" : text.charAt(0).toUpperCase() + text.slice(1));

// Car page with photos, specifications, pickup location, booking form and similar cars.
export default function CarDetail() {
  const { id } = useParams();
  const { search } = useLocation();
  const [car, setCar] = useState(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setCar(null);
    setMissing(false);
    setError("");
    carApi
      .getCar(id)
      .then((result) => setCar(result.car))
      .catch((err) => {
        if (err.response?.status === 404 || err.response?.status === 400) setMissing(true);
        else setError(getErrorMessage(err));
      });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (car) document.title = `${car.displayName} | Car Rental`;
  }, [car]);

  if (missing) {
    return (
      <div className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8">
        <EmptyState
          title="Car not found"
          text="This car may have been removed, or the link is incorrect."
          action={<Link to="/cars" className="inline-flex h-11 items-center rounded-lg bg-stone-900 px-5 text-sm font-medium text-white hover:bg-stone-700">Back to all cars</Link>}
        />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-[1700px] px-5 py-16 sm:px-8">
        <ErrorState title="Could not load this car" text={error} onRetry={load} />
      </div>
    );
  }

  if (!car) {
    return (
      <div className="mx-auto grid max-w-[1700px] gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_400px]" role="status" aria-label="Loading car">
        <div className="space-y-4">
          <Skeleton className="aspect-[16/10] w-full" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-24 w-full" />
        </div>
        <Skeleton className="h-[480px] w-full" />
      </div>
    );
  }

  const specs = [
    { icon: Users, label: "Seats", value: car.seats },
    { icon: Fuel, label: "Fuel", value: capitalize(car.fuel) },
    { icon: Settings2, label: "Gearbox", value: capitalize(car.transmission) },
    ...(car.colour ? [{ icon: Palette, label: "Colour", value: car.colour }] : []),
  ];

  const location = car.locationId;
  const address = location?.address;
  const addressLine = [address?.city, address?.state, address?.country].filter(Boolean).join(", ");

  return (
    <div className="mx-auto max-w-[1700px] px-5 pt-8 pb-28 sm:px-8 lg:pb-12">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm text-stone-500">
        <Link to="/" className="py-1.5 hover:text-stone-900">Home</Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <Link to="/cars" className="py-1.5 hover:text-stone-900">Cars</Link>
        <ChevronRight className="size-3.5" aria-hidden="true" />
        <span className="text-stone-900" aria-current="page">{car.displayName}</span>
      </nav>

      <Link to="/cars" className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900 sm:hidden">
        <ArrowLeft className="size-4" aria-hidden="true" /> All cars
      </Link>

      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0">
          <CarGallery images={car.images || []} name={car.displayName} />

          <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.16em] text-amber-700 uppercase">{[car.categoryId?.name, car.year].filter(Boolean).join(" · ")}</p>
              <h1 className="mt-1 font-display text-4xl leading-tight text-stone-900 sm:text-5xl">{car.displayName}</h1>
              {location && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-stone-600">
                  <MapPin className="size-4" aria-hidden="true" />
                  {location.name}
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <AvailabilityBadge value={car.availability} />
              <NumberPlate value={car.registration} />
            </div>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {specs.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-[0_8px_24px_-18px_rgba(28,25,23,0.3)] transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md">
                <span className="grid size-9 place-items-center rounded-xl bg-amber-50 text-amber-700">
                  <Icon className="size-4.5" aria-hidden="true" />
                </span>
                <dt className="mt-3 text-xs text-stone-500">{label}</dt>
                <dd className="text-[15px] font-medium text-stone-900">{value}</dd>
              </div>
            ))}
          </dl>

          {car.description && (
            <section className="mt-10">
              <h2 className="font-display text-3xl text-stone-900">About this car</h2>
              <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-stone-600">{car.description}</p>
            </section>
          )}

          {car.features?.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-3xl text-stone-900">Features</h2>
              <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-3">
                {car.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 rounded-xl border border-stone-200/80 bg-white px-3 py-3 text-sm sm:gap-2.5 sm:px-4 text-stone-700 transition hover:border-stone-300 hover:shadow-sm">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700">
                      <Check className="size-3.5" aria-hidden="true" />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {location && (
            <section className="mt-10">
              <h2 className="font-display text-3xl text-stone-900">Pickup location</h2>
              <div className="mt-4 flex items-start gap-4 rounded-2xl border border-stone-200/80 bg-white p-5 shadow-[0_8px_24px_-18px_rgba(28,25,23,0.3)]">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700">
                  <MapPin className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-medium text-stone-900">{location.name}</p>
                  {addressLine && <p className="mt-1 text-sm text-stone-500">{addressLine}</p>}
                  {location.description && <p className="mt-2 text-sm text-stone-600">{location.description}</p>}
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="hidden lg:sticky lg:top-24 lg:block lg:h-fit">
          <BookingCard car={car} search={search} />
        </div>
      </div>

      <SimilarCars car={car} />
      <MobileBookingBar car={car} search={search} />
    </div>
  );
}
