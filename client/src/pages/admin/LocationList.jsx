import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import * as locationApi from "../../api/location.api.js";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import Filter from "../../components/ui/Filter.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";

// Admin list of pickup locations with search, sorting and pages.
export default function LocationList() {
  const list = useListParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const queryKey = list.params.toString();
  const active = list.get("active");

  const loadLocations = useCallback(() => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;
    if (active) params.active = active;

    locationApi
      .getLocations(params)
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  async function handleDelete(location) {
    if (location.carCount > 0) {
      toast.error(`${location.carCount} cars use this pickup point. Move them first, or close it.`);
      return;
    }
    if (!window.confirm(`Delete ${location.name}? This cannot be undone.`)) return;

    try {
      await locationApi.deleteLocation(location._id);
      toast.success("Pickup point deleted");
      if (result.items.length === 1 && list.page > 1) list.setPage(list.page - 1);
      else loadLocations();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const columns = [
    {
      key: "name",
      label: "Pickup point",
      sortable: true,
      className: "min-w-[220px]",
      render: (location) => (
        <div className="flex items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-400 text-stone-900"><MapPin className="size-6" aria-hidden="true" /></span>
          <div>
            <p className="font-bold text-stone-900">{location.name}</p>
            {location.address?.pincode && <p className="text-xs text-stone-500">Pincode {location.address.pincode}</p>}
          </div>
        </div>
      ),
    },
    {
      key: "address.city",
      label: "City",
      sortable: true,
      render: (location) => (
        <div>
          <p className="text-stone-800">{location.address?.city || "—"}</p>
          <p className="text-xs text-stone-500">{[location.address?.state, location.address?.country].filter(Boolean).join(", ")}</p>
        </div>
      ),
    },
    { key: "carCount", label: "Cars", sortable: true, className: "whitespace-nowrap", render: (location) => `${location.carCount} ${location.carCount === 1 ? "car" : "cars"}` },
    { key: "active", label: "Status", sortable: true, render: (location) => <StatusBadge status={location.active ? "open" : "closed"} /> },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Pickup points" description="Your offices, where customers collect and return cars.">
        <Button to="/admin/locations/new"><Plus className="size-5" aria-hidden="true" /> Add pickup point</Button>
      </PageHeader>

      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Name, city or state" label="Search pickup points" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Filter by status" value={active} onChange={(v) => list.setFilter("active", v)} options={[["", "Open and closed"], ["true", "Open"], ["false", "Closed"]]} className="max-sm:!w-full" />
      </div>

      <DataTable
        label="Pickup points"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={loadLocations}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={MapPin}
        emptyTitle="No pickup points found"
        emptyText={list.get("search") ? "Try a different search." : "Add your first pickup point."}
        onRowClick={(location) => navigate(`/admin/locations/${location._id}/edit`)}
        actions={(location) => [
          { label: "Edit", icon: Pencil, main: true, onClick: () => navigate(`/admin/locations/${location._id}/edit`) },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(location) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
