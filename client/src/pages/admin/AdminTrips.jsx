import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Compass, Copy, ExternalLink, Eye, Lock, LockOpen, Pencil, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as tripApi from "../../api/trip.api.js";
import CarPhoto from "../../components/admin/CarPhoto.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatCards from "../../components/admin/StatCards.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import Filter from "../../components/ui/Filter.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { formatRupees, tripDates } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

// Admin: the list of trips (add, edit, copy, open or close, delete). Their bookings are in TripBookings.jsx.
export default function AdminTrips() {
  const list = useListParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [stats, setStats] = useState(null);
  const queryKey = list.params.toString();
  const status = list.get("status");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;
    if (status) params.status = status;
    tripApi.getAdminTrips(params)
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const loadStats = useCallback(() => { tripApi.getTripStats().then(setStats).catch(() => {}); }, []);
  useEffect(() => { loadStats(); }, [loadStats]);

  // Everything that changes seats or bookings reloads the list and the numbers.
  const refresh = () => { load(); loadStats(); };

  const afterChange = (removedLast) => (removedLast && list.page > 1 ? list.setPage(list.page - 1) : refresh());

  async function deleteTrip(trip) {
    if (!window.confirm(`Delete "${trip.title}"? This cannot be undone.`)) return;
    try {
      await tripApi.deleteTrip(trip._id);
      toast.success("Trip deleted");
      afterChange(result.items.length === 1);
    } catch (err) { toast.error(getErrorMessage(err)); }
  }

  async function toggleTrip(trip) {
    const next = trip.status === "open" ? "closed" : "open";
    try {
      await tripApi.updateTrip(trip._id, { status: next });
      toast.success(next === "closed" ? "No new bookings for this trip" : "Trip is open for booking");
      refresh();
    } catch (err) { toast.error(getErrorMessage(err)); }
  }

  const columns = [
    { key: "title", label: "Trip", sortable: true, className: "min-w-[210px]", render: (t) => (
      <div className="flex items-center gap-4">
        <CarPhoto src={t.images[0]?.url} icon={Compass} />
        <div><p className="font-bold text-stone-900">{t.title}</p><p className="text-xs text-stone-600">{t.places.length} {t.places.length === 1 ? "place" : "places"}, {t.days} {t.days === 1 ? "day" : "days"}</p></div>
      </div>) },
    { key: "startDate", label: "Date", sortable: true, className: "whitespace-nowrap", render: (t) => tripDates(t) },
    { key: "pricePerMember", label: "Price a person", sortable: true, className: "whitespace-nowrap", render: (t) => formatRupees(t.pricePerMember * 100) },
    { key: "bookedMembers", label: "Seats taken", sortable: true, className: "min-w-[120px]", render: (t) => (
      <div className="ml-auto w-24 xl:ml-0"><p className="tabular-nums">{t.bookedMembers} of {t.maxMembers}</p>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200"><div className={`h-full ${t.isFull ? "bg-stone-900" : "bg-amber-400"}`} style={{ width: `${Math.min(100, (t.bookedMembers / t.maxMembers) * 100)}%` }} /></div></div>) },
    { key: "status", label: "Status", render: (t) => <StatusBadge status={t.status === "closed" ? "closed" : t.isPast ? "past" : t.isFull ? "full" : "open"} /> },
  ];

  const seeBookings = (query) => navigate(`/admin/trip-bookings?${query}`);
  const rowActions = (t) => [
    { label: "See its bookings", icon: Eye, onClick: () => seeBookings(`trip=${t._id}`) },
    { label: "Edit", icon: Pencil, main: true, onClick: () => navigate(`/admin/trips/${t._id}/edit`) },
    { label: "Make a copy", icon: Copy, onClick: () => navigate(`/admin/trips/new?copy=${t._id}`) },
    { label: t.status === "open" ? "Stop new bookings" : "Open for booking", icon: t.status === "open" ? Lock : LockOpen, onClick: () => toggleTrip(t) },
    { label: "Delete", icon: Trash2, danger: true, onClick: () => deleteTrip(t) },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Group trips" description="Add trips and see the seats fill up.">
        <Button variant="secondary" to="/trips" target="_blank">See on website <ExternalLink className="size-4" aria-hidden="true" /></Button>
        <Button to="/admin/trips/new"><Plus className="size-5" aria-hidden="true" /> Add trip</Button>
      </PageHeader>

      {stats && <StatCards cards={[
        { label: "Bookings to confirm", value: stats.pending, hot: stats.pending > 0, onClick: () => seeBookings("status=pending") },
        { label: "Trips open for booking", value: stats.openTrips, onClick: () => list.update({ status: "open", search: "" }) },
        { label: "Seats taken, coming trips", value: `${stats.bookedSeats} of ${stats.totalSeats}` },
        { label: "Booked in total", value: formatRupees(stats.revenue * 100) },
      ]} />}

      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Trip or place" label="Search" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Filter by status" value={status} onChange={(v) => list.setFilter("status", v)} className="max-sm:flex-1"
          options={[["", "Open and closed"], ["open", "Open"], ["closed", "Closed"]]} />
      </div>

      <DataTable
        label="Trips"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={load}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={Compass}
        emptyTitle="No trips found"
        emptyText="Add your first trip with the button above."
        onRowClick={(t) => navigate(`/admin/trips/${t._id}/edit`)}
        actions={rowActions}
      />

      {result && !error && result.total > 0 && <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />}
    </div>
  );
}
