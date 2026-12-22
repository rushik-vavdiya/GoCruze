import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Eye, Flag, Play } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import TripMeterModal from "../../components/admin/TripMeterModal.jsx";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../components/admin/NumberPlate.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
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

const statuses = ["confirmed", "completed", "cancelled"];

const control =
  "h-11 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-800 outline-none transition hover:border-stone-400 focus:border-stone-900 focus:ring-[3px] focus:ring-stone-900/10";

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
    if (nextStatus === "cancelled" && !window.confirm("Cancel this booking?")) return;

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

  const columns = [
    {
      key: "customer",
      label: "Customer",
      render: (booking) => (
        <div>
          <Link to={`/admin/bookings/${booking._id}`} className="inline-flex min-h-11 items-center font-medium text-stone-900 hover:underline">{booking.userId?.name || "User removed"}</Link>
          <p className="text-xs text-stone-500">{booking.userId?.phone || booking.userId?.email}</p>
        </div>
      ),
    },
    {
      key: "car",
      label: "Car",
      render: (booking) => (
        <div className="flex items-center gap-3">
          <div className="hidden h-10 w-14 shrink-0 overflow-hidden rounded bg-stone-100 sm:block">
            {booking.carId?.images?.[0] && <img loading="lazy" decoding="async" src={imageUrl(booking.carId.images[0].url, 160)} alt="" className="h-full w-full object-cover" />}
          </div>
          <div>
            <p className="font-medium text-stone-900">{booking.carId?.displayName || "Car removed"}</p>
            {booking.carId?.registration && <div className="mt-1"><NumberPlate value={booking.carId.registration} /></div>}
          </div>
        </div>
      ),
    },
    {
      key: "startDate",
      label: "Dates",
      sortable: true,
      render: (booking) => (
        <div>
          <p>{showDate(booking.startDate)} → {showDate(booking.endDate)}</p>
          <p className="text-xs text-stone-500">{booking.days} {booking.days === 1 ? "day" : "days"}</p>
        </div>
      ),
    },
    { key: "drivingOption", label: "Option", render: (booking) => (booking.drivingOption === "driver" ? "With driver" : "Self drive") },
    {
      key: "estimatedPaise",
      label: "Amount",
      sortable: true,
      render: (booking) => {
        const hasFinal = booking.finalPaise !== null && booking.finalPaise !== undefined;
        return (
          <span className="tabular-nums">
            {formatRupees(hasFinal ? booking.finalPaise : booking.estimatedPaise)}
            <span className="block text-xs text-stone-500">
              {booking.pricingType === "perKm" ? (hasFinal ? `final · ${booking.actualKm} km` : "per km · estimate") : "per day"}
            </span>
          </span>
        );
      },
    },
    { key: "status", label: "Status", sortable: true, render: (booking) => <StatusBadge status={booking.status} /> },
    {
      key: "change",
      label: "Change status",
      render: (booking) => (
        <select
          value={booking.status}
          disabled={savingId === booking._id}
          onChange={(e) => handleStatus(booking, e.target.value)}
          className={`${control} w-full min-w-0 capitalize`}
          aria-label={`Change status of booking by ${booking.userId?.name || "customer"}`}
        >
          {statuses.map((item) => (
            <option key={item} value={item} disabled={item === "completed" && isOpenPerKm(booking)}>
              {item === "completed" && isOpenPerKm(booking) ? "completed (use End trip)" : item}
            </option>
          ))}
        </select>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Bookings" description="See every booking and change its status." />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs label="Booking status" tabs={tabs} value={status} onChange={(value) => list.setFilter("status", value)} />
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Search by customer, car or number plate" label="Search bookings" className="lg:w-80" />
      </div>

      <DataTable
        label="Bookings"
        columns={columns}
        rows={result?.items || []}
        loading={loading}
        error={error}
        onRetry={loadBookings}
        sort={list.sort}
        onSort={list.setSort}
        emptyIcon={CalendarDays}
        emptyTitle="No bookings found"
        emptyText={list.get("search") || status ? "Try a different search or status." : "Bookings made by customers will appear here."}
        onRowClick={(booking) => navigate(`/admin/bookings/${booking._id}`)}
        actions={(booking) => [
          { label: "View details", icon: Eye, onClick: () => navigate(`/admin/bookings/${booking._id}`) },
          {
            label: booking.tripStartedAt ? "Update start meter" : "Start trip",
            icon: Play,
            hidden: !isOpenPerKm(booking),
            onClick: () => setTrip({ booking, mode: "start" }),
          },
          {
            label: "End trip",
            icon: Flag,
            hidden: !isOpenPerKm(booking),
            onClick: () => setTrip({ booking, mode: "end" }),
          },
        ]}
      />

      <TripMeterModal
        booking={trip?.booking}
        mode={trip?.mode}
        onClose={() => setTrip(null)}
        onSaved={tripSaved}
      />

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}

    </div>
  );
}
