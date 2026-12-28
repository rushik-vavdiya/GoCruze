import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { plural, useFleet, useTitle } from "../storefront/fleet.js";
import { PageHero } from "../storefront/scenes.jsx";
import { Flow, LoadError, Pick, SearchBox } from "../storefront/ui.jsx";
import { photo as photoUrl } from "../storefront/photos.js";

const STEPS = [["Book online", "Pick the car, dates and a pickup time."], ["Visit the location", "Come to the pickup point you chose."], ["Collect the keys", "Show your licence and ID, pay at the counter and go."]];
const spot = (l) => (l.coordinates?.length === 2 ? `${l.coordinates[1]},${l.coordinates[0]}` : encodeURIComponent(`${l.name}, ${l.address?.city || ""}`));
const route = (l) => `https://www.google.com/maps/dir/?api=1&destination=${spot(l)}`;
const area = (l) => [l.address?.city, l.address?.state].filter(Boolean).join(", ");
const openNow = () => { const h = +new Date().toLocaleString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", hour12: false }); return h >= 7 && h < 22; };

export default function Locations() {
  useTitle("Pickup locations");
  const { cars, locations, ready, error, reload } = useFleet();
  const [state, setState] = useState("");
  const [text, setText] = useState("");
  const [id, setId] = useState("");
  const points = useRef(null), map = useRef(null);
  const [open] = useState(openNow);

  const states = useMemo(() => [...new Set(locations.map((l) => l.address?.state).filter(Boolean))], [locations]);
  const words = text.toLowerCase().trim();
  const list = locations.filter((l) => (!state || l.address?.state === state) && (!words || `${l.name} ${area(l)}`.toLowerCase().includes(words)));
  const on = list.find((l) => l._id === id) || list[0];
  const choose = (l) => { setId(l._id); if (innerWidth <= 820) map.current?.scrollIntoView(); };

  return (
    <>
      <PageHero car="velar" beam photo={photoUrl("night-road")} at="50% 60%">
        <h1>Find a pickup point near you</h1>
        <p className="lead">See every location, the cars waiting there, and get directions in one tap.</p>
        <SearchBox value={text} onChange={setText} onSubmit={() => points.current.scrollIntoView()} placeholder="City, area or state" label="Search locations" />
        <dl className="hero-facts">{[["Locations", locations.length], ["States", states.length], ["Cars ready", cars.length]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{ready ? v : "–"}</dd></div>)}</dl>
      </PageHero>
      <section className="wrap gap" id="points" ref={points}>
        <div className="bar2"><Pick label="Filter by state" value={state} onChange={setState} options={[["", "All states"], ...states.map((s) => [s, s])]} /><span className={`state${open ? "" : " off"}`}>{open ? "Open now, until 10 pm" : "Closed now, opens at 7 am"}</span></div>
        {error ? <LoadError title="Could not load the locations" text={error} retry={reload} /> : (
          <div className="finder">
            {on ? (
              <div className="map" ref={map}><iframe title={`Map of ${on.name}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://maps.google.com/maps?q=${spot(on)}&z=14&output=embed`} /><div className="map-tag"><div><h3>{on.name}</h3><p>{area(on)}</p></div><a className="btn" target="_blank" rel="noreferrer" href={route(on)}>Directions</a></div></div>
            ) : !ready && <div className="map wait" />}
            <ul className="places">
              {list.map((l) => <li key={l._id} className={`place${l === on ? " on" : ""}`}><button type="button" aria-pressed={l === on} onClick={() => choose(l)}><h3>{l.name}</h3><p>{area(l)}. {plural(l.carCount || 0, "car")} ready.</p></button><div className="row"><Link className="btn" to={`/cars?location=${l._id}`}>View cars</Link><a className="btn line" target="_blank" rel="noreferrer" href={route(l)}>Directions</a></div></li>)}
              {ready && !list.length && <li className="none"><h3>No locations found</h3><p>Try a different search or choose another state.</p></li>}
            </ul>
          </div>
        )}
      </section>
      <section className="wrap gap end"><div className="head"><h2>Pickup is simple</h2></div><Flow auto steps={STEPS} /></section>
    </>
  );
}
