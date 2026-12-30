import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { carFor, idOf, inWords, plural, shortPrice } from "../../storefront/fleet.js";
import { pointsScene } from "../../storefront/scenes.js";
import { useScene } from "../../storefront/scenes.jsx";

const KEYS = ["mini", "velar", "thar", "eclass", "swift", "bmw", "fortuner", "scorpio", "nexon"];

// Road signs over a night highway. Each sign brings in a car that really waits at that counter.
export default function PickupPoints({ cars, locations }) {
  const [id, setId] = useState("");
  const [el, scene, on] = useScene(pointsScene, true);
  const at = Math.max(0, id ? locations.findIndex((l) => l._id === id) : Math.min(3, locations.length - 1)), place = locations[at];
  const here = place && KEYS.find((k) => idOf(carFor(cars, k)?.locationId) === place._id);
  const key = here || (place && KEYS[at % KEYS.length]), car = here && carFor(cars, here);
  const cities = new Set(locations.map((l) => l.address?.city).filter(Boolean)).size;

  useEffect(() => { if (key) scene.current?.arrive(key); }, [key, scene, on]);

  return (
    <section className="points" ref={el}>
      <div className="wrap points-copy">
        <h2>{locations.length ? `${inWords(locations.length)} pickup point${locations.length === 1 ? "" : "s"}, ${inWords(cities).toLowerCase()} ${cities === 1 ? "city" : "cities"}` : "Pickup points near you"}</h2>
        <p>Choose a sign and a car from that counter pulls up.</p>
      </div>
      <div className="gantry wrap">
        <div className="truss" aria-hidden="true" />
        <div className="signs" role="group" aria-label="Pickup points">
          {locations.map((l) => <button type="button" key={l._id} aria-pressed={l === place} onClick={() => setId(l._id)}>{l.name}<span>{plural(cars.filter((c) => idOf(c.locationId) === l._id).length, "car")}</span></button>)}
        </div>
      </div>
      <div className="wrap arrive">
        {place && <Link id="arrive" aria-live="polite" to={car ? `/cars/${car._id}` : `/cars?location=${place._id}`}><b>{car ? car.displayName : place.name}</b><span>{car ? `Waiting at ${place.name}, ${shortPrice(car)}` : "See the cars waiting here"}</span></Link>}
      </div>
      <div className="points-stage" aria-hidden="true" />
      <div className="road" aria-hidden="true"><div className="lane" /></div>
    </section>
  );
}
