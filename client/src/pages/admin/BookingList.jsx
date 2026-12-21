import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Eye, Flag, Play } from "lucide-react";
import TripMeterModal from "../../components/admin/TripMeterModal.jsx";
import TripSummary from "../../components/bookings/TripSummary.jsx";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../components/admin/NumberPlate.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import Tabs from "../../components/ui/Tabs.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { formatRupees } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";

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

function DetailRow({ label, children }) {
  return (
    <div className="flex justify-between gap-4 border-b border-stone-100 py-2.5 text-sm">
      <span className="text-stone-500">{label}</span>
      <span className="text-right font-medium text-stone-900">{children}</span>
    </div>
  );
}

// Admin list of bookings with status tabs, search, sorting and pages.
export default function BookingList() {
  const list = useListParams();
  const status = list.get("status");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");
  const [viewing, setViewing] = useState(null);
  const [trip, setTrip] = useState(null);
  const queryKey = list.params.toString();

  const isOpenPerKm = (booking) => booking.pricingType === "perKm" && booking.status === "confirmed";

  function tripSaved(booking) {
    setTrip(null);
    if (viewing?._id === booking._id) setViewing(booking);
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
      const response = await bookingApi.changeBookingStatus(booking._id, nextStatus);
      toast.success(`Booking marked as ${nextStatus}`);
      if (viewing?._id === booking._id) setViewing({ ...viewing, status: response.booking.status });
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
          <p className="font-medium text-stone-900">{booking.userId?.name || "User removed"}</p>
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
            {booking.carId?.images?.[0] && <img src={booking.carId.images[0].url} alt="" className="h-full w-full object-cover" />}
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
          className={`${control} capitalize`}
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
        actions={(booking) => [
          { label: "View details", icon: Eye, onClick: () => setViewing(booking) },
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

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} labelledBy="booking-title" width="max-w-[520px]">
        {viewing && (
          <>
            <h2 id="booking-title" className="text-lg font-semibold text-stone-900">Booking details</h2>
            <div className="mt-4">
              <DetailRow label="Status"><StatusBadge status={viewing.status} /></DetailRow>
              <DetailRow label="Customer">{viewing.userId?.name || "User removed"}</DetailRow>
              <DetailRow label="Email">{viewing.userId?.email || "—"}</DetailRow>
              <DetailRow label="Phone">{viewing.userId?.phone || "—"}</DetailRow>
              <DetailRow label="Car">{viewing.carId?.displayName || "Car removed"}</DetailRow>
              <DetailRow label="Number plate">{viewing.carId?.registration || "—"}</DetailRow>
              <DetailRow label="Pickup location">{viewing.carId?.locationId?.name || "—"}</DetailRow>
              <DetailRow label="Dates">{showDate(viewing.startDate)} → {showDate(viewing.endDate)} ({viewing.days} {viewing.days === 1 ? "day" : "days"})</DetailRow>
              <DetailRow label="Driving option">{viewing.drivingOption === "driver" ? "With driver" : "Self drive"}</DetailRow>
              <DetailRow label="Price plan">{viewing.pricingType === "daily" ? `${formatRupees(viewing.ratePaise)} per day` : `${formatRupees(viewing.ratePaise)} per km`}</DetailRow>
              <DetailRow label="Estimated amount">{formatRupees(viewing.estimatedPaise)}{viewing.pricingType === "perKm" ? " (minimum)" : ""}</DetailRow>
              <DetailRow label="Booked on">{showDate(viewing.createdAt)}</DetailRow>
              <DetailRow label="Note">{viewing.note || "—"}</DetailRow>
              {viewing.finalPaise !== null && viewing.finalPaise !== undefined && (
                <DetailRow label="Final amount">{formatRupees(viewing.finalPaise)}</DetailRow>
              )}
            </div>

            <TripSummary booking={viewing} />

            {isOpenPerKm(viewing) && (
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <Button variant="secondary" className="flex-1" onClick={() => { setTrip({ booking: viewing, mode: "start" }); setViewing(null); }}>
                  <Play className="size-4" aria-hidden="true" />
                  {viewing.tripStartedAt ? "Update start meter" : "Start trip"}
                </Button>
                <Button className="flex-1" onClick={() => { setTrip({ booking: viewing, mode: "end" }); setViewing(null); }}>
                  <Flag className="size-4" aria-hidden="true" />
                  End trip
                </Button>
              </div>
            )}
            <div className="mt-5 flex items-center justify-between gap-3">
              <label htmlFor="booking-status" className="text-sm text-stone-600">Change status</label>
              <select
                id="booking-status"
                value={viewing.status}
                disabled={savingId === viewing._id}
                onChange={(e) => handleStatus(viewing, e.target.value)}
                className={`${control} capitalize`}
              >
                {statuses.map((item) => (
                  <option key={item} value={item} disabled={item === "completed" && isOpenPerKm(viewing)}>
                    {item === "completed" && isOpenPerKm(viewing) ? "completed (use End trip)" : item}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
}
