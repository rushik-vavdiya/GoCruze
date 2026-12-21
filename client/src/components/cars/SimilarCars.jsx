import { useEffect, useState } from "react";
import * as carApi from "../../api/car.api.js";
import CarCard from "./CarCard.jsx";
import { SkeletonCards } from "../ui/Skeleton.jsx";
import { idOf } from "./filterOptions.js";

// Up to three other available cars from the same category.
export default function SimilarCars({ car }) {
  const [items, setItems] = useState(null);

  useEffect(() => {
    carApi
      .getCars({ status: "available" })
      .then((result) => {
        const others = result.items.filter((item) => item._id !== car._id && item.status === "available");
        const sameCategory = others.filter((item) => idOf(item.categoryId) === idOf(car.categoryId));
        const rest = others.filter((item) => idOf(item.categoryId) !== idOf(car.categoryId));
        setItems([...sameCategory, ...rest].slice(0, 3));
      })
      .catch(() => setItems([]));
  }, [car]);

  if (items && items.length === 0) return null;

  return (
    <section className="mt-16 border-t border-stone-200 pt-12" aria-labelledby="similar-cars">
      <h2 id="similar-cars" className="font-display text-3xl text-stone-900 sm:text-4xl">Similar cars</h2>
      <div className="mt-6">
        {items ? (
          <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-3 [&::-webkit-scrollbar]:hidden">
            {items.map((item) => (
              <div key={item._id} className="w-[82%] max-w-[340px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                <CarCard car={item} />
              </div>
            ))}
          </div>
        ) : (
          <SkeletonCards count={3} />
        )}
      </div>
    </section>
  );
}
