import { useCallback, useEffect, useState } from "react";
import * as bookingApi from "../../api/booking.api.js";
import { useAuth } from "../../context/AuthContext.js";
import { showDay } from "../../storefront/fleet.js";
import { RateDialog } from "./RateDriver.jsx";

const key = (id) => `gc-rate-later-${id}`;
const asked = (id) => { try { return localStorage.getItem(key(id)) === "1"; } catch { return false; } };
const remember = (id) => { try { localStorage.setItem(key(id), "1"); } catch { /* private window */ } };

// The newest finished ride with our driver, if the customer has not rated it and was not asked yet.
// Older rides stay in My trips, so one "Later" never brings up a row of old pop-ups.
function toAsk(items) {
  const last = items.filter((b) => b.status === "completed" && b.drivingOption === "driver" && b.driverId?.name)
    .sort((a, b) => String(b.endDate).localeCompare(String(a.endDate)))[0];
  return last && !last.driverRating?.stars && !asked(last._id) ? last : null;
}

// Asks for a review of the driver once a ride is completed
export default function RatePrompt() {
  const { user } = useAuth();
  const [found, setFound] = useState(null);

  const look = useCallback(() => {
    if (!user) return;
    bookingApi.getMyBookings().then((r) => setFound({ user, booking: toAsk(r.items) })).catch(() => {});
  }, [user]);
  useEffect(() => {
    look();
    window.addEventListener("notified", look); // the news that the trip is complete
    window.addEventListener("rated", look);
    return () => { window.removeEventListener("notified", look); window.removeEventListener("rated", look); };
  }, [look]);

  const booking = user && found?.user === user ? found.booking : null;
  if (!booking) return null;
  const done = () => { remember(booking._id); setFound(null); };
  return (
    <RateDialog key={booking._id} booking={booking} open later="Later" onClose={done}
      intro={`Your ride in the ${booking.carId?.displayName || "car"} on ${showDay(booking.startDate)} is complete. You can also do this later in My trips, under Past.`}
      onSaved={() => { done(); window.dispatchEvent(new Event("notified")); }} />
  );
}
