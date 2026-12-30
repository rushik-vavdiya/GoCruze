import { Link } from "react-router-dom";
import { plural } from "../../storefront/fleet.js";
import { formatRupees, tripDates } from "../../utils/format.js";
import { imageSet } from "../../utils/image.js";

// "Closed", "Full", "Only 3 left" or "Open". `cls` colours it in the admin panel, `tone` on the storefront.
export function tripBadge(trip) {
  if (trip.status === "closed") return { text: "Closed", cls: "bg-stone-800 text-white", tone: " off" };
  if (trip.isFull) return { text: "Full", cls: "bg-red-600 text-white", tone: " off" };
  if (trip.seatsLeft <= 5) return { text: `Only ${trip.seatsLeft} left`, cls: "bg-amber-400 text-stone-900", tone: " wait" };
  return { text: "Open", cls: "bg-emerald-600 text-white", tone: "" };
}
// What a customer reads: the number of seats says more than "Open"
export const seatText = (trip) => (trip.status === "closed" || trip.isFull || trip.seatsLeft <= 5 ? tripBadge(trip).text : `${plural(trip.seatsLeft, "seat")} left`);

// How wide the photo is drawn in the grid
const CARD = "(max-width: 600px) 92vw, (max-width: 820px) 48vw, (max-width: 1240px) 34vw, 360px";

// One trip in the list
export default function TripCard({ trip }) {
  const photo = trip.images[0] || trip.banner, { tone } = tripBadge(trip);
  return (
    <div className="card">
      <Link className="item" to={`/trips/${trip._id}`}>
        <div className="ph-pic">{photo && <img {...imageSet(photo.url, [360, 480, 720, 900, 1200], CARD)} alt="" width="900" height="600" loading="lazy" decoding="async" />}<span className={`state on-pic${tone}`}>{seatText(trip)}</span></div>
        <h3>{trip.title}</h3>
        <p>{plural(trip.days, "day")}, {tripDates(trip)}</p>
        {trip.places.length > 0 && <p>{trip.places.slice(0, 4).join(", ")}</p>}
        <p className="price"><b>{formatRupees(trip.pricePerMember * 100)}</b> a person</p>
      </Link>
    </div>
  );
}
