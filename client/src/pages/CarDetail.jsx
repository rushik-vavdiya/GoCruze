import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import * as carApi from "../api/car.api.js";
import BookingCard from "../components/cars/BookingCard.jsx";
import CarGallery from "../components/cars/CarGallery.jsx";
import { capitalize } from "../components/cars/filterOptions.js";
import { cutoutOf, idOf, plural, useFleet, useTitle } from "../storefront/fleet.js";
import { RoadStrip } from "../storefront/scenes.jsx";
import { CarTile, Heart, LoadError } from "../storefront/ui.jsx";
import { getErrorMessage } from "../utils/errors.js";
import { formatRupees } from "../utils/format.js";

const directions = (place) => {
  const [lng, lat] = place.coordinates?.coordinates || place.coordinates || [];
  return `https://www.google.com/maps/dir/?api=1&destination=${lat && lng ? `${lat},${lng}` : encodeURIComponent([place.name, place.address?.city].filter(Boolean).join(", "))}`;
};
const priceOf = (car) => car.plans?.find((p) => p.isActive !== false && p.pricingType === "daily")?.ratePaise || 0;

// Four other cars: the same type first, then a similar price
function similar(car, cars) {
  const others = cars.filter((c) => c._id !== car._id), same = (c) => idOf(c.categoryId) === idOf(car.categoryId);
  return [...others.filter(same), ...others.filter((c) => !same(c)).sort((a, b) => Math.abs(priceOf(a) - priceOf(car)) - Math.abs(priceOf(b) - priceOf(car)))].slice(0, 4);
}

export default function CarDetail() {
  const { id } = useParams();
  const { search } = useLocation();
  const { cars, locations } = useFleet();
  const [car, setCar] = useState(null);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState(null);
  const [formSeen, setFormSeen] = useState(false);

  const load = useCallback(() => {
    let live = true;
    setCar(null); setMissing(false); setError("");
    carApi.getCar(id).then((r) => live && setCar(r.car)).catch((err) => {
      if (!live) return;
      if ([400, 404].includes(err.response?.status)) setMissing(true); else setError(getErrorMessage(err));
    });
    return () => { live = false; };
  }, [id]);
  useEffect(() => load(), [load]);

  // On phones the price bar at the bottom hides while the form itself is on screen
  useEffect(() => {
    if (!car) return;
    const watch = new IntersectionObserver(([x]) => setFormSeen(x.isIntersecting));
    watch.observe(document.getElementById("buy"));
    return () => watch.disconnect();
  }, [car]);

  // The list of pickup points has the map position, the car only has the name
  const place = car?.locationId && (locations.find((l) => l._id === idOf(car.locationId)) || car.locationId), city = place?.address?.city;
  useTitle(car ? `${car.displayName} on rent${city ? ` in ${city}` : ""}` : missing ? "Car not found" : "Car");

  if (missing) return <section className="wrap carp end"><div className="none"><h1>Car not found</h1><p>This car may have been removed, or the link is incorrect.</p><Link className="btn big" to="/cars">See all cars</Link></div></section>;
  if (error) return <section className="wrap carp end"><LoadError title="Could not load this car" text={error} retry={load} /></section>;
  if (!car) return <section className="wrap carp end" role="status" aria-label="Loading car"><nav className="crumb"><Link to="/">Home</Link><Link to="/cars">Cars</Link></nav><div className="car-top"><div className="wait" style={{ aspectRatio: "3/2" }} /><div className="wait" style={{ minHeight: 560 }} /></div></section>;

  const cutout = cutoutOf(car.displayName), spec = [["Seats", car.seats], ["Fuel", capitalize(car.fuel)], ["Gearbox", capitalize(car.transmission)], ["Colour", car.colour]].filter(([, v]) => v);
  const about = [[car.categoryId?.name, car.year].filter(Boolean).join(", "), place?.name && `Pick up at ${place.name}`].filter(Boolean).join(". ");
  return (
    <>
      <section className="wrap carp" id="car">
        <nav className="crumb" aria-label="Breadcrumb"><Link to="/">Home</Link><Link to="/cars">Cars</Link><span aria-current="page">{car.displayName}</span></nav>
        <div className="car-top">
          <div>
            <CarGallery images={car.images || []} name={car.displayName} />
            <div className="car-head">
              <div><h1>{car.displayName}</h1>{about && <p>{about}.</p>}</div>
              <div className="row">{car.registration && <span className="plate" title="Number plate">{car.registration}</span>}<span style={{ position: "relative", width: 46 }}><Heart car={car} /></span></div>
            </div>
            <dl className="spec">{spec.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            <div className="car-text">
              {car.description && <><h2>About this car</h2><p>{car.description}</p></>}
              {car.features?.length > 0 && <><h2>What is included</h2><ul className="ticks">{car.features.map((x) => <li key={x}>{x}</li>)}</ul></>}
              {place?.name && <><h2>Pickup location</h2><div className="banner"><div><h3>{place.name}</h3><p>{[city, place.address?.state, "India"].filter(Boolean).join(", ")}. Open daily, 7 am to 10 pm.</p></div><a className="btn big line" target="_blank" rel="noreferrer" href={directions(place)}>Get directions</a></div></>}
            </div>
          </div>
          <BookingCard key={car._id} car={car} search={search} onPrice={setPlan} />
        </div>
      </section>
      {cutout && <RoadStrip key={cutout} car={cutout} />}
      {cars.length > 1 && <section className="wrap gap end"><div className="head"><h2>Similar cars</h2><Link className="btn big line" to="/cars">See all {plural(cars.length, "car")}</Link></div><div className="car-grid" id="similar">{similar(car, cars).map((c) => <CarTile key={c._id} car={c} />)}</div></section>}
      {plan && <div className={`phone-buy${formSeen ? " hide" : ""}`} id="phoneBuy"><span><b>{formatRupees(plan.ratePaise)}</b> {plan.pricingType === "daily" ? "a day" : "per km"}</span><a className="btn" href="#buy">Book now</a></div>}
    </>
  );
}
