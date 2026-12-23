import { Link, useLocation } from "react-router-dom";
import { carPhoto, cutoutOf, showDay, timeText, useTitle } from "../storefront/fleet.js";
import { PageHero } from "../storefront/scenes.jsx";
import { Flow, Notice, Sum } from "../storefront/ui.jsx";
import { formatRupees } from "../utils/format.js";

const NEXT = [
  ["Keep your documents ready", "Bring your driving licence and a photo ID to pickup."],
  ["We may contact you", "Our team may call to confirm the pickup time. You pay at our office when you collect the car."],
  ["Collect your car", "Go to the pickup location on your start date, or meet your driver there."],
];

// Shown right after booking. The booking form passes the booking and the car.
export default function BookingSuccess() {
  const { state } = useLocation(), b = state?.booking, car = state?.car;
  useTitle(b ? "Booking confirmed" : "Your bookings");
  const place = [car?.location, [car?.address?.city, car?.address?.state].filter(Boolean).join(", ")].filter(Boolean).join(", ");
  const photo = car && carPhoto({ displayName: car.displayName, images: car.image ? [{ url: car.image }] : [] }, 1200);

  return (
    <>
      <PageHero slim car={cutoutOf(car?.displayName) || "fortuner"} photo="/design/photos/india-gate.webp?v=2" at="50% 88%">
        <h1>{b ? "You’re all set for your trip" : "Your bookings"}</h1>
        {b && <p className="lead">Booking reference {String(b._id).slice(-6).toUpperCase()}</p>}
      </PageHero>
      {b ? (
        <section className="wrap"><div className="ticket">
          {photo ? <img src={photo} alt={car.displayName} width="900" height="600" /> : <span />}
          <div><h2>{car?.displayName || "Your car"}</h2><Sum rows={[
            ["Dates", `${showDay(b.startDate)} to ${showDay(b.endDate)}`], ["Pickup", place || "See My trips"], ["Pickup time", timeText(b.pickupTime)],
            ["How you travel", b.drivingOption === "driver" ? "With driver" : "Self drive"], [b.pricingType === "perKm" ? "Estimate" : "Total", formatRupees(b.estimatedPaise), true],
          ]} /></div>
        </div></section>
      ) : <section className="wrap" style={{ paddingTop: "2.6rem" }}><Notice title="Your bookings" text="Open My trips to see your confirmed bookings."><Link className="btn big" to="/bookings">View my trips</Link></Notice></section>}
      <section className="wrap gap end"><div className="head"><h2>What happens next</h2></div><Flow auto steps={NEXT} />
        <div className="row" style={{ marginTop: "2.6rem" }}><Link className="btn big" to="/bookings">View my trips</Link><Link className="btn big line" to="/cars">Browse more cars</Link></div></section>
    </>
  );
}
