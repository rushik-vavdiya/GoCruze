import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShareLocation } from "../components/bookings/TripDesk.jsx";
import { carPhoto, cutoutOf, showDay, timeText, useTitle } from "../storefront/fleet.js";
import { PageHero } from "../storefront/scenes.jsx";
import { Flow, Notice, Sum } from "../storefront/ui.jsx";
import { formatRupees } from "../utils/format.js";
import { photo as photoUrl } from "../storefront/photos.js";

const NEXT = [
  ["We check your licence and ID", "The car is reserved for you. You get a message when your booking is confirmed."],
  ["We bring the car to you", "One of our drivers comes to your address on the start date. Share your live location, so we find you."],
  ["Meter photo, key, go", "Look at the car together and take a photo of the car meter. You get the key and drive."],
  ["Bring it back and pay", "Come to our office at the end. We check the car and the meter, you pay, and your bill is ready."],
];

const NEXT_DRIVER = [
  ["We choose your driver", "The car is reserved for you. You get a message as soon as your driver is chosen."],
  ["We may contact you", "Our team may call to confirm the pickup time and address."],
  ["Your driver picks you up", "Be ready at your pickup address on the start date. Share your live location, so your driver finds you."],
  ["Both take a photo of the meter", "When you are all in the car, you and your driver send a photo. Our office checks both, then the ride starts."],
];

// Shown right after booking. The booking form passes the booking and the car.
export default function BookingSuccess() {
  const { state } = useLocation(), [b, setBooking] = useState(state?.booking), car = state?.car, driven = b?.drivingOption === "driver";
  useTitle(b ? ("Booking received") : "Your bookings");
  const place = [car?.location, [car?.address?.city, car?.address?.state].filter(Boolean).join(", ")].filter(Boolean).join(", ");
  const photo = car && carPhoto({ displayName: car.displayName, images: car.image ? [{ url: car.image }] : [] }, 1200);

  return (
    <>
      <PageHero slim car={cutoutOf(car?.displayName) || "fortuner"} photo={photoUrl("india-gate")} at="50% 88%">
        <h1>{b ? ("We got your booking") : "Your bookings"}</h1>
        {b && <p className="lead">Booking reference {String(b._id).slice(-6).toUpperCase()}</p>}
      </PageHero>
      {b ? (
        <section className="wrap"><div className="ticket">
          {photo ? <img src={photo} alt={car.displayName} width="900" height="600" /> : <span />}
          <div><h2>{car?.displayName || "Your car"}</h2><Sum rows={[
            ["Dates", `${showDay(b.startDate)} to ${showDay(b.endDate)}`], [driven ? "Pickup" : "We bring it to", b.pickupAddress || place || "See My trips"], ["Pickup time", timeText(b.pickupTime)],
            ["How you travel", b.drivingOption === "driver" ? "With driver" : "Self drive"], [b.pricingType === "perKm" ? "Estimate" : "Total", formatRupees(b.estimatedPaise), true],
          ]} /></div>
        </div>
          <p style={{ margin: "1.2rem 0" }}><Link className="btn line" to={`/bookings/${b._id}/agreement`}>View your rental agreement</Link></p>
          <div className="gc-share"><ShareLocation b={b} onChange={() => setBooking((x) => ({ ...x, shareLocation: !x.shareLocation }))} /></div>
        </section>
      ) : <section className="wrap" style={{ paddingTop: "2.6rem" }}><Notice title="Your bookings" text="Open My trips to see your confirmed bookings."><Link className="btn big" to="/bookings">View my trips</Link></Notice></section>}
      <section className="wrap gap end"><div className="head"><h2>What happens next</h2></div><Flow auto steps={driven ? NEXT_DRIVER : NEXT} />
        <div className="row" style={{ marginTop: "2.6rem" }}><Link className="btn big" to="/bookings">View my trips</Link><Link className="btn big line" to="/cars">Browse more cars</Link></div></section>
    </>
  );
}
