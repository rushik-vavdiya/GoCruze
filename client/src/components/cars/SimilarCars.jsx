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
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => <CarCard key={item._id} car={item} />)}
          </div>
        ) : (
          <SkeletonCards count={3} />
        )}
      </div>
    </section>
  );
}
