import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Check, CheckCircle2, Eye, Flag, IdCard, Key, Pencil, Play, RotateCcw, UserRound, XCircle } from "lucide-react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import toast from "react-hot-toast";
import * as bookingApi from "../../api/booking.api.js";
import { DriverPicker } from "../../components/admin/DriverPanel.jsx";
import CarPhoto from "../../components/admin/CarPhoto.jsx";
import PageHeader from "../../components/admin/PageHeader.jsx";
import StatusBadge from "../../components/admin/StatusBadge.jsx";
import NumberPlate from "../../components/admin/NumberPlate.jsx";
import BookingSteps, { kindOf, moreFilters } from "../../components/admin/BookingSteps.jsx";
import EmptyState, { ErrorState } from "../../components/ui/EmptyState.jsx";
import Skeleton from "../../components/ui/Skeleton.jsx";
import Pagination from "../../components/ui/Pagination.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import RowActions from "../../components/ui/RowActions.jsx";
import Filter from "../../components/ui/Filter.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import useListParams from "../../hooks/useListParams.js";
import { bookingState, formatRupees, isGuided, isStepped, notStarted } from "../../utils/format.js";
import { getErrorMessage } from "../../utils/errors.js";
import { useLive } from "../../live/live.js";


const sorts = [
  ["", "Newest first"],
  ["startDate", "Pickup date: soonest"],
  ["-startDate", "Pickup date: latest"],
  ["-estimatedPaise", "Amount: high to low"],
  ["estimatedPaise", "Amount: low to high"],
];

