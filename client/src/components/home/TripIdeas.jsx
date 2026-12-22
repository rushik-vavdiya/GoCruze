import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Fuel, Users } from "lucide-react";
import * as carApi from "../../api/car.api.js";
import { imageUrl } from "../../utils/image.js";
import { formatRupees } from "../../utils/format.js";
import Skeleton from "../ui/Skeleton.jsx";
import SectionHeading from "./SectionHeading.jsx";

// Each trip is matched with a real car from your fleet (found by model name, or the first car of that category).
const ideas = [
  { title: "Weekend getaway", text: "Hills, highways and room for the bags.", pick: "Thar", category: "SUV" },
  { title: "Long road trip", text: "Comfortable, efficient and easy on fuel.", pick: "City", category: "Sedan" },
  { title: "Family holiday", text: "Seven seats and space for everyone.", pick: "Innova", category: "MUV" },
  { title: "City and business", text: "Easy to park and quick in traffic.", pick: "Swift", category: "Hatchback" },
];

const categoryName = (car) => (car.categoryId && typeof car.categoryId === "object" ? car.categoryId.name : "");
const dailyRate = (car) => car.plans?.find((p) => p.pricingType === "daily" && p.isActive !== false)?.ratePaise;

function findCar(cars, idea) {
  const withPhoto = cars.filter((c) => c.images?.[0]?.url);
  return (
    withPhoto.find((c) => c.displayName?.toLowerCase().includes(idea.pick.toLowerCase())) ||
    withPhoto.find((c) => categoryName(c).toLowerCase() === idea.category.toLowerCase())
  );
}

export default function TripIdeas() {
  const [cars, setCars] = useState(null);

  useEffect(() => {
    carApi.getCars().then((r) => setCars(r.items)).catch(() => setCars([]));
  }, []);

  const cards = cars ? ideas.map((idea) => ({ idea, car: findCar(cars, idea) })).filter((c) => c.car) : null;
  if (cards && cards.length === 0) return null;

  return (
    <section className="bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-[1700px] px-5 sm:px-8">
        <SectionHeading eyebrow="Plan your trip" title="Match the car to the journey" text="Tell us the kind of trip, and start with a car that suits it." />
        <div className="-mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4 lg:gap-5 [&::-webkit-scrollbar]:hidden">
          {!cards
            ? [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[26rem] w-[82%] max-w-[340px] shrink-0 rounded-3xl sm:w-auto sm:max-w-none" />)
            : cards.map(({ idea, car }) => {
                const rate = dailyRate(car);
                return (
                  <Link
                    key={idea.title}
                    to={`/cars/${car._id}`}
                    className="group flex w-[82%] max-w-[340px] shrink-0 snap-start flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_28px_50px_-28px_rgba(28,25,23,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 sm:w-auto sm:max-w-none"
                  >
                    <div className="relative overflow-hidden bg-stone-200">
                      <span className="absolute top-4 left-4 z-10 inline-flex rounded-full bg-white px-3 py-1 text-xs font-medium text-stone-700 shadow-sm">{idea.title}</span>
                      <img
                        src={imageUrl(car.images[0].url, 700)}
                        alt={car.displayName}
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <p className="text-sm text-stone-600">{idea.text}</p>
                      <h3 className="mt-3 font-display text-3xl leading-tight text-stone-900">{car.displayName}</h3>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-stone-700">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5"><Users className="size-3.5" aria-hidden="true" /> {car.seats} seats</span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1.5 capitalize"><Fuel className="size-3.5" aria-hidden="true" /> {car.fuel}</span>
                      </div>
                      <div className="mt-auto flex items-end justify-between pt-5">
                        <p className="text-sm text-stone-500">
                          {rate ? (<>from <span className="text-lg font-semibold text-stone-900">{formatRupees(rate)}</span>/day</>) : "View details"}
                        </p>
                        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-700">
                          View car <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
        </div>
      </div>
    </section>
  );
}
