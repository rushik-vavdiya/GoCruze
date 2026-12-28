import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import * as bookingApi from "../api/booking.api.js";
import BookingItem from "../components/bookings/BookingItem.jsx";
import AccountTop from "../storefront/account.jsx";
import { showDay, today, useTitle } from "../storefront/fleet.js";
import { Dialog, LoadError, Notice, Pick } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";
import { formatRupees, isStepped } from "../utils/format.js";
import { photo as photoUrl } from "../storefront/photos.js";

const EMPTY = {
  upcoming: ["No upcoming trips", "Find a car and book it in a few minutes."],
  past: ["No past trips", "Trips you have finished will show here."],
  cancelled: ["No cancelled bookings", "Bookings you cancel will show here."],
};

// The customer's own bookings: upcoming, past and cancelled
export default function MyBookings() {
  useTitle("My trips");
  const [params, setParams] = useSearchParams();
  const tab = EMPTY[params.get("tab")] ? params.get("tab") : "upcoming";
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [drop, setDrop] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");

  const load = useCallback(() => { setError(""); return bookingApi.getMyBookings().then((r) => setItems(r.items)).catch((err) => setError(getErrorMessage(err))); }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { window.addEventListener("notified", load); return () => window.removeEventListener("notified", load); }, [load]); // news about a booking

  const ended = (b) => String(b.endDate).slice(0, 10) < today() && !(isStepped(b) && b.tripStartedAt), // a self drive car that is still out
    all = items || [];
  const groups = {
    upcoming: all.filter((b) => b.status === "confirmed" && (b.finishAskedAt || !ended(b))),
    past: all.filter((b) => b.status !== "cancelled" && (b.status === "completed" || (ended(b) && !b.finishAskedAt))),
    cancelled: all.filter((b) => b.status === "cancelled"),
  };
  const close = () => { setDrop(null); setFailed(""); };
  const cancel = async () => {
    setBusy(true);
    try {
      await bookingApi.cancelBooking(drop._id);
      toast.success("Booking cancelled");
      close();
      await load();
    } catch (err) {
      setFailed(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  const name = (t) => t[0].toUpperCase() + t.slice(1);

  return (
    <>
      <AccountTop car="scorpio" photo={photoUrl("road-hills")} at="50% 45%" title="Your trips" text="See upcoming trips, past rentals and cancelled bookings." />
      <section className="wrap end">
        <Pick label="Booking groups" style={{ marginBottom: "1.4rem" }} value={tab} onChange={(t) => setParams(t === "upcoming" ? {} : { tab: t }, { replace: true })} options={Object.keys(EMPTY).map((t) => [t, items ? `${name(t)} (${groups[t].length})` : name(t)])} />
        {error ? <LoadError title="Could not load your trips" text={error} retry={load} /> : !items ? <div className="wait" role="status" aria-label="Loading your trips" /> : groups[tab].length ? (
          <ul className="trips">{groups[tab].map((b) => <BookingItem key={b._id} booking={b} onCancel={setDrop} onChange={load} />)}</ul>
        ) : <Notice title={EMPTY[tab][0]} text={EMPTY[tab][1]}>{tab === "upcoming" && <Link className="btn big" to="/cars">Browse cars</Link>}</Notice>}
      </section>
      <Dialog open={!!drop} onClose={close} aria-labelledby="sureT">
        <h2 id="sureT">Cancel this booking?</h2>
        {drop && <p>{drop.carId?.displayName || "This car"}, {showDay(drop.startDate)} to {showDay(drop.endDate)}, {formatRupees(drop.estimatedPaise)}. The dates will become available to other customers.</p>}
        <p className="err" role="alert">{failed}</p>
        <div className="row"><button type="button" className="btn big stop" disabled={busy} onClick={cancel}>{busy ? "Please wait…" : "Cancel booking"}</button><button type="button" className="btn big line" onClick={close}>Go back</button></div>
      </Dialog>
    </>
  );
}
