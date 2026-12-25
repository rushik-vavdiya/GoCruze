import { LogoArt } from "../storefront/logo.jsx";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as bookingApi from "../api/booking.api.js";
import { CONTACT } from "../config/app.js";
import { ROLES } from "../config/roles.js";
import { useAuth } from "../context/AuthContext.js";
import { plural, showDay, useTitle } from "../storefront/fleet.js";
import { getErrorMessage } from "../utils/errors.js";
import { formatRupees, paymentSummary } from "../utils/format.js";

const Lines = ({ rows }) => <dl>{rows.filter(Boolean).map(([k, v, total], i) => <div key={k + i} className={total ? "tot" : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;

// A receipt for one booking. Print also offers "Save as PDF". Admins can open any booking, customers their own.
export default function Invoice() {
  useTitle("Rental receipt");
  const { id } = useParams();
  const { user } = useAuth();
  const [b, setBooking] = useState(null);
  const [error, setError] = useState("");
  const admin = user.role === ROLES.ADMIN;

  useEffect(() => {
    let live = true;
    (admin ? bookingApi.getBooking(id).then((r) => r.booking) : bookingApi.getMyBookings().then((r) => r.items.find((x) => x._id === id)))
      .then((found) => { if (live) found ? setBooking(found) : setError("Booking not found."); })
      .catch((err) => live && setError(getErrorMessage(err)));
    return () => { live = false; };
  }, [id, admin]);

  const back = admin ? <Link className="btn line" to={`/admin/bookings/${id}`}>Back to the booking</Link> : <Link className="btn line" to="/bookings">Back to my trips</Link>;
  if (!b) return <section className="bill-page" style={{ minHeight: "80svh" }}><div className="row">{back}</div><div className="bill" role={error ? "alert" : "status"}><p>{error || "Loading your receipt…"}</p></div></section>;

  const { base, total, paid, fuel, balance, back: over, status } = paymentSummary(b), who = b.userId?.name ? b.userId : user, final = b.finalPaise ?? null, gone = b.status === "cancelled";
  const given = (b.fuel || []).filter((f) => f.by === "customer" && ["cash", "online"].includes(f.settle)).reduce((n, f) => n + f.amountPaise, 0);
  const allowance = (b.allowancePaise || 0) * b.days, ride = base - allowance; // the base price already includes the allowance
  return (
    <section className="bill-page">
      <div className="row">{back}<button type="button" className="btn" onClick={() => window.print()}>Print receipt</button></div>
      <div className="bill">
        <p className="logo" role="img" aria-label="GoCruze"><LogoArt /></p><p>{CONTACT.address}</p><p>{CONTACT.phone}</p>
        <h1>Rental receipt</h1>
        <Lines rows={[["Receipt no", String(b._id).slice(-8).toUpperCase()], ["Date", showDay(b.createdAt)], ["Customer", who.name], who.phone && ["Phone", who.phone]]} />
        <Lines rows={[["Car", b.carId?.displayName || "Car removed"], b.carId?.registration && ["Number plate", b.carId.registration], ["Travel", b.drivingOption === "driver" ? ["With driver", b.driverId?.name].filter(Boolean).join(" ") : "Self drive"], ["Pickup", showDay(b.startDate)], ["Return due", showDay(b.endDate)], b.returnedOn && ["Returned", showDay(b.returnedOn)], (b.actualKm ?? null) !== null && ["Car meter", `${b.startOdometer} to ${b.endOdometer} km`], b.status === "completed" && b.keyAt && ["Ride finished, key back", showDay(b.keyAt)]]} />
        <Lines rows={[
          b.pricingType === "perKm" ? [final !== null ? `${b.actualKm} km × ${formatRupees(b.ratePaise)}` : "Trip (minimum)", formatRupees(ride)] : [`${plural(b.days, "day")} × ${formatRupees(b.ratePaise)}`, formatRupees(ride)],
          allowance > 0 && ["Driver allowance", formatRupees(allowance)],
          b.extraRentPaise > 0 && [`Extra rent, ${plural(b.extraDays, "day")}`, formatRupees(b.extraRentPaise)],
          b.penaltyPaise > 0 && [`Late penalty, ${plural(b.extraDays, "day")}`, formatRupees(b.penaltyPaise)],
        ]} />
        {b.payments?.length > 0 && <Lines rows={b.payments.map((p) => [`${showDay(p.paidAt)}, ${p.method === "cash" ? "cash" : "online"}`, formatRupees(p.amountPaise)])} />}
        <Lines rows={[[b.pricingType === "perKm" && final === null ? "Estimate" : "Total", formatRupees(total), true], ["Paid", formatRupees(paid)], fuel > 0 && ["Fuel you paid, cut from the rent", `−\u00a0${formatRupees(fuel)}`], over > 0 ? ["You get back", formatRupees(over)] : ["Balance due", formatRupees(balance)]]} />
        {given > 0 && <Lines rows={[["Fuel money given back to you", formatRupees(given)]]} />}
        {b.drivingOption === "driver" && <p>Food, hotel, toll and other costs on the way are not part of this bill.</p>}
        <p className="stamp">{gone ? "Cancelled" : status === "paid" ? "Paid" : status === "partial" ? "Part paid" : "Unpaid"}</p>
        <p style={{ marginTop: ".8rem" }}>Late return: extra day rent plus a penalty per day.</p>
        <p><b>Thank you, drive safe!</b></p>
      </div>
    </section>
  );
}
