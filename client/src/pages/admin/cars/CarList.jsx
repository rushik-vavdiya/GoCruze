import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, CarFront, MapPin, Fuel, Settings2, Users, Tag } from "lucide-react";
import toast from "react-hot-toast";
import * as carApi from "../../../api/car.api.js";
import PageHeader from "../../../components/admin/PageHeader.jsx";
import StatusBadge from "../../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../../components/admin/NumberPlate.jsx";
import EmptyState, { ErrorState } from "../../../components/ui/EmptyState.jsx";
import Skeleton from "../../../components/ui/Skeleton.jsx";
import Pagination from "../../../components/ui/Pagination.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import useListParams from "../../../hooks/useListParams.js";
import { imageUrl } from "../../../utils/image.js";
import { getErrorMessage } from "../../../utils/errors.js";
import { lowestPlan, planLabel } from "../../../utils/format.js";

const sorts = [
  { value: "", label: "Newest first" },
  { value: "displayName", label: "Name: A to Z" },
  { value: "-displayName", label: "Name: Z to A" },
  { value: "registration", label: "Number plate" },
  { value: "status", label: "Status" },
];

const control =
  "h-11 rounded-full border border-stone-200 bg-white px-4 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

// Admin list of cars with search, filters, sorting and pages kept in the address.
export default function CarList() {
  const list = useListParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const status = list.get("status");
  const fuel = list.get("fuel");
  const queryKey = list.params.toString();

  const loadCars = useCallback(() => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;
    if (status) params.status = status;
    if (fuel) params.fuel = fuel;

    carApi
      .getCars(params)
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadCars();
  }, [loadCars]);

  async function handleDelete(car) {
    const ok = window.confirm(`Delete ${car.displayName} (${car.registration})? This cannot be undone.`);
    if (!ok) return;
    try {
      await carApi.deleteCar(car._id);
      toast.success("Car deleted");
      if (result.items.length === 1 && list.page > 1) list.setPage(list.page - 1);
      else loadCars();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const cars = result?.items || [];
  const filtered = Boolean(list.get("search") || status || fuel);

  return (
    <div className="space-y-6">
      <PageHeader title="Cars" description="Your whole fleet at a glance. Click a car to edit it.">
        <Link
          to="/admin/cars/new"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-stone-900 px-5 text-sm font-medium text-stone-50 transition hover:bg-stone-700"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add car
        </Link>
      </PageHeader>

      <div className="flex flex-col gap-3 xl:flex-row">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by name, number plate or location" label="Search cars" className="flex-1" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <select value={status} onChange={(e) => list.setFilter("status", e.target.value)} className={control} aria-label="Filter by status">
            <option value="">All statuses</option>
            <option value="available">Available</option>
            <option value="maintenance">Maintenance</option>
            <option value="unavailable">Unavailable</option>
            <option value="retired">Retired</option>
          </select>
          <select value={fuel} onChange={(e) => list.setFilter("fuel", e.target.value)} className={control} aria-label="Filter by fuel">
            <option value="">All fuels</option>
            <option value="petrol">Petrol</option>
            <option value="diesel">Diesel</option>
            <option value="cng">CNG</option>
            <option value="electric">Electric</option>
            <option value="hybrid">Hybrid</option>
          </select>
          <select value={list.sort} onChange={(e) => list.setSort(e.target.value)} className={`${control} col-span-2 sm:col-span-1`} aria-label="Sort cars">
            {sorts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {error ? (
        <ErrorState title="Could not load cars" text={error} onRetry={loadCars} />
      ) : !loading && cars.length === 0 ? (
        <EmptyState icon={CarFront} title="No cars found" text={filtered ? "Try a different search or filter." : "Add your first car to get started."} />
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3" aria-label="Cars" aria-busy={loading}>
          {loading
            ? [0, 1, 2, 3, 4, 5].map((i) => <li key={i} className="overflow-hidden rounded-3xl bg-white"><Skeleton className="h-44 w-full" /><div className="space-y-3 p-5"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-full" /></div></li>)
            : cars.map((car) => {
                const plan = lowestPlan(car);
                return (
                  <li key={car._id} className="group flex flex-col overflow-hidden rounded-3xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition hover:shadow-lg">
                    <Link to={`/admin/cars/${car._id}/edit`} className="relative block aspect-[16/9] overflow-hidden bg-stone-100" aria-label={`Edit ${car.displayName}`}>
                      {car.images?.[0] ? (
                        <img loading="lazy" decoding="async" src={imageUrl(car.images[0].url, 640)} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-stone-300"><CarFront className="size-14" aria-hidden="true" /></span>
                      )}
                      <span className="absolute top-3 left-3"><StatusBadge status={car.status} /></span>
                    </Link>

                    <div className="flex flex-1 flex-col p-5">
                      <Link to={`/admin/cars/${car._id}/edit`} className="block font-display text-2xl leading-tight text-stone-900 hover:underline">{car.displayName}</Link>
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                        <p className="flex items-center gap-1.5 text-sm text-stone-500"><Tag className="size-3.5" aria-hidden="true" />{car.categoryId?.name || "No category"}</p>
                        <NumberPlate value={car.registration} />
                      </div>

                      <ul className="mt-4 flex flex-wrap gap-2 text-xs text-stone-700 capitalize">
                        <li className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1"><Fuel className="size-3.5" aria-hidden="true" />{car.fuel}</li>
                        <li className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1"><Settings2 className="size-3.5" aria-hidden="true" />{car.transmission}</li>
                        <li className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1"><Users className="size-3.5" aria-hidden="true" />{car.seats} seats</li>
                        <li className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1">{car.year}</li>
                      </ul>

                      <p className="mt-4 flex items-center gap-1.5 text-sm text-stone-600"><MapPin className="size-4 text-stone-400" aria-hidden="true" />{car.locationId?.name || "No location"}</p>

                      <div className="mt-auto flex items-end justify-between gap-3 border-t border-stone-100 pt-4">
                        <div>
                          <p className="text-xs text-stone-500">From</p>
                          <p className="font-display text-2xl text-stone-900 tabular-nums">{plan ? planLabel(plan) : "—"}</p>
                        </div>
                        <div className="flex gap-2">
                          <Link to={`/admin/cars/${car._id}/edit`} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-stone-900 px-4 text-[13px] font-medium text-white hover:bg-stone-700"><Pencil className="size-3.5" aria-hidden="true" /> Edit</Link>
                          <button type="button" onClick={() => handleDelete(car)} aria-label={`Delete ${car.displayName}`} className="grid size-10 place-items-center rounded-full text-red-700 transition hover:bg-red-50"><Trash2 className="size-4" aria-hidden="true" /></button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
        </ul>
      )}

      {result && !error && result.total > 0 && (
        <Pagination
          page={result.page}
          pages={result.pages}
          total={result.total}
          limit={result.limit}
          onChange={list.setPage}
          onLimitChange={list.setLimit}
        />
      )}
    </div>
  );
}
