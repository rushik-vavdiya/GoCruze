import { useCallback, useEffect, useState } from "react";
import * as tripApi from "../api/trip.api.js";
import TripCard from "../components/trips/TripCard.jsx";
import { useTitle } from "../storefront/fleet.js";
import { PageHero } from "../storefront/scenes.jsx";
import { CarHolders, Flow, LoadError, Notice } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";
import { photo as photoUrl } from "../storefront/photos.js";

const STEPS = [["Pick a trip", "Every trip has fixed dates and a planned route."], ["Choose your seats", "Tell us how many people are coming."], ["We confirm", "Our team calls you to confirm the booking."], ["Travel together", "We handle the cars, the drivers and the route."]];

// Group trips. Each card opens the trip, where seats are booked.
export default function Trips() {
  useTitle("Group trips");
  const [trips, setTrips] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => { setError(""); tripApi.getTrips().then((r) => setTrips(r.items)).catch((err) => setError(getErrorMessage(err))); }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHero car="fortuner" photo={photoUrl("road-hills")} at="50% 45%">
        <h1>Travel together, drive happy</h1>
        <p className="lead">Join a planned group trip. We handle the cars, drivers and route.</p>
        <div className="row"><a className="btn big" href="#trips">See upcoming trips</a></div>
      </PageHero>
      <section className="wrap gap" id="trips">
        <div className="head"><h2>Upcoming trips</h2><p>A trip closes when all its seats are booked.</p></div>
        {error ? <LoadError title="Could not load the trips" text={error} retry={load} /> : trips?.length === 0 ? <Notice title="No trips right now" text="New trips are added often. Please check back soon." /> : (
          <div className="car-grid">{trips ? trips.map((t) => <TripCard key={t._id} trip={t} />) : <CarHolders count={4} />}</div>
        )}
      </section>
      <section className="wrap gap end"><div className="head"><h2>How it works</h2></div><Flow auto steps={STEPS} /></section>
    </>
  );
}
