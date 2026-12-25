import { Link } from "react-router-dom";
import { bookingState } from "../../utils/format.js";
import { Panel } from "./Detail.jsx";
import StatusBadge from "./StatusBadge.jsx";

// Every status of every kind of booking and of the drivers, each with its number. A row opens the matching list.
const Rows = ({ rows }) => (
  <ul className="divide-y divide-stone-200">
    {rows.map(([status, label, count, to]) => (
      <li key={label}>
        <Link to={to} className="-mx-2 flex min-h-11 items-center justify-between gap-3 rounded-lg px-2 hover:bg-amber-50">
          <StatusBadge status={status} label={label} />
          <b className={`font-display text-xl tabular-nums ${count ? "text-stone-900" : "text-stone-400"}`}>{count ?? "–"}</b>
        </Link>
      </li>
    ))}
  </ul>
);

export default function StatusBoard({ bookings, drivers, trips, weddings, agreements }) {
  const of = (kind) => bookings.filter((b) => b.drivingOption === kind);
  const driven = of("driver"), self = of("self");
  const n = (list, ...states) => list.filter((b) => states.includes(bookingState(b))).length;
  const car = (list, kind, rows) => rows.map(([status, label, query = status, states = [status]]) => [status, label, n(list, ...states), `/admin/bookings?kind=${kind}&status=${query}`]);
  const who = (key, value) => drivers.filter((d) => d[key] === value).length;

  return (
    <div className="grid grid-cols-1 items-start gap-3 sm:gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Panel title="Car with driver" description={`${driven.length} bookings`}>
        <Rows rows={car(driven, "driver", [["waiting", "Needs a driver"], ["confirmed", "Confirmed"], ["start", "Check start photos"], ["running", "On the road"], ["checking", "Finished? Agree"], ["returning", "Car comes back"], ["completed", "Completed"], ["cancelled", "Cancelled"]])} />
      </Panel>
      <Panel title="Self drive" description={`${self.length} bookings`}>
        <Rows rows={car(self, "self", [["papers", "Check papers", "papers", ["papers", "papersAgain"]], ["bring", "Who brings the car?"], ["confirmed", "Confirmed"], ["running", "Customer has the car"], ["returning", "Car comes back"], ["completed", "Completed"], ["cancelled", "Cancelled"]])} />
      </Panel>
      <Panel title="Drivers" description={`${drivers.length} drivers`}>
        <Rows rows={[
          ["pending", "Waiting for approval", who("verification", "pending"), "/admin/drivers?verification=pending"],
          ["verified", "Approved", who("verification", "verified"), "/admin/drivers?verification=verified"],
          ["rejected", "Rejected", who("verification", "rejected"), "/admin/drivers?verification=rejected"],
          ["active", "Active", who("status", "active"), "/admin/drivers?verification=verified"],
          ["unavailable", "Not available", who("status", "unavailable"), "/admin/drivers?verification=verified"],
          ["retired", "Retired", who("status", "retired"), "/admin/drivers?verification=verified"],
        ]} />
      </Panel>
      <Panel title="Group trip bookings">
        <Rows rows={[["pending", "Waiting", trips?.pending, "/admin/trip-bookings?status=pending"], ["confirmed", "Confirmed", trips?.confirmed, "/admin/trip-bookings?status=confirmed"], ["cancelled", "Cancelled", trips?.cancelled, "/admin/trip-bookings?status=cancelled"]]} />
      </Panel>
      <Panel title="Helicopter and convoy">
        <Rows rows={["pending", "confirmed", "completed", "cancelled"].map((s) => [s, { pending: "Waiting", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled" }[s], weddings?.[s], `/admin/weddings?status=${s}`])} />
      </Panel>
      <Panel title="Rental agreements">
        <Rows rows={[["pending", "To prepare", agreements?.pending, "/admin/agreements?status=pending"], ["partial", "Waiting for customer", agreements?.issued, "/admin/agreements?status=issued"], ["verified", "Signed", agreements?.signed, "/admin/agreements?status=signed"]]} />
      </Panel>
    </div>
  );
}
