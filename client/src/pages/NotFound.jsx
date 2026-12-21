import { Link } from "react-router-dom";
import { CarFront } from "lucide-react";

// Shown for addresses that do not match any page.
export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-[1700px] flex-col items-center px-5 py-24 text-center sm:px-8 sm:py-32">
      <span className="grid size-16 place-items-center rounded-full bg-amber-100 text-amber-700">
        <CarFront className="size-8" aria-hidden="true" />
      </span>
      <p className="mt-6 text-xs font-medium tracking-[0.2em] text-amber-700 uppercase">Error 404</p>
      <h1 className="mt-3 font-display text-5xl leading-tight tracking-tight text-stone-900 sm:text-7xl">This page took a wrong turn.</h1>
      <p className="mt-5 max-w-md text-stone-600">The link may be old, or the address has a typo. You can go back home or look through our cars.</p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link
          to="/"
          className="inline-flex h-12 items-center justify-center rounded-lg bg-stone-900 px-6 text-sm font-medium text-stone-50 transition hover:bg-stone-700"
        >
          Back to home
        </Link>
        <Link
          to="/cars"
          className="inline-flex h-12 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-sm font-medium text-stone-900 transition hover:bg-stone-50"
        >
          Browse cars
        </Link>
      </div>
    </div>
  );
}
