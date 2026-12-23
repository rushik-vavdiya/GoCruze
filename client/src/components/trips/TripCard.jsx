import { Link } from "react-router-dom";
import { plural } from "../../storefront/fleet.js";
import { formatRupees, tripDates } from "../../utils/format.js";
import { imageUrl } from "../../utils/image.js";

// "Closed", "Full", "Only 3 left" or "Open". `cls` colours it in the admin panel, `tone` on the storefront.
export function tripBadge(trip) {
  if (trip.status === "closed") return { text: "Closed", cls: "bg-stone-800 text-white", tone: " off" };
  if (trip.isFull) return { text: "Full", cls: "bg-red-600 text-white", tone: " off" };
  if (trip.seatsLeft <= 5) return { text: `Only ${trip.seatsLeft} left`, cls: "bg-amber-400 text-stone-900", tone: " wait" };
  return { text: "Open", cls: "bg-emerald-600 text-white", tone: "" };
}
// What a customer reads: the number of seats says more than "Open"
export const seatText = (trip) => (trip.status === "closed" || trip.isFull || trip.seatsLeft <= 5 ? tripBadge(trip).text : `${plural(trip.seatsLeft, "seat")} left`);

// One trip in the list
export default function TripCard({ trip }) {
  const photo = trip.images[0] || trip.banner, { tone } = tripBadge(trip);
  return (
    <div className="card">
      <Link className="item" to={`/trips/${trip._id}`}>
        <div className="ph-pic">{photo && <img src={imageUrl(photo.url, 900)} alt="" width="900" height="600" loading="lazy" />}<span className={`state on-pic${tone}`}>{seatText(trip)}</span></div>
        <h3>{trip.title}</h3>
        <p>{plural(trip.days, "day")}, {tripDates(trip)}</p>
        {trip.places.length > 0 && <p>{trip.places.slice(0, 4).join(", ")}</p>}
        <p className="price"><b>{formatRupees(trip.pricePerMember * 100)}</b> a person</p>
      </Link>
    </div>
  );
}
