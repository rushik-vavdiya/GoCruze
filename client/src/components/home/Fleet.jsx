import { useEffect, useRef, useState } from "react";
import { carsOfType, plural } from "../../storefront/fleet.js";
import { CarHolders, CarItem, LoadError } from "../../storefront/ui.jsx";

const ORDER = ["suv", "luxury", "sedan", "hatchback", "muv", "electric", "traveller"];
const rank = (c) => ORDER.indexOf(c.slug) + 1 || 99;
export const sortTypes = (list) => [...list].sort((a, b) => rank(a) - rank(b));

export default function Fleet({ cars, categories, ready, error, reload }) {
  const [type, setType] = useState("");
  const [all, setAll] = useState(false);
  const box = useRef(null), jump = useRef(false);
  const types = sortTypes(categories.filter((c) => carsOfType(cars, c).length));
  const picked = categories.find((c) => c._id === type), list = picked ? carsOfType(cars, picked) : cars, cut = !picked && !all && list.length > 8;

  // After "Show all", keyboard users continue at the first new car
  useEffect(() => {
    if (all && jump.current) { jump.current = false; box.current.querySelectorAll("a")[8]?.focus({ preventScroll: true }); }
  }, [all]);

  return (
    <section className="fleet wrap" id="fleet">
      <div className="head">
        <h2>A car for every kind of trip</h2>
        <p>{ready && cars.length > 0 ? `${plural(cars.length, "car")}, all cleaned, inspected and insured before each handover.` : "All cleaned, inspected and insured before each handover."}</p>
      </div>
      <div className="filters" role="group" aria-label="Filter cars by type">
        {[{ _id: "", name: "All" }, ...types].map((c) => <button type="button" key={c._id} aria-pressed={c._id === type} onClick={() => setType(c._id)}>{c.name}</button>)}
      </div>
      {error ? <LoadError text={error} retry={reload} /> : (
        <div className="car-grid" aria-live="polite" ref={box}>
          {ready ? (cut ? list.slice(0, 8) : list).map((car) => <CarItem key={car._id} car={car} />) : <CarHolders count={8} />}
        </div>
      )}
      {cut && <button type="button" className="btn big line more" onClick={() => { jump.current = true; setAll(true); }}>Show all {plural(cars.length, "car")}</button>}
    </section>
  );
}
