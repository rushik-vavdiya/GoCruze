import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, CarFront } from "lucide-react";
import toast from "react-hot-toast";
import * as carApi from "../../../api/car.api.js";
import CarPhoto from "../../../components/admin/CarPhoto.jsx";
import PageHeader from "../../../components/admin/PageHeader.jsx";
import StatusBadge from "../../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../../components/admin/NumberPlate.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import Pagination from "../../../components/ui/Pagination.jsx";
import Button from "../../../components/ui/Button.jsx";
import Filter from "../../../components/ui/Filter.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import useListParams from "../../../hooks/useListParams.js";
import { getErrorMessage } from "../../../utils/errors.js";
import { lowestPlan, planLabel } from "../../../utils/format.js";

const statuses = [["", "Any status"], ["available", "Ready"], ["maintenance", "In service"], ["unavailable", "Not available"], ["retired", "Retired"]];
const fuels = [["", "Any fuel"], ["petrol", "Petrol"], ["diesel", "Diesel"], ["cng", "CNG"], ["electric", "Electric"], ["hybrid", "Hybrid"]];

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
      className: "min-w-[250px]",
      render: (car) => (
        <div className="flex items-center gap-4">
          <CarPhoto src={car.images?.[0]?.url} />
          <div className="min-w-0">
            <p className="font-bold text-stone-900">{car.displayName}</p>
            <p className="text-xs text-stone-600">{[car.categoryId?.name, `${car.seats} seats`, car.year].filter(Boolean).join(", ")}</p>
          </div>
        </div>
      ),
    },
    { key: "registration", label: "Number plate", sortable: true, className: "whitespace-nowrap", render: (car) => <NumberPlate value={car.registration} /> },
    { key: "location", label: "Pickup point", render: (car) => car.locationId?.name || "Not chosen" },
    {
      key: "price",
      label: "Price from",
      className: "whitespace-nowrap",
      render: (car) => { const plan = lowestPlan(car); return <span className="font-bold tabular-nums">{plan ? planLabel(plan).replace("/", " a ") : "No price"}</span>; },
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (car) => (
        <div className="flex flex-col items-end gap-1 xl:items-start">
          <StatusBadge status={car.status} />
          {car.availability && car.availability !== "available" && <StatusBadge status="rejected" label="No booking" />}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Cars" description="Press a car to change its details, price or photos.">
        <Button to="/admin/cars/new"><Plus className="size-5" aria-hidden="true" /> Add car</Button>
      </PageHeader>

      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Name, number plate or place" label="Search cars" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Filter by status" value={status} onChange={(v) => list.setFilter("status", v)} options={statuses} className="max-sm:flex-1" />
        <Filter label="Filter by fuel" value={fuel} onChange={(v) => list.setFilter("fuel", v)} options={fuels} className="max-sm:flex-1" />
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
          { label: "Edit", icon: Pencil, main: true, to: `/admin/cars/${car._id}/edit` },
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
