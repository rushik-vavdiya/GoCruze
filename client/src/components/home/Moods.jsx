import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bySlug, carPhotoSet, plural, shortPrice } from "../../storefront/fleet.js";
import { photo as photoUrl, screenSize } from "../../storefront/photos.js";
import { cabinScene } from "../../storefront/scenes.js";
import { useScene } from "../../storefront/scenes.jsx";

/* photo, name, line, horizon %, vanishing point %, the three cars that suit it */
const MOODS = [
  ["road-coast", "Coastal drives", "Beaches and sea roads", 56, 75, ["mini-cooper-s", "mahindra-thar", "honda-city"]],
  ["road-hills", "Hill escapes", "Mountain weekends", 46, 65, ["toyota-fortuner", "mahindra-scorpio-n", "tata-harrier"]],
  ["road-heritage", "Heritage trails", "Forts, palaces and old cities", 43, 32, ["toyota-innova-crysta", "mercedes-benz-e-class", "hyundai-verna"]],
  ["drive-highway", "Open highways", "Long, easy road trips", 64, 50, ["bmw-530i", "hyundai-creta", "audi-a6"]],
  ["road-lake", "Lake getaways", "Quiet, scenic stays", 75, 42, ["kia-carens", "maruti-suzuki-ertiga", "kia-seltos"]],
];

const CABIN = photoUrl("cabin-day", "", Math.min(screenSize.w, 1500) * (innerWidth <= 820 ? 2.05 : 1) * 1.03 * (devicePixelRatio || 1));

// The view from the driver's seat. Each road comes with cars that suit it.
export default function Moods({ cars }) {
  const [i, setI] = useState(0);
  const [el, scene, on] = useScene((root) => cabinScene(root, () => setI((n) => (n + 1) % MOODS.length)), true);
  const [photo, name, line, hz, vx, slugs] = MOODS[i];
  const suited = slugs.map((s) => bySlug(cars, s)).filter(Boolean);

  useEffect(() => { scene.current?.look(photo, hz, vx); }, [photo, hz, vx, scene, on]);
  // the next road is fetched while this one is being driven
  useEffect(() => {
    const t = setTimeout(() => { if (el.current?.classList.contains("soon") && !el.current.classList.contains("rest")) scene.current?.warm(MOODS[(i + 1) % MOODS.length][0]); }, 3000);
    return () => clearTimeout(t);
  }, [i, el, scene]);

  return (
    <section className="moods wrap" ref={el}>
      <div className="head">
        <h2>Pick a mood, we’ll find the car</h2>
        <p>Take the driver’s seat and choose the view. Each one comes with three cars that suit the trip.</p>
      </div>
      <div className="moodkeys" role="group" aria-label="Choose a journey">
        {MOODS.map((m, k) => <button type="button" key={m[0]} aria-pressed={k === i} onPointerEnter={() => scene.current?.warm(m[0])} onClick={() => { scene.current?.pick(); setI(k); }}><img src={`/design/photos/${m[0]}-s.webp`} alt="" loading="lazy" />{m[1]}</button>)}
      </div>
      <div className="cabin">
        <div className="cab">
          <div className="views" aria-hidden="true" />
          <div className="wiper" aria-hidden="true" />
          <img className="dashb" src={CABIN} decoding="async" alt="View from inside a car, looking out through the windscreen" width="2200" height="1458" loading="lazy" />
          <div className="satnav" aria-hidden="true"><svg viewBox="0 0 126 74"><path d="M-5 14 40 30 131 6M22-5 40 30 34 80M92-5 80 80M34 62 131 52" fill="none" stroke="#3f7a62" strokeWidth="3" /><path d="M-5 60C30 58 28 30 58 34s34-14 73-26" fill="none" stroke="#fff" strokeWidth="8" /><path className="go" d="M-5 60C30 58 28 30 58 34s34-14 73-26" fill="none" stroke="#ffb900" strokeWidth="5" strokeDasharray="14 8" /><circle cx="58" cy="34" r="6" fill="#16171b" stroke="#fff" strokeWidth="3" /></svg></div>
        </div>
      </div>
      <div className="trip-card">
        <div className="trip-what" aria-live="polite"><h3>{name}</h3><p>{line}</p><Link className="btn big" to="/cars">See all cars</Link></div>
        <ul className="trip-cars">
          {suited.map((car) => <li key={photo + car._id}><Link to={`/cars/${car._id}`}><span className="pic"><img {...carPhotoSet(car, "(max-width: 600px) 84vw, (max-width: 820px) 120px, (max-width: 1240px) 32vw, 340px")} alt="" width="900" height="600" loading="lazy" decoding="async" /></span><b>{car.displayName}</b><small>{shortPrice(car)}, {plural(car.seats, "seat")}</small></Link></li>)}
        </ul>
      </div>
    </section>
  );
}
