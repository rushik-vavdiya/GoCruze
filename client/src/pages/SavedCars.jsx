import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import * as wishlistApi from "../api/wishlist.api.js";
import { useWishlist } from "../context/WishlistContext.js";
import PageHero from "../components/pages/PageHero.jsx";
import CarCard from "../components/cars/CarCard.jsx";
import EmptyState, { ErrorState } from "../components/ui/EmptyState.jsx";
import { SkeletonCards } from "../components/ui/Skeleton.jsx";
import { getErrorMessage } from "../utils/errors.js";

// Cars the user saved with the heart button.
export default function SavedCars() {
  const { ids } = useWishlist();
  const [cars, setCars] = useState(null);
  const [error, setError] = useState("");

  // Load the cars once when the page opens
  useEffect(() => {
    wishlistApi
      .getWishlist()
      .then((result) => setCars(result.items))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  // A car whose heart was removed disappears from the list at once
  const shown = (cars || []).filter((car) => ids.includes(car._id));

  return (
    <>
      <PageHero eyebrow="Saved cars" title="Your favourites." text="Cars you saved with the heart button." />
      <div className="mx-auto max-w-[1700px] px-5 py-12 sm:px-8">
        {error ? (
          <ErrorState title="Could not load saved cars" text={error} />
        ) : !cars ? (
          <SkeletonCards count={4} />
        ) : shown.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No saved cars yet"
            text="Tap the heart on a car to save it here."
            action={
              <Link to="/cars" className="inline-flex h-11 items-center rounded-lg bg-stone-900 px-5 text-sm font-medium text-white hover:bg-stone-700">
                Browse cars
              </Link>
            }
          />
        ) : (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {shown.map((car) => (
              <CarCard key={car._id} car={car} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
