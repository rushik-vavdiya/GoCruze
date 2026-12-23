import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Compass, Copy, ExternalLink, Eye, Lock, LockOpen, Pencil, Plus, Trash2, Users, Wallet, Clock, CalendarCheck } from "lucide-react";
import toast from "react-hot-toast";
import * as tripApi from "../../api/trip.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import TripBookingModal, { StatusPill } from "../../components/admin/TripBookingModal.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import useListParams from "../../hooks/useListParams.js";
import { tripBadge } from "../../components/trips/TripCard.jsx";
import { formatDate, formatRupees, tripDates } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

const pill = (cls, text) => <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{text}</span>;
const select = "h-11 rounded-full border border-stone-200 bg-white px-4 text-sm text-stone-800 outline-none focus:border-stone-900";

// Admin: the list of trips (add, edit, delete) and all trip bookings (confirm, cancel, delete).
export default function AdminTrips() {
  const list = useListParams();
  const navigate = useNavigate();
  const tab = list.get("tab") === "bookings" ? "bookings" : "trips";
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState(null); // booking shown in the popup
  const [stats, setStats] = useState(null);
  const [allTrips, setAllTrips] = useState([]); // for the trip filter on the Bookings tab
  const queryKey = list.params.toString();
  const status = list.get("status");
  const tripFilter = list.get("trip");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;
    if (status) params.status = status;
    if (tab === "bookings" && tripFilter) params.trip = tripFilter;
    (tab === "trips" ? tripApi.getAdminTrips(params) : tripApi.getTripBookings(params))
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  const loadStats = useCallback(() => { tripApi.getTripStats().then(setStats).catch(() => {}); }, []);
  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { tripApi.getAdminTrips({ all: "true", sort: "-startDate" }).then((r) => setAllTrips(r.items)).catch(() => {}); }, [result]);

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
      toast.success(next === "closed" ? "Trip closed for booking" : "Trip is open for booking");
      refresh();
    } catch (err) { toast.error(getErrorMessage(err)); }
  }

  async function setBooking(booking, next) {
    try {
      await tripApi.setTripBookingStatus(booking._id, next);
      toast.success(next === "confirmed" ? "Booking confirmed. The customer was emailed." : `Booking ${next}`);
      refresh();
    } catch (err) { toast.error(getErrorMessage(err)); }
  }

  async function deleteBooking(booking) {
    if (!window.confirm(`Delete the booking of ${booking.name}? This cannot be undone.`)) return;
    try {
      await tripApi.deleteTripBooking(booking._id);
      toast.success("Booking deleted");
      afterChange(result.items.length === 1);
    } catch (err) { toast.error(getErrorMessage(err)); }
  }

  const tripColumns = [
    { key: "title", label: "Trip", sortable: true, className: "min-w-[220px]", render: (t) => (
      <div className="flex items-center gap-3">
        <span className="size-11 shrink-0 overflow-hidden rounded-xl bg-amber-50">{t.images[0] ? <img src={t.images[0].url} alt="" loading="lazy" className="h-full w-full object-cover" /> : <Compass className="m-3 size-5 text-amber-700" aria-hidden="true" />}</span>
        <div><p className="font-medium text-stone-900">{t.title}</p><p className="text-xs text-stone-500">{t.places.length} places · {t.days} {t.days === 1 ? "day" : "days"}</p></div>
      </div>) },
    { key: "startDate", label: "Date", sortable: true, className: "whitespace-nowrap", render: (t) => tripDates(t) },
    { key: "pricePerMember", label: "Price", sortable: true, className: "whitespace-nowrap", render: (t) => formatRupees(t.pricePerMember * 100) },
    { key: "bookedMembers", label: "Seats booked", sortable: true, className: "min-w-[140px]", render: (t) => (
      <div><p className="text-sm tabular-nums text-stone-800">{t.bookedMembers} / {t.maxMembers}</p>
        <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-stone-100"><div className={`h-full rounded-full ${t.isFull ? "bg-red-500" : "bg-amber-400"}`} style={{ width: `${Math.min(100, (t.bookedMembers / t.maxMembers) * 100)}%` }} /></div></div>) },
    { key: "status", label: "Status", className: "whitespace-nowrap", render: (t) => { const b = tripBadge(t); return pill(b.cls, t.isPast && t.status === "open" ? "Past" : b.text); } },
  ];

  const bookingColumns = [
    { key: "ref", label: "Ref", className: "whitespace-nowrap font-mono text-xs text-stone-500", render: (b) => b.ref },
    { key: "name", label: "Customer", sortable: true, className: "min-w-[180px]", render: (b) => <div><p className="font-medium text-stone-900">{b.name}</p><p className="text-xs text-stone-500">{b.phone}</p></div> },
    { key: "trip", label: "Trip", className: "min-w-[180px]", render: (b) => b.trip ? <div><p className="text-stone-800">{b.trip.title}</p><p className="text-xs text-stone-500">{formatDate(b.trip.startDate)}</p></div> : <span className="text-stone-400">Trip deleted</span> },
    { key: "members", label: "Members", sortable: true, render: (b) => <span className="tabular-nums">{b.members}</span> },
    { key: "total", label: "Total", sortable: true, className: "whitespace-nowrap", render: (b) => formatRupees(b.total * 100) },
    { key: "createdAt", label: "Booked", sortable: true, className: "whitespace-nowrap", render: (b) => formatDate(b.createdAt) },
    { key: "status", label: "Status", className: "whitespace-nowrap", render: (b) => b.status === "pending"
      ? <Button size="sm" variant="accent" onClick={(e) => { e.stopPropagation(); setBooking(b, "confirmed"); }}><Check className="size-4" aria-hidden="true" /> Confirm</Button>
      : <StatusPill status={b.status} /> },
  ];

  const isTrips = tab === "trips";
  const goBookings = (changes) => { setResult(null); list.update({ tab: "bookings", status: "", search: "", sort: "", trip: "", ...changes }); };
  const rowActions = isTrips
    ? (t) => [
        { label: "View bookings", icon: Eye, onClick: () => goBookings({ trip: t._id }) },
        { label: "Edit", icon: Pencil, onClick: () => navigate(`/admin/trips/${t._id}/edit`) },
        { label: "Make a copy", icon: Copy, onClick: () => navigate(`/admin/trips/new?copy=${t._id}`) },
        { label: t.status === "open" ? "Close booking" : "Open booking", icon: t.status === "open" ? Lock : LockOpen, onClick: () => toggleTrip(t) },
        { label: "Delete", icon: Trash2, danger: true, onClick: () => deleteTrip(t) },
      ]
    : (b) => [
        { label: "View details", icon: Eye, onClick: () => setViewing(b) },
        { label: "Delete", icon: Trash2, danger: true, onClick: () => deleteBooking(b) },
      ];
  const cards = stats && [
    { icon: CalendarCheck, label: "Trips open for booking", value: stats.openTrips, onClick: () => { setResult(null); list.update({ tab: "", status: "open", search: "", sort: "", trip: "" }); } },
    { icon: Users, label: "Seats booked (upcoming)", value: `${stats.bookedSeats} / ${stats.totalSeats}` },
    { icon: Clock, label: "Waiting for confirm", value: stats.pending, hot: stats.pending > 0, onClick: () => goBookings({ status: "pending" }) },
    { icon: Wallet, label: "Booking value", value: formatRupees(stats.revenue * 100), hint: "excludes cancelled" },
  ];
  const tripName = allTrips.find((t) => t._id === tripFilter)?.title;

  return (
    <div className="space-y-6">
      <PageHeader title="Trips" description="Add trips, watch the seats fill up, and confirm bookings. A trip closes by itself when all seats are booked.">
        <Link to="/trips" target="_blank" className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-800 hover:bg-stone-50">View page <ExternalLink className="size-3.5" aria-hidden="true" /></Link>
        <Button onClick={() => navigate("/admin/trips/new")}><Plus className="size-4" aria-hidden="true" /> Add trip</Button>
      </PageHeader>

      {cards && (
        <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map(({ icon: Icon, label, value, hot, hint, onClick }) => {
            const Tag = onClick ? "button" : "div";
            return (
              <li key={label}>
                <Tag {...(onClick ? { type: "button", onClick } : {})} className={`flex h-full w-full items-center gap-3 rounded-2xl bg-white p-4 text-left ring-1 ${hot ? "ring-amber-400" : "ring-stone-200"} ${onClick ? "transition hover:ring-stone-400" : ""}`}>
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${hot ? "bg-amber-400 text-stone-900" : "bg-stone-100 text-stone-700"}`}><Icon className="size-5" aria-hidden="true" /></span>
                  <span><span className="block text-2xl font-semibold tabular-nums text-stone-900">{value}</span><span className="block text-xs text-stone-500">{label}{hint ? ` · ${hint}` : ""}</span></span>
                </Tag>
              </li>
            );
          })}
        </ul>
      )}

      <Tabs label="Trips section" value={tab} onChange={(v) => { setResult(null); list.update({ tab: v === "bookings" ? "bookings" : "", status: "", search: "", sort: "", trip: "" }); }}
        tabs={[{ value: "trips", label: "Trips" }, { value: "bookings", label: "Bookings", count: stats?.pending || undefined }]} />

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder={isTrips ? "Search by title or place" : "Search by name, email or phone"} label="Search" className="flex-1 sm:max-w-md" />
        <select value={status} onChange={(e) => list.setFilter("status", e.target.value)} className={select} aria-label="Filter by status">
          <option value="">All</option>
          {isTrips ? <><option value="open">Open</option><option value="closed">Closed</option></> : <><option value="pending">Pending</option><option value="confirmed">Confirmed</option><option value="cancelled">Cancelled</option></>}
        </select>
        {!isTrips && (
          <select value={tripFilter} onChange={(e) => list.setFilter("trip", e.target.value)} className={`${select} sm:max-w-[260px]`} aria-label="Filter by trip">
            <option value="">All trips</option>
            {allTrips.map((t) => <option key={t._id} value={t._id}>{t.title}</option>)}
          </select>
        )}
      </div>
      {!isTrips && tripName && <p className="text-sm text-stone-600">Showing bookings for <strong>{tripName}</strong>. <button type="button" onClick={() => list.setFilter("trip", "")} className="font-medium text-stone-900 underline">Show all</button></p>}

      <DataTable
        key={tab}
        label={isTrips ? "Trips" : "Trip bookings"}
        columns={isTrips ? tripColumns : bookingColumns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={load}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={Compass}
        emptyTitle={isTrips ? "No trips found" : "No bookings found"}
        emptyText={isTrips ? "Add your first trip with the button above." : "Bookings from the Trips page appear here."}
        onRowClick={isTrips ? (t) => navigate(`/admin/trips/${t._id}/edit`) : setViewing}
        actions={rowActions}
      />

      {result && !error && result.total > 0 && <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />}

      <TripBookingModal booking={viewing} onClose={() => setViewing(null)} onStatus={setBooking} onDelete={deleteBooking} />
    </div>
  );
}
