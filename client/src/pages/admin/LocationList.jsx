import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import * as locationApi from "../../api/location.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import LocationFormModal from "../../components/admin/LocationFormModal.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { getErrorMessage } from "../../utils/errors.js";

// Admin list of pickup locations with search, sorting and pages.
export default function LocationList() {
  const list = useListParams();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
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

  function openAdd() {
    setEditing(null);
    setModalOpen(true);
  }

  async function handleDelete(location) {
    if (location.carCount > 0) {
      toast.error(`${location.carCount} cars use this location. Move them first or mark it closed.`);
      return;
    }
    if (!window.confirm(`Delete ${location.name}? This cannot be undone.`)) return;

    try {
      await locationApi.deleteLocation(location._id);
      toast.success("Location deleted");
      if (result.items.length === 1 && list.page > 1) list.setPage(list.page - 1);
      else loadLocations();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const columns = [
    {
      key: "name",
      label: "Location",
      sortable: true,
      className: "min-w-[220px]",
      render: (location) => (
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700"><MapPin className="size-5" aria-hidden="true" /></span>
          <div>
            <p className="font-medium text-stone-900">{location.name}</p>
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
    { key: "carCount", label: "Cars", sortable: true, className: "whitespace-nowrap", render: (location) => <span className="tabular-nums">{location.carCount} {location.carCount === 1 ? "car" : "cars"}</span> },
    {
      key: "active",
      label: "Status",
      sortable: true,
      className: "whitespace-nowrap",
      render: (location) => (
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${location.active ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-stone-100 text-stone-600 ring-stone-500/20"}`}>
          <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
          {location.active ? "Open" : "Closed"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Locations" description="Branches where customers pick up and return cars. Click a location to edit it.">
        <Button onClick={openAdd}>
          <Plus className="size-4" aria-hidden="true" />
          Add location
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by name, city or state" label="Search locations" className="flex-1 sm:max-w-md" />
        <select
          value={active}
          onChange={(e) => list.setFilter("active", e.target.value)}
          className="h-11 rounded-full border border-stone-200 bg-white px-4 text-sm text-stone-800 outline-none focus:border-stone-900"
          aria-label="Filter by status"
        >
          <option value="">All locations</option>
          <option value="true">Open</option>
          <option value="false">Closed</option>
        </select>
      </div>

      <DataTable
        label="Locations"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={loadLocations}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={MapPin}
        emptyTitle="No locations found"
        emptyText={list.get("search") ? "Try a different search." : "Add your first pickup branch."}
        onRowClick={(location) => { setEditing(location); setModalOpen(true); }}
        actions={(location) => [
          { label: "Edit", icon: Pencil, onClick: () => { setEditing(location); setModalOpen(true); } },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => handleDelete(location) },
        ]}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}

      <LocationFormModal open={modalOpen} onClose={() => setModalOpen(false)} location={editing} onSaved={loadLocations} />
    </div>
  );
}
