import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarX } from "lucide-react";
import toast from "react-hot-toast";
import * as bookingApi from "../api/booking.api.js";
import Button from "../components/ui/Button.jsx";
import Modal from "../components/ui/Modal.jsx";
import Tabs from "../components/ui/Tabs.jsx";
import PageHero from "../components/pages/PageHero.jsx";
import BookingItem from "../components/bookings/BookingItem.jsx";
import Skeleton from "../components/ui/Skeleton.jsx";
import EmptyState, { ErrorState } from "../components/ui/EmptyState.jsx";
import { formatRupees } from "../utils/format.js";
import { getErrorMessage } from "../utils/errors.js";

const show = (value) =>
  new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// My bookings, split into Upcoming, Past and Cancelled.
export default function MyBookings() {
  const [params, setParams] = useSearchParams();
  const tab = ["upcoming", "past", "cancelled"].includes(params.get("tab")) ? params.get("tab") : "upcoming";
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [toCancel, setToCancel] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError("");
    setItems(null);
    bookingApi
      .getMyBookings()
      .then((result) => setItems(result.items))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async () => {
    setBusy(true);
    try {
      await bookingApi.cancelBooking(toCancel._id);
      toast.success("Booking cancelled");
      setToCancel(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const groups = {
    upcoming: (items || []).filter((b) => b.status === "confirmed" && String(b.endDate).slice(0, 10) >= today),
    past: (items || []).filter((b) => b.status !== "cancelled" && (b.status === "completed" || String(b.endDate).slice(0, 10) < today)),
    cancelled: (items || []).filter((b) => b.status === "cancelled"),
  };
  const shown = groups[tab];

  const emptyText = {
    upcoming: "You have no upcoming trips. Find a car and book it in a few minutes.",
    past: "Trips you have finished will show here.",
    cancelled: "Bookings you cancel will show here.",
  };

  return (
    <>
      <PageHero eyebrow="My bookings" title="Your trips." text="See upcoming trips, past rentals and cancelled bookings." />
      <div className="mx-auto max-w-[1700px] px-5 py-12 sm:px-8">
        <Tabs
          label="Booking groups"
          value={tab}
          onChange={(value) => setParams(value === "upcoming" ? {} : { tab: value }, { replace: true })}
          tabs={[
            { value: "upcoming", label: "Upcoming", count: items ? groups.upcoming.length : undefined },
            { value: "past", label: "Past", count: items ? groups.past.length : undefined },
            { value: "cancelled", label: "Cancelled", count: items ? groups.cancelled.length : undefined },
          ]}
        />

        <div className="mt-8" role="tabpanel">
          {error ? (
            <ErrorState title="Could not load your bookings" text={error} onRetry={load} />
          ) : !items ? (
            <div className="space-y-4" role="status" aria-label="Loading bookings">
              {[1, 2, 3].map((n) => <Skeleton key={n} className="h-40 w-full" />)}
            </div>
          ) : shown.length === 0 ? (
            <EmptyState
              icon={CalendarX}
              title={tab === "upcoming" ? "No upcoming bookings" : `No ${tab} bookings`}
              text={emptyText[tab]}
              action={tab === "upcoming" && (
                <Link to="/cars" className="inline-flex h-11 items-center rounded-lg bg-stone-900 px-5 text-sm font-medium text-white hover:bg-stone-700">
                  Browse cars
                </Link>
              )}
            />
          ) : (
            <ul className="space-y-4">
              {shown.map((booking) => (
                <BookingItem key={booking._id} booking={booking} onCancel={setToCancel} />
              ))}
            </ul>
          )}
        </div>
      </div>

      <Modal open={!!toCancel} onClose={() => !busy && setToCancel(null)} labelledBy="cancel-booking-title">
        {toCancel && (
          <div>
            <h2 id="cancel-booking-title" className="pr-8 font-display text-3xl text-stone-900">Cancel this booking?</h2>
            <p className="mt-3 text-sm leading-relaxed text-stone-600">
              {toCancel.carId?.displayName || "This car"}, {show(toCancel.startDate)} → {show(toCancel.endDate)}, {formatRupees(toCancel.estimatedPaise)}.
            </p>
            <p className="mt-2 text-sm text-stone-500">The dates will become available for other customers.</p>
            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="secondary" onClick={() => setToCancel(null)} disabled={busy}>Keep booking</Button>
              <Button variant="danger" onClick={cancel} loading={busy}>Cancel booking</Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
