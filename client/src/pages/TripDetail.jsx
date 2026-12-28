import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import * as tripApi from "../api/trip.api.js";
import CarGallery from "../components/cars/CarGallery.jsx";
import { seatText, tripBadge } from "../components/trips/TripCard.jsx";
import { CONTACT } from "../config/app.js";
import { plural, TEL, useTitle } from "../storefront/fleet.js";
import { Done, Field, OK, Submit, Tick, useForm, usePrefill } from "../storefront/forms.jsx";
import PhoneField from "../storefront/PhoneField.jsx";
import { PageHero } from "../storefront/scenes.jsx";
import { HelpBox, LoadError, Sum } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";
import { formatRupees, tripDates } from "../utils/format.js";
import { imageUrl } from "../utils/image.js";
import { photo as photoUrl } from "../storefront/photos.js";

const rupees = (n) => formatRupees(n * 100);

function BookTrip({ trip, onTrip }) {
  const [sent, setSent] = useState(null);
  const f = useForm({ members: "1", name: "", phone: "", email: "", note: "", agree: false }, {
    members: (v) => (!Number.isInteger(+v) || +v < 1 ? "At least 1 person" : +v > trip.seatsLeft ? `Only ${plural(trip.seatsLeft, "seat")} left` : ""),
    name: OK.name, phone: OK.phone, email: OK.email, agree: OK.yes("Please accept the trip rules"),
  });
  usePrefill(f);
  const members = Math.max(0, Math.floor(+f.values.members) || 0);
  const submit = f.submit(async ({ name, email, phone, note }) => {
    try {
      const r = await tripApi.bookTrip(trip._id, { name: name.trim(), email: email.trim(), phone, note, members });
      setSent({ ...r.booking, members });
      onTrip(r.trip);
    } catch (err) {
      tripApi.getTrip(trip._id).then((r) => onTrip(r.trip)).catch(() => {}); // the seats may have changed
      throw err;
    }
  });

  return (
    <section className="wrap gap end" id="book">
      <div className="head"><h2>Book your seats</h2><p>Tell us who is travelling. Our team will call you to confirm.</p></div>
      <div className="order">
        <div className="panel">
          {sent ? (
            <Done title="Seats reserved" text={<>Booking reference <b>{sent.ref}</b>. {plural(sent.members, "seat")} on {trip.title}, {rupees(sent.total)}. We sent the details to {sent.email}. For anything urgent call <a href={TEL}>{CONTACT.phone}</a>.</>}><Link className="btn big" to="/trips">See more trips</Link></Done>
          ) : trip.isClosed ? (
            <div className="none"><h2>Booking is closed</h2><p>{trip.isFull ? "All seats on this trip are booked." : "This trip is not taking bookings."}</p><Link className="btn big" to="/trips">See other trips</Link></div>
          ) : (
            <form className="stack" ref={f.form} onSubmit={submit} noValidate style={{ gap: "2rem" }}>
              <fieldset><legend>How many people?</legend><Field label={`Seats (${trip.seatsLeft} left)`} type="number" min="1" max={trip.seatsLeft} inputMode="numeric" {...f.bind("members")} /></fieldset>
              <fieldset><legend>Your details</legend><div className="two">
                <Field label="Full name" autoComplete="name" {...f.bind("name")} />
                <PhoneField label="Mobile number" {...f.bind("phone")} />
                <Field all label="Email" type="email" autoComplete="email" {...f.bind("email")} />
                <Field all as="textarea" label="Anything else? (optional)" rows={4} maxLength={1000} {...f.bind("note")} />
              </div></fieldset>
              <Tick {...f.bind("agree")}>I have read the {trip.rules.length ? <a href="#rules">trip rules</a> : "trip details"}.</Tick>
              <Submit busy={f.busy} failed={f.failed}>Book {plural(members || 1, "seat")}</Submit>
            </form>
          )}
        </div>
        <aside className="panel side"><h3>{trip.title}</h3><p>{tripDates(trip)}</p><p className="con-price"><b>{rupees((sent?.members ?? (members || 1)) * trip.pricePerMember)}</b> in total</p>
          <Sum rows={[["Price a person", rupees(trip.pricePerMember)], ["Seats", sent?.members ?? (members || 1)], ["Length", plural(trip.days, "day")]]} /><HelpBox /></aside>
      </div>
    </section>
  );
}

// One group trip: route, photos, what is included, rules and booking
export default function TripDetail() {
  const { id } = useParams();
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState("");
  useTitle(trip?.title || "Group trip");
  const load = useCallback(() => { setError(""); tripApi.getTrip(id).then((r) => setTrip(r.trip)).catch((err) => setError(getErrorMessage(err))); }, [id]);
  useEffect(() => { setTrip(null); load(); }, [load]);

  if (error) return <section className="page-top wrap end"><LoadError title="Could not open this trip" text={error} retry={load} /><p style={{ textAlign: "center" }}><Link to="/trips">See all trips</Link></p></section>;
  if (!trip) return <section className="page-top wrap end"><div className="wait" role="status" aria-label="Loading the trip" /></section>;

  // Without a banner the first photo is the banner, and it is not shown again below
  const banner = trip.banner?.url || trip.images[0]?.url, photos = trip.banner ? trip.images : trip.images.slice(1), { tone } = tripBadge(trip);
  return (
    <>
      <PageHero car="fortuner" photo={banner ? imageUrl(banner, 1920) : photoUrl("road-hills")} at="50% 50%">
        <h1 className="trip-name">{trip.title}</h1>
        <p className="lead">{trip.summary}</p>
        <div className="row">{!trip.isClosed && <a className="btn big" href="#book">Book seats</a>}<span className={`state${tone}`}>{seatText(trip)}</span></div>
      </PageHero>
      <section className="wrap gap">
        <dl className="keyfacts">{[["Dates", tripDates(trip)], ["Length", plural(trip.days, "day")], ["Seats", `${trip.seatsLeft} of ${trip.maxMembers} left`], ["Price a person", rupees(trip.pricePerMember)]].map(([dt, dd]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}</dl>
      </section>
      <section className="wrap gap"><div className={photos.length ? "trip-about" : undefined}>
        {photos.length > 0 && <CarGallery images={photos} name={trip.title} />}
        <div><h2>About this trip</h2><p className="trip-text">{trip.description || trip.summary}</p></div>
      </div></section>
      {trip.places.length > 0 && <section className="wrap gap"><div className="head"><h2>Places you will visit</h2></div><ol className="flow places">{trip.places.map((p) => <li key={p}><h3>{p}</h3></li>)}</ol></section>}
      {(trip.benefits.length > 0 || trip.rules.length > 0) && (
        <section className="wrap gap" id="rules"><div className="head"><h2>Good to know</h2></div><div className="rules">
          {trip.benefits.length > 0 && <div><h3>What is included</h3><ul className="ticks one">{trip.benefits.map((b) => <li key={b}>{b}</li>)}</ul></div>}
          {trip.rules.length > 0 && <div><h3>Trip rules</h3><ol>{trip.rules.map((r) => <li key={r}>{r}</li>)}</ol></div>}
        </div></section>
      )}
      <BookTrip key={trip._id} trip={trip} onTrip={setTrip} />
    </>
  );
}
