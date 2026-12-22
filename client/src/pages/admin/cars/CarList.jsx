import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, CarFront } from "lucide-react";
import toast from "react-hot-toast";
import * as carApi from "../../../api/car.api.js";
import PageHeader from "../../../components/admin/PageHeader.jsx";
import StatusBadge from "../../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../../components/admin/NumberPlate.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import Pagination from "../../../components/ui/Pagination.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import useListParams from "../../../hooks/useListParams.js";
import { imageUrl } from "../../../utils/image.js";
import { getErrorMessage } from "../../../utils/errors.js";
import { lowestPlan, planLabel } from "../../../utils/format.js";

const control =
  "h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

// Admin list of cars with search, filters, sorting and pages kept in the address.
export default function CarList() {
  const list = useListParams();
  const navigate = useNavigate();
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

  const columns = [
    {
      key: "displayName",
      label: "Car",
      sortable: true,
      render: (car) => (
        <div className="flex items-center gap-3">
          <div className="hidden h-10 w-14 shrink-0 overflow-hidden rounded bg-stone-100 sm:block">
            {car.images?.[0] && <img loading="lazy" decoding="async" src={imageUrl(car.images[0].url, 160)} alt="" className="h-full w-full object-cover" />}
          </div>
          <div>
            <p className="font-medium text-stone-900">{car.displayName}</p>
            <p className="text-xs text-stone-500 capitalize">
              {car.year} · {car.fuel} · {car.transmission} · {car.seats} seats
            </p>
          </div>
        </div>
      ),
    },
    { key: "registration", label: "Number plate", sortable: true, render: (car) => <NumberPlate value={car.registration} /> },
    { key: "category", label: "Category", render: (car) => car.categoryId?.name || "—" },
    { key: "location", label: "Location", render: (car) => car.locationId?.name || "—" },
    {
      key: "price",
      label: "From",
      render: (car) => {
        const plan = lowestPlan(car);
        return <span className="tabular-nums">{plan ? planLabel(plan) : "—"}</span>;
      },
    },
    { key: "status", label: "Status", sortable: true, render: (car) => <StatusBadge status={car.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Cars" description="Add, edit and manage every car in your fleet.">
        <Link
          to="/admin/cars/new"
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-stone-900 px-4 text-sm font-medium text-stone-50 transition hover:bg-stone-700"
        >
          <Plus className="size-4" aria-hidden="true" />
          Add car
        </Link>
      </PageHeader>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by name, number plate or location" label="Search cars" className="flex-1" />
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
      </div>

      <DataTable
        label="Cars"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={loadCars}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={CarFront}
        emptyTitle="No cars found"
        emptyText={list.get("search") || status || fuel ? "Try a different search or filter." : "Add your first car to get started."}
        onRowClick={(car) => navigate(`/admin/cars/${car._id}/edit`)}
        actions={(car) => [
          { label: "Edit", icon: Pencil, to: `/admin/cars/${car._id}/edit` },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(car) },
        ]}
      />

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