function showDate(value) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// Admin list of bookings: with driver or without, step by step, with search, sorting and pages.
export default function BookingList() {
  const list = useListParams();
  const status = list.get("status"), kind = kindOf(list.get("kind"), status);
  const { badges } = useOutletContext(), more = moreFilters(kind, badges);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");
  const [choosing, setChoosing] = useState(null); // booking that gets a driver in the box
  const navigate = useNavigate();
  const queryKey = list.params.toString();

  const isOpenPerKm = (booking) => booking.pricingType === "perKm" && booking.status === "confirmed";

  const loadBookings = useCallback((quiet) => {
    if (quiet !== true) setLoading(true); // live updates change the rows without the grey bars
    setError("");
    const params = { page: list.page, limit: list.limit };
    if (status) params.status = status;
    if (kind) params.kind = kind;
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

  useLive(["bookings"], () => loadBookings(true));

  async function handleStatus(booking, nextStatus) {
    if (nextStatus === booking.status) return;
    if (nextStatus === "cancelled" && !window.confirm(`Cancel the booking of ${booking.userId?.name || "this customer"}?`)) return;

    setSavingId(booking._id);
    try {
      const saved = await bookingApi.changeBookingStatus(booking._id, nextStatus);
      toast.success({ completed: "Booking completed", cancelled: "Booking cancelled", confirmed: bookingState(saved.booking) === "bring" ? "The booking is back. Choose who brings the car." : bookingState(saved.booking) === "waiting" ? "The booking is back. Choose a driver to confirm it." : "Booking is confirmed again" }[nextStatus]);
      if (nextStatus === "confirmed" && booking.driverId && !saved.booking.driverId) toast.error(`${booking.driverId.name} is not free any more. Choose a driver again.`);
      loadBookings();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingId("");
    }
  }

  const bookings = result?.items || [];

  // The one step that comes next for this booking, and everything else for its menu
  function stepsFor(b) {
    const meter = (mode) => () => navigate(`/admin/bookings/${b._id}/meter/${mode}`);
    const rest = [{ label: "See details", icon: Eye, to: `/admin/bookings/${b._id}` }];
    let next = null;
    if (b.status === "confirmed") {
      const open = (label, icon) => ({ label, icon, main: true, onClick: () => navigate(`/admin/bookings/${b._id}`) });
      if (bookingState(b) === "start") next = open("Check photos", Check);
      else if (bookingState(b) === "papers") next = open("Check papers", IdCard);
      else if (bookingState(b) === "bring") next = { label: "Who brings it?", icon: UserRound, main: true, onClick: () => setChoosing(b) };
      else if (bookingState(b) === "returning") next = open("Take the car back", Key);
      else if (isStepped(b)) next = null;
      else if (bookingState(b) === "checking") next = b.finishByAdmin === "yes" ? null : { label: "Agree or not", icon: Check, main: true, onClick: () => navigate(`/admin/bookings/${b._id}`) };
      else if (bookingState(b) === "waiting") next = { label: "Choose driver", icon: UserRound, main: true, onClick: () => setChoosing(b) };
      else if (notStarted(b)) next = null; // nothing to do before the first day
      else if (!isOpenPerKm(b)) next = isGuided(b) ? null : { label: "Mark as completed", icon: CheckCircle2, onClick: () => handleStatus(b, "completed") };
      else if (!b.tripStartedAt) {
        next = { label: "Start trip", icon: Play, onClick: meter("start") };
        rest.push({ label: "End trip", icon: Flag, onClick: meter("end") });
      } else {
        next = { label: "End trip", icon: Flag, onClick: meter("end") };
        rest.push({ label: "Change start meter", icon: Pencil, onClick: meter("start") });
      }
      // With our driver the clock of the driver does the next step, so the button moves into the menu
      if (b.driverId && next && !next.main) {
        rest.push(next);
        next = null;
      }
      rest.push({ label: "Cancel booking", icon: XCircle, danger: true, onClick: () => handleStatus(b, "cancelled") });
    }
    if (b.status === "cancelled") next = { label: "Bring back", icon: RotateCcw, onClick: () => handleStatus(b, "confirmed") };
    return { next, rest };
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <PageHeader title="Bookings" description="Press a booking to see everything about it. The button shows the next step." />

      <BookingSteps kind={kind} status={status} badges={badges} onChange={list.update} />
      <div className="flex flex-wrap gap-2.5">
        <SearchInput value={list.search} onChange={list.setSearch} placeholder="Customer, car or number plate" label="Search bookings" className="min-w-[min(100%,17rem)] flex-1" />
        <Filter label="Show only" value={more.some(([v]) => v === status) ? status : ""} onChange={(value) => list.setFilter("status", value)} options={more} className="max-sm:!w-full" />
        <Filter label="Sort bookings" value={list.sort} onChange={list.setSort} options={sorts} className="max-sm:!w-full" />
      </div>

      {error ? (
        <ErrorState title="Could not load bookings" text={error} onRetry={loadBookings} />
      ) : !loading && bookings.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No bookings found" text={list.get("search") || status || kind ? "There is no booking in this step now." : "Bookings made by customers will appear here."} />
      ) : (
        <ul className="space-y-3" aria-label="Bookings" aria-busy={loading}>
          {loading
            ? [0, 1, 2, 3].map((i) => <li key={i} className="rounded-3xl bg-white p-5"><Skeleton className="h-20 w-full" /></li>)
            : bookings.map((b) => {
                const hasFinal = b.finalPaise !== null && b.finalPaise !== undefined;
                const { next, rest } = stepsFor(b);
                return (
                  <li key={b._id} className="relative grid items-center gap-x-6 gap-y-4 rounded-3xl bg-white p-4 transition-colors hover:bg-amber-50 sm:grid-cols-2 sm:p-5 min-[87.5rem]:grid-cols-[minmax(0,1.7fr)_minmax(0,1.2fr)_minmax(0,.8fr)_18rem]">
                    <div className="flex min-w-0 items-center gap-4">
                      <CarPhoto src={b.carId?.images?.[0]?.url} className="w-28 sm:w-32" />
                      <div className="min-w-0">
                        {/* The link covers the whole card, the buttons sit above it */}
                        <h2 className="text-lg leading-tight text-stone-900"><Link to={`/admin/bookings/${b._id}`} className="after:absolute after:inset-0 after:rounded-3xl hover:underline">{b.carId?.displayName || "Car removed"}</Link></h2>
                        {b.carId?.registration && <div className="mt-1.5"><NumberPlate value={b.carId.registration} /></div>}
                      </div>
                    </div>
                    <div className="min-w-0 text-sm">
                      <p className="truncate font-bold text-stone-900">{b.userId?.name || "Account removed"}</p>
                      <p className="truncate text-stone-600">{b.userId?.phone || b.userId?.email}</p>
                      <p className="mt-1 text-stone-900">{showDate(b.startDate)} to {showDate(b.endDate)}</p>
                      <p className="text-stone-600">{b.days} {b.days === 1 ? "day" : "days"}, {b.drivingOption === "driver" ? ["with driver", b.driverId?.name].filter(Boolean).join(" ") : "self drive"}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 min-[87.5rem]:flex-col min-[87.5rem]:items-start">
                      <p className="font-display text-2xl leading-none text-stone-900 tabular-nums">{formatRupees(hasFinal ? b.finalPaise : b.estimatedPaise)}</p>
                      {b.pricingType === "perKm" && <p className="text-xs text-stone-600">{hasFinal ? `Final bill, ${b.actualKm} km` : "Estimate, charged per km"}</p>}
                      <StatusBadge status={bookingState(b)} />
                    </div>
                    <div className="relative z-10 flex items-center justify-end gap-1">
                      {next && <Button variant={next.main ? "accent" : "secondary"} size="sm" className="flex-1 min-[87.5rem]:flex-none" loading={savingId === b._id} onClick={next.onClick}><next.icon className="size-4" aria-hidden="true" /> {next.label}</Button>}
                      <RowActions actions={rest} />
                    </div>
                  </li>
                );
              })}
        </ul>
      )}

      {choosing && (
        <Modal open onClose={() => setChoosing(null)} labelledBy="chooseT" width="max-w-[640px]">
          <h2 id="chooseT" className="pr-8 text-2xl text-stone-900">{isStepped(choosing) ? "Who brings the car?" : "Choose the driver"}</h2>
          <p className="mt-1 mb-5 text-sm text-stone-600">{choosing.carId?.displayName || "Car removed"}, {showDate(choosing.startDate)} to {showDate(choosing.endDate)}. {isStepped(choosing) ? "This driver brings the car to the customer and leaves." : "Your choice confirms the booking."}</p>
          <DriverPicker booking={choosing} onDone={() => { setChoosing(null); loadBookings(true); }} />
        </Modal>
      )}

      {result && !error && result.total > 0 && (
        <Pagination page={result.page} pages={result.pages} total={result.total} limit={result.limit} onChange={list.setPage} onLimitChange={list.setLimit} />
      )}
    </div>
  );
}
