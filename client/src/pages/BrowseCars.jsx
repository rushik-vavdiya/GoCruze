import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarDays, CarFront, Search, SlidersHorizontal, X } from "lucide-react";
import * as carApi from "../api/car.api.js";
import CarCard from "../components/cars/CarCard.jsx";
import CarFilters from "../components/cars/CarFilters.jsx";
import FilterSheet from "../components/cars/FilterSheet.jsx";
import { capitalize, filterCars, filterKeys, seatOptions, sortOptions } from "../components/cars/filterOptions.js";
import { formatDay } from "../components/ui/DatePicker.jsx";
import { SkeletonCards } from "../components/ui/Skeleton.jsx";
import EmptyState, { ErrorState } from "../components/ui/EmptyState.jsx";
import Button from "../components/ui/Button.jsx";
import Pagination from "../components/ui/Pagination.jsx";
import { browseImage, browseSrcSet } from "../data/images.js";
import { getErrorMessage } from "../utils/errors.js";

const PAGE_SIZE = 9;

const control =
  "h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

// Car list with search, sorting, filters, active filter chips and page numbers.
export default function BrowseCars() {
  const [params, setParams] = useSearchParams();
  const [cars, setCars] = useState([]);
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchText, setSearchText] = useState(params.get("search") || "");

  const filters = Object.fromEntries(filterKeys.map((key) => [key, params.get(key) || ""]));
  const sort = params.get("sort") || "newest";
  const from = params.get("from") || "";
  const to = params.get("to") || "";

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    Promise.all([carApi.getCars({ status: "available", all: true }), carApi.getCategories({ all: true }), carApi.getLocations({ all: true })])
      .then(([carResult, categoryResult, locationResult]) => {
        setCars(carResult.items.filter((car) => car.status === "available"));
        setCategories(categoryResult.items.filter((category) => category.active !== false));
        setLocations(locationResult.items.filter((location) => location.active !== false));
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const urlSearch = params.get("search") || "";

  // Follow the address when the user presses back
  useEffect(() => {
    setSearchText(urlSearch);
  }, [urlSearch]);

  // Copy the search text to the address 300ms after typing stops
  useEffect(() => {
    if (searchText.trim() === urlSearch) return;
    const timer = setTimeout(() => setFilter("search", searchText.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchText]); // eslint-disable-line react-hooks/exhaustive-deps

  function setFilter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  }

  function clearFilters() {
    const next = new URLSearchParams(params);
    filterKeys.forEach((key) => next.delete(key));
    next.delete("page");
    setParams(next, { replace: true });
    setSearchText("");
  }

  function goToPage(page) {
    const next = new URLSearchParams(params);
    if (page > 1) next.set("page", String(page));
    else next.delete("page");
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearDates() {
    const next = new URLSearchParams(params);
    next.delete("from");
    next.delete("to");
    setParams(next, { replace: true });
  }

  const activeCount = filterKeys.filter((key) => filters[key]).length;
  const visibleCars = useMemo(() => filterCars(cars, filters, sort), [cars, params, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  const pageCount = Math.max(1, Math.ceil(visibleCars.length / PAGE_SIZE));
  const page = Math.min(pageCount, Math.max(1, Number.parseInt(params.get("page"), 10) || 1));
  const pageCars = visibleCars.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Dates chosen on the home page are passed on to the car page
  const detailQuery = new URLSearchParams();
  if (from) detailQuery.set("from", from);
  if (to) detailQuery.set("to", to);
  if (filters.drive) detailQuery.set("drive", filters.drive);

  const chips = filterKeys
    .filter((key) => filters[key])
    .map((key) => {
      let label = filters[key];
      if (key === "search") label = `“${filters.search}”`;
      if (key === "category") label = categories.find((item) => item._id === filters.category)?.name || "Category";
      if (key === "location") label = locations.find((item) => item._id === filters.location)?.name || "Location";
      if (key === "fuel" || key === "transmission") label = capitalize(filters[key]);
      if (key === "seats") label = seatOptions.find((item) => item.value === filters.seats)?.label || `${filters.seats} seats`;
      if (key === "drive") label = filters.drive === "driver" ? "With driver" : "Self drive";
      return { key, label };
    });

  const filterPanel = (
    <CarFilters
      filters={filters}
      categories={categories}
      locations={locations}
      onChange={setFilter}
      onClear={clearFilters}
      activeCount={activeCount}
    />
  );

  return (
    <>
      <section className="relative overflow-hidden bg-stone-950 text-white">
        <div className="pointer-events-none absolute inset-0 lg:left-auto lg:w-[62%] [mask-image:linear-gradient(to_right,transparent,#000_45%)]" aria-hidden="true">
          <img src={browseImage} srcSet={browseSrcSet} sizes="(min-width: 1024px) 62vw, 100vw" alt="" fetchPriority="high" decoding="async" className="h-full w-full object-cover object-[50%_60%] opacity-60" />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-stone-950 via-stone-950/70 to-stone-950/20 lg:via-stone-950/30 lg:to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-stone-950/80 to-transparent" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-32 right-0 size-[28rem] rounded-full bg-amber-400/10 blur-3xl" aria-hidden="true" />
        <div className="relative mx-auto max-w-[1700px] px-5 py-14 sm:px-8 sm:py-20">
          <p className="text-xs font-medium tracking-[0.18em] text-amber-400 uppercase">Browse cars</p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">Find the car for your next trip.</h1>
          <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-stone-300">Self-drive or with a driver. Compare prices and book the car that fits.</p>

          <div className="mt-9 flex max-w-3xl flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Search cars</span>
              <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-stone-400" aria-hidden="true" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search by car, brand, category or city"
                className="h-14 w-full rounded-full border border-white/10 bg-white/10 pr-5 pl-13 text-[15px] text-white placeholder:text-stone-400 focus:border-amber-400 focus:outline-none"
              />
            </label>
            <div className="flex h-14 shrink-0 rounded-full border border-white/10 bg-white/10 p-1" role="group" aria-label="Driving option">
              {[["", "Any"], ["self", "Self drive"], ["driver", "With driver"]].map(([value, label]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFilter("drive", value)}
                  aria-pressed={filters.drive === value}
                  className={`flex-1 rounded-full px-4 text-sm font-medium transition sm:flex-none ${filters.drive === value ? "bg-amber-400 text-stone-900" : "text-stone-200 hover:text-white"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {categories.length > 0 && (
            <div className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Category">
              {[{ _id: "", name: "All cars" }, ...categories].map((c) => (
                <button
                  key={c._id || "all"}
                  type="button"
                  onClick={() => setFilter("category", c._id)}
                  aria-pressed={filters.category === c._id}
                  className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition ${
                    filters.category === c._id ? "border-white bg-white text-stone-900" : "border-white/20 text-stone-200 hover:border-white/50"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-[1700px] px-5 py-10 sm:px-8 sm:py-12">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-stone-600" aria-live="polite">
            {loading ? "Loading cars..." : (
              <>
                <span className="font-display text-3xl text-stone-900">{visibleCars.length}</span> {visibleCars.length === 1 ? "car" : "cars"} ready for you
              </>
            )}
          </p>
          <div className="flex gap-3">
            <select
              value={sort}
              onChange={(e) => setFilter("sort", e.target.value === "newest" ? "" : e.target.value)}
              className={`${control} w-44 rounded-full px-4 sm:w-56`}
              aria-label="Sort cars"
            >
              {sortOptions.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-stone-300 bg-white px-4 text-sm font-medium text-stone-900 transition hover:border-stone-400 lg:hidden"
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />
              Filters{activeCount > 0 && <span className="rounded-full bg-amber-400 px-1.5 text-xs text-stone-900">{activeCount}</span>}
            </button>
          </div>
        </div>

        {(chips.length > 0 || from || to) && (
          <div className="mt-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
            {(from || to) && (
              <span className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-amber-100 pl-3 text-xs font-medium text-amber-900">
                <CalendarDays className="size-3.5" aria-hidden="true" />
                {from ? formatDay(from) : "Pickup"} → {to ? formatDay(to) : "Return"}
                <button type="button" onClick={clearDates} className="grid size-11 place-items-center rounded-full hover:bg-amber-200" aria-label="Remove dates">
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </span>
            )}
            {chips.map((chip) => (
              <span key={chip.key} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-stone-200 bg-white pl-3 text-xs font-medium text-stone-700">
                {chip.label}
                <button type="button" onClick={() => setFilter(chip.key, "")} className="grid size-11 place-items-center rounded-full text-stone-500 hover:bg-stone-100" aria-label={`Remove filter ${chip.label}`}>
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
            {chips.length > 1 && (
              <button type="button" onClick={clearFilters} className="min-h-11 px-2 text-xs font-medium text-stone-500 underline-offset-4 hover:text-stone-900 hover:underline">
                Clear all
              </button>
            )}
          </div>
        )}

        <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="hidden h-fit rounded-3xl border border-stone-200 bg-white p-6 lg:sticky lg:top-24 lg:block" aria-label="Filters">
            <h2 className="mb-5 font-display text-2xl text-stone-900">Filters</h2>
            {filterPanel}
          </aside>

          <section aria-label="Cars">
            {loading ? (
              <SkeletonCards count={6} />
            ) : error ? (
              <ErrorState title="Could not load cars" text={error} onRetry={load} />
            ) : visibleCars.length === 0 ? (
              <EmptyState
                icon={CarFront}
                title="No cars found"
                text={cars.length === 0 ? "There are no cars available right now." : "Try changing your search or filters."}
                action={activeCount > 0 && <Button onClick={clearFilters}>Clear all filters</Button>}
              />
            ) : (
              <>
                <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
                  {pageCars.map((car) => (
                    <CarCard key={car._id} car={car} drive={filters.drive} query={detailQuery.toString()} />
                  ))}
                </div>
                <Pagination
                  className="mt-10"
                  page={page}
                  pages={pageCount}
                  total={visibleCars.length}
                  limit={PAGE_SIZE}
                  onChange={goToPage}
                />
              </>
            )}
          </section>
        </div>
      </div>

      <FilterSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} resultCount={visibleCars.length}>
        {filterPanel}
      </FilterSheet>
    </>
  );
}
