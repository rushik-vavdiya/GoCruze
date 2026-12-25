import { useCallback, useEffect, useState } from "react";
import { Check, Compass, Eye, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import * as tripApi from "../../api/trip.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatCards from "../../components/admin/StatCards.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import TripBookingModal from "../../components/admin/TripBookingModal.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Filter from "../../components/ui/Filter.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { formatDate, formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";

// Admin: seats that customers booked on group trips (confirm, cancel, delete).
export default function TripBookings() {
  const list = useListParams();
  const [result, setResult] = useState(null), [stats, setStats] = useState(null), [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true), [error, setError] = useState("");
  const [viewing, setViewing] = useState(null); // booking shown in the popup
  const queryKey = list.params.toString(), tripFilter = list.get("trip");

  const load = useCallback((quiet) => {
    if (quiet !== true) setLoading(true); // live updates change the rows without the grey bars
    setError("");
    tripApi.getTripBookings(list.query).then(setResult).catch((err) => setError(getErrorMessage(err))).finally(() => setLoading(false));
    tripApi.getTripStats().then(setStats).catch(() => {});
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  useLive(["trips"], () => load(true));
  useEffect(() => { tripApi.getAdminTrips({ all: "true", sort: "-startDate" }).then((r) => setTrips(r.items)).catch(() => {}); }, []);

  async function setStatus(booking, next) {
    try {
      await tripApi.setTripBookingStatus(booking._id, next);
      toast.success(next === "confirmed" ? "Booking confirmed. The customer gets an email." : next === "cancelled" ? "Booking cancelled. The customer gets an email." : "Booking is waiting again");
      load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  }
  async function remove(booking) {
    if (!window.confirm(`Delete the booking of ${booking.name}? This cannot be undone.`)) return;
    try {
      await tripApi.deleteTripBooking(booking._id);
      toast.success("Booking deleted");
      if (result.items.length === 1 && list.page > 1) list.setPage(list.page - 1);
      else load();
    } catch (err) { toast.error(getErrorMessage(err)); }
  }

  const columns = [
    { key: "name", label: "Customer", sortable: true, className: "min-w-[140px]", render: (b) => <div><p className="font-bold text-stone-900">{b.name}</p><p className="text-xs text-stone-600">{b.phone}</p></div> },
    { key: "trip", label: "Trip", className: "min-w-[140px]", render: (b) => b.trip ? <div><p>{b.trip.title}</p><p className="text-xs text-stone-600">{formatDate(b.trip.startDate)}</p></div> : <span className="text-stone-600">Trip deleted</span> },
    { key: "members", label: "People", sortable: true, render: (b) => b.members },
    { key: "total", label: "Total", sortable: true, className: "whitespace-nowrap", render: (b) => <span className="font-bold tabular-nums">{formatRupees(b.total * 100)}</span> },
    { key: "createdAt", label: "Booked on", sortable: true, className: "whitespace-nowrap", render: (b) => formatDate(b.createdAt) },
    { key: "status", label: "Status", render: (b) => <StatusBadge status={b.status} /> },
  ];
  const show = (status) => list.update({ status, search: "", trip: "" });

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Trip bookings" description="Seats that customers booked on your group trips.">
        <Button variant="secondary" to="/admin/trips">See the trips</Button>
      </PageHeader>

      {stats && <StatCards cards={[
        { label: "Waiting for you", value: stats.pending, hot: stats.pending > 0, onClick: () => show("pending") },
        { label: "Confirmed", value: stats.confirmed ?? 0, onClick: () => show("confirmed") },
        { label: "Seats taken, coming trips", value: `${stats.bookedSeats} of ${stats.totalSeats}` },
        { label: "Booked in total", value: formatRupees(stats.revenue * 100) },
      ]} />}

      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Name, email or phone" label="Search" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Filter by status" value={list.get("status")} onChange={(v) => list.setFilter("status", v)} className="max-sm:flex-1" options={[["", "Any status"], ["pending", "Waiting"], ["confirmed", "Confirmed"], ["cancelled", "Cancelled"]]} />
        <Filter label="Filter by trip" value={tripFilter} onChange={(v) => list.setFilter("trip", v)} options={[["", "All trips"], ...trips.map((t) => [t._id, `${t.title}, ${formatDate(t.startDate)}`])]} className="max-w-[280px] max-sm:flex-1" />
      </div>

      <DataTable
        label="Trip bookings" columns={columns} rows={result?.items || []} loading={loading} error={error} onRetry={load}
        sort={list.sort} onSort={list.setSort} emptyIcon={Compass} emptyTitle="No bookings found" emptyText="Bookings from the Trips page appear here."
        onRowClick={setViewing}
        actions={(b) => [
          { label: "Confirm", icon: Check, main: true, hidden: b.status !== "pending", onClick: () => setStatus(b, "confirmed") },
          { label: "See details", icon: Eye, main: b.status !== "pending", onClick: () => setViewing(b) },
          { label: "Delete", icon: Trash2, danger: true, onClick: () => remove(b) },
        ]}
      />
      {result && !error && result.total > 0 && <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />}

      <TripBookingModal booking={viewing} onClose={() => setViewing(null)} onStatus={setStatus} onDelete={remove} />
    </div>
  );
}
