import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as agreementApi from "../api/agreement.api.js";
import * as bookingApi from "../api/booking.api.js";
import { useAuth } from "../context/AuthContext.js";
import { carPhoto, showDay, timeText, today, useTitle } from "../storefront/fleet.js";
import { LoadError, Notice } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";
import { bookingState, formatRupees, paymentSummary } from "../utils/format.js";
import "../styles/overview.css";

// What the state of a booking means for the customer
const WORDS = { waiting: "Finding your driver", papers: "We check your papers", papersAgain: "Send a new photo", bring: "Confirmed", confirmed: "Confirmed", start: "About to start", running: "Trip in progress", checking: "Is the trip finished?", returning: "Car comes back", completed: "Completed", cancelled: "Cancelled" };
const day = (value) => String(value).slice(0, 10);

// The first page of the customer's account: the next trip, what needs attention, and the numbers
export default function Overview() {
  useTitle("My account");
  const { user } = useAuth();
  const [items, setItems] = useState(null), [papers, setPapers] = useState({}), [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    bookingApi.getMyBookings().then((r) => setItems(r.items)).catch((err) => setError(getErrorMessage(err)));
    agreementApi.getMine().then((r) => setPapers(r.items)).catch(() => {});
  }, []);
  useEffect(() => { load(); window.addEventListener("notified", load); return () => window.removeEventListener("notified", load); }, [load]);

  if (error) return <LoadError title="Could not load your account" text={error} retry={load} />;
  if (!items) return <div className="wait" role="status" aria-label="Loading your account" />;

  const open = items.filter((b) => b.status === "confirmed" && (day(b.endDate) >= today() || b.tripStartedAt || b.finishAskedAt)).sort((a, b) => day(a.startDate).localeCompare(day(b.startDate)));
  const next = open[0], done = items.filter((b) => b.status === "completed");
  const toPay = items.filter((b) => b.status !== "cancelled").reduce((sum, b) => sum + paymentSummary(b).balance, 0);
  const toSign = items.filter((b) => papers[b._id] === "issued");
  const numbers = [["Coming trips", open.length], ["Finished trips", done.length], ["Days with us", done.reduce((n, b) => n + b.days, 0)], ["Still to pay", formatRupees(toPay)]];

  return (
    <div className="ov">
      <header className="acc-head"><h1>Hello {user.name.split(" ")[0]}</h1><p>Your trips, payments and agreements in one place.</p></header>

      {toSign.map((b) => (
        <Link key={b._id} className="ov-alert" to={`/bookings/${b._id}/agreement`}><b>Sign your rental agreement</b><span>{b.carId?.displayName}, {showDay(b.startDate)}</span></Link>
      ))}

      <dl className="ov-stats">{numbers.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>

      {next ? (
        <section className="panel ov-next">
          {next.carId?.images?.[0] && <img src={carPhoto(next.carId)} alt="" width="900" height="600" />}
          <div>
            <span className="state">{WORDS[bookingState(next)] || "Confirmed"}</span>
            <h2>{next.carId?.displayName || "Your car"}</h2>
            <p><b>{showDay(next.startDate)}</b> to <b>{showDay(next.endDate)}</b>{next.pickupTime && `, ${timeText(next.pickupTime)}`}</p>
            <p>{next.drivingOption === "driver" ? ["With driver", next.driverId?.name].filter(Boolean).join(" ") : "Self drive"}{next.pickupAddress && `. ${next.pickupAddress}`}</p>
            <div className="row"><Link className="btn" to="/bookings">Open trip</Link><Link className="btn line" to={`/bookings/${next._id}/agreement`}>Agreement</Link></div>
          </div>
        </section>
      ) : <Notice title="No coming trips" text="Find a car and book it in a few minutes."><Link className="btn big" to="/cars">Browse cars</Link></Notice>}

      {items.length > 0 && (
        <section className="panel">
          <h2>Recent bookings</h2>
          <ul className="ov-list">
            {[...items].sort((a, b) => day(b.startDate).localeCompare(day(a.startDate))).slice(0, 5).map((b) => (
              <li key={b._id}>
                <Link to={`/bookings/${b._id}/invoice`}><b>{b.carId?.displayName || "Car removed"}</b><span>{showDay(b.startDate)} · {WORDS[bookingState(b)] || b.status}</span></Link>
                <strong>{formatRupees(paymentSummary(b).total)}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
