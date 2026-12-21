import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import * as carApi from "../../api/car.api.js";
import CarCard from "../cars/CarCard.jsx";
import { SkeletonCards } from "../ui/Skeleton.jsx";
import EmptyState, { ErrorState } from "../ui/EmptyState.jsx";
import SectionHeading from "./SectionHeading.jsx";
import { getErrorMessage } from "../../utils/errors.js";

const COUNT = 8;

// Shows real cars from the API, newest first.
export default function FeaturedCars() {
  const [cars, setCars] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    setCars(null);
    carApi
      .getCars()
      .then((result) => setCars(result.items.filter((car) => car.status === "available").slice(0, COUNT)))
      .catch((err) => {
        setError(getErrorMessage(err));
        setCars([]);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section id="cars" className="scroll-mt-20 bg-white py-20">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="Popular rides" title="Hand-picked and ready" text="Every car is cleaned, inspected and insured before each trip." />
          <Link to="/cars" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-stone-900 hover:underline">
            View all cars <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10">
          {error ? (
            <ErrorState title="Could not load cars" text={error} onRetry={load} />
          ) : cars === null ? (
            <div className="[&>div]:lg:grid-cols-4">
              <SkeletonCards count={4} />
            </div>
          ) : cars.length === 0 ? (
            <EmptyState title="No cars yet" text="Cars will appear here once they are added to the fleet." />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {cars.map((car) => (
                <CarCard key={car._id} car={car} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
