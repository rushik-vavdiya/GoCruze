import { useCallback, useEffect, useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, Flag, Play, RotateCcw, User, XCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import TripMeterModal from "../../components/admin/TripMeterModal.jsx";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../components/admin/NumberPlate.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import EmptyState, { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { imageUrl } from "../../utils/image.js";


const tabs = [
  { value: "", label: "All" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const sorts = [
  { value: "", label: "Newest first" },
  { value: "startDate", label: "Trip date: earliest" },
  { value: "-startDate", label: "Trip date: latest" },
  { value: "-estimatedPaise", label: "Amount: high to low" },
  { value: "estimatedPaise", label: "Amount: low to high" },
];

const control =
  "h-11 rounded-full border border-stone-200 bg-white px-4 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

// Left colour strip of each card shows the status at a glance.
const strip = { confirmed: "bg-emerald-500", completed: "bg-sky-500", cancelled: "bg-stone-300" };

function showDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// Admin list of bookings with status tabs, search, sorting and pages.
export default function BookingList() {
  const list = useListParams();
  const status = list.get("status");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const queryKey = list.params.toString();

  const isOpenPerKm = (booking) => booking.pricingType === "perKm" && booking.status === "confirmed";

  function tripSaved(booking) {
    setTrip(null);
    loadBookings();
  }

  const loadBookings = useCallback(() => {
    setLoading(true);
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (status) params.status = status;
    if (list.get("search")) params.search = list.get("search");
    if (list.sort) params.sort = list.sort;

    bookingApi
      .getAllBookings(params)
      .then(setResult)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [queryKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  async function handleStatus(booking, nextStatus) {
    if (nextStatus === booking.status) return;
    if (nextStatus === "cancelled" && !window.confirm(`Cancel the booking of ${booking.userId?.name || "this customer"}?`)) return;

    setSavingId(booking._id);
    try {
      await bookingApi.changeBookingStatus(booking._id, nextStatus);
      toast.success(`Booking marked as ${nextStatus}`);
      loadBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingId("");
    }
  }

  const bookings = result?.items || [];

  // Buttons that make sense for this booking right now (no dropdown with every status).
  function actionsFor(b) {
    const busy = savingId === b._id;
    const out = [];
    if (b.status === "confirmed") {
      if (isOpenPerKm(b)) {
        out.push({ label: b.tripStartedAt ? "Update start meter" : "Start trip", icon: Play, onClick: () => setTrip({ booking: b, mode: "start" }), tone: "secondary" });
        out.push({ label: "End trip", icon: Flag, onClick: () => setTrip({ booking: b, mode: "end" }), tone: "primary" });
      } else {
        out.push({ label: "Mark completed", icon: CheckCircle2, onClick: () => handleStatus(b, "completed"), tone: "primary" });
      }
      out.push({ label: "Cancel", icon: XCircle, onClick: () => handleStatus(b, "cancelled"), tone: "danger" });
    }
    if (b.status === "cancelled") out.push({ label: "Restore", icon: RotateCcw, onClick: () => handleStatus(b, "confirmed"), tone: "secondary" });
    return out.map((x) => ({ ...x, busy }));
  }

  const tone = {
    primary: "bg-stone-900 text-white hover:bg-stone-700",
    secondary: "border border-stone-300 bg-white text-stone-800 hover:bg-stone-50",
    danger: "text-red-700 hover:bg-red-50",
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Bookings" description="Every booking with its trip, customer and amount. Use the buttons on a card to update it." />

      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Tabs label="Booking status" tabs={tabs} value={status} onChange={(value) => list.setFilter("status", value)} />
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by customer, car or number plate" label="Search bookings" className="sm:w-80" />
          <select aria-label="Sort bookings" value={list.sort} onChange={(e) => list.setSort(e.target.value)} className={control}>
            {sorts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {error ? (
        <ErrorState title="Could not load bookings" text={error} onRetry={loadBookings} />
      ) : !loading && bookings.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No bookings found" text={list.get("search") || status ? "Try a different search or status." : "Bookings made by customers will appear here."} />
      ) : (
        <ul className="space-y-4" aria-label="Bookings" aria-busy={loading}>
          {loading
            ? [0, 1, 2, 3].map((i) => <li key={i} className="rounded-3xl bg-white p-5"><Skeleton className="h-24 w-full" /></li>)
            : bookings.map((b) => {
                const hasFinal = b.finalPaise !== null && b.finalPaise !== undefined;
                const acts = actionsFor(b);
                return (
                  <li key={b._id} className="relative overflow-hidden rounded-3xl border border-stone-200/70 bg-white shadow-[0_1px_2px_rgba(28,25,23,0.04)] transition hover:shadow-md">
                    <span className={`absolute inset-y-0 left-0 w-1.5 ${strip[b.status] || "bg-stone-300"}`} aria-hidden="true" />
                    <div className="grid gap-x-6 gap-y-5 p-5 pl-7 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_auto] xl:items-center">
                      {/* Car */}
                      <div className="flex items-center gap-4 md:col-span-2 xl:col-span-1">
                        <div className="h-20 w-28 shrink-0 overflow-hidden rounded-2xl bg-stone-100">
                          {b.carId?.images?.[0] && <img loading="lazy" decoding="async" src={imageUrl(b.carId.images[0].url, 240)} alt="" className="h-full w-full object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <Link to={`/admin/bookings/${b._id}`} className="block truncate font-display text-xl text-stone-900 hover:underline">{b.carId?.displayName || "Car removed"}</Link>
                          {b.carId?.registration && <div className="mt-1.5"><NumberPlate value={b.carId.registration} /></div>}
                          <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm text-stone-600"><User className="size-3.5 text-stone-400" aria-hidden="true" /><span>{b.userId?.name || "User removed"}</span><span className="text-stone-400">·</span><span className="text-stone-500">{b.userId?.phone || b.userId?.email}</span></p>
                        </div>
                      </div>

                      {/* Trip */}
                      <div className="text-sm md:border-t md:border-stone-100 md:pt-4 xl:border-0 xl:pt-0">
                        <p className="flex flex-wrap items-center gap-x-2 font-medium text-stone-900">{showDate(b.startDate)} <ArrowRight className="size-3.5 text-stone-400" aria-hidden="true" /> {showDate(b.endDate)}</p>
                        <p className="mt-1 text-stone-500">{b.days} {b.days === 1 ? "day" : "days"} · {b.drivingOption === "driver" ? "With driver" : "Self drive"}</p>
                        <p className="mt-2 font-display text-2xl text-stone-900 tabular-nums">{formatRupees(hasFinal ? b.finalPaise : b.estimatedPaise)}</p>
                        <p className="text-xs text-stone-500">{b.pricingType === "perKm" ? (hasFinal ? `Final bill · ${b.actualKm} km` : "Per km · estimate") : "Per day rate"}</p>
                      </div>

                      {/* Status and actions */}
                      <div className="flex flex-col items-start gap-3 md:border-t md:border-stone-100 md:pt-4 md:items-end xl:border-0 xl:pt-0">
                        <StatusBadge status={b.status} />
                        <div className="flex flex-wrap gap-2 md:justify-end">
                          {acts.map((x) => (
                            <button key={x.label} type="button" disabled={x.busy} onClick={x.onClick} className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium transition disabled:opacity-50 ${tone[x.tone]}`}>
                              <x.icon className="size-4" aria-hidden="true" /> {x.label}
                            </button>
                          ))}
                          <Link to={`/admin/bookings/${b._id}`} className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-[13px] font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900">Details <ArrowRight className="size-3.5" aria-hidden="true" /></Link>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
        </ul>
      )}

      <TripMeterModal booking={trip?.booking} mode={trip?.mode} onClose={() => setTrip(null)} onSaved={tripSaved} />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
