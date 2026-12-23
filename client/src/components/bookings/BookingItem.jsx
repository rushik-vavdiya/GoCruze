import { Link } from "react-router-dom";
import { carPhoto, plural, showDay, timeText, today } from "../../storefront/fleet.js";
import { Sum } from "../../storefront/ui.jsx";
import { formatRupees, paymentSummary } from "../../utils/format.js";
import { perKmPrice } from "./TripSummary.jsx";

const known = (n) => n !== null && n !== undefined;

// Meter photos, kilometres and the final amount of a per-km trip
function Meter({ b }) {
  const done = known(b.actualKm) && known(b.finalPaise), price = done && perKmPrice(b, b.actualKm);
  const photos = [["Start", b.startMeterImage, b.startOdometer], ["End", b.endMeterImage, b.endOdometer]].filter(([, im]) => im?.url);
  return (
    <div className="meter-box">
      <h4>Per km trip</h4>
      {!done && <p>{b.tripStartedAt ? `Trip started at ${b.startOdometer} km on the meter. The final amount is calculated when the trip ends.` : `${formatRupees(b.ratePaise)} per km. The final amount is calculated from the kilometres driven when the trip ends.${b.estimatedKm > 0 ? ` Estimated distance: ${b.estimatedKm} km.` : ""}`}</p>}
      {photos.length > 0 && <div className="meter-pics">{photos.map(([name, im, km]) => <a key={name} href={im.url} target="_blank" rel="noreferrer"><img src={im.url} alt={`${name} meter photo`} loading="lazy" />{name}: <b>{km} km</b></a>)}</div>}
      {done && <Sum rows={[
        [`Kilometres driven (${b.endOdometer} − ${b.startOdometer})`, `${b.actualKm} km`],
        [`${b.actualKm} km × ${formatRupees(b.ratePaise)}`, formatRupees(price.kmCharge)],
        price.kmCharge < price.minimum && ["Minimum charge applied", formatRupees(price.minimum)],
        price.allowance > 0 && [`Driver allowance × ${plural(b.days, "day")}`, formatRupees(price.allowance)],
        ["Amount to pay", formatRupees(b.finalPaise), true],
      ]} />}
      {b.tripNote && <p className="hint">Note: {b.tripNote}</p>}
    </div>
  );
}

// One booking in My trips. onCancel(booking) asks before cancelling.
export default function BookingItem({ booking: b, onCancel }) {
  const car = b.carId, pay = paymentSummary(b), live = b.status === "confirmed", perKm = b.pricingType === "perKm";
  const canCancel = live && !b.tripStartedAt && String(b.endDate).slice(0, 10) >= today();
  const paid = pay.status === "paid" ? "Paid." : pay.status === "partial" ? `Paid ${formatRupees(pay.paid)}, ${formatRupees(pay.balance)} to go.` : b.status === "cancelled" ? "" : "Pay at our office.";
  const name = car?.displayName || "Car removed";
  const line = [b.drivingOption === "driver" ? "With driver" : "Self drive", car?.locationId?.name && `pickup at ${car.locationId.name}`, b.pickupTime && timeText(b.pickupTime)].filter(Boolean).join(", ");
  return (
    <li className="tripl">
      {car?.images?.[0] ? <img src={carPhoto(car)} alt="" width="900" height="600" loading="lazy" /> : <span className="wait" style={{ minHeight: 0, aspectRatio: "3/2", animation: "none" }} />}
      <div>
        <span className={`state${b.status === "cancelled" ? " off" : ""}`}>{live && b.tripStartedAt ? "Trip in progress" : b.status[0].toUpperCase() + b.status.slice(1)}</span>
        <h3 style={{ marginTop: ".6rem" }}>{car?._id ? <Link to={`/cars/${car._id}`}>{name}</Link> : name}</h3>
        <p className="when">{showDay(b.startDate)} to {showDay(b.endDate)}, {plural(b.days, "day")}</p>
        <p>{line}. Booking {String(b._id).slice(-6).toUpperCase()}. {paid}</p>
      </div>
      <div className="money">
        <b>{formatRupees(pay.total)}</b>
        {perKm && <span className="hint">{known(b.finalPaise) ? "final amount" : "estimate"}</span>}
        <Link className="btn line" to={`/bookings/${b._id}/invoice`}>View invoice</Link>
        {canCancel && <button type="button" className="linkish" onClick={() => onCancel(b)}>Cancel booking</button>}
      </div>
      {perKm && b.status !== "cancelled" && <Meter b={b} />}
    </li>
  );
}
