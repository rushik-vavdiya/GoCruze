import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { carThumb } from "../../storefront/engine.js";
import { carPhoto, cutoutOf, dailyRate } from "../../storefront/fleet.js";
import { compareScene, splitScene } from "../../storefront/scenes.js";
import { useScene } from "../../storefront/scenes.jsx";
import { formatRupees } from "../../utils/format.js";
import { cover, photo as photoUrl, screenSize } from "../../storefront/photos.js";

const splitW = Math.min(screenSize.w, 1500), splitH = splitW * (innerWidth <= 820 ? 1.18 : 0.48);
const SELF = photoUrl("drive-self", "", cover("drive-self", splitW * 0.75, splitH));
const DRIVEN = photoUrl("be-driven", "", cover("be-driven", splitW, splitH));

function Wheel() {
  return (
    <svg viewBox="0 0 200 200"><defs><radialGradient id="lea" cx=".5" cy=".3" r=".8"><stop offset="0" stopColor="#55585f" /><stop offset=".6" stopColor="#26282d" /><stop offset="1" stopColor="#0c0d0f" /></radialGradient><linearGradient id="met" x2="0" y2="1"><stop stopColor="#f3f4f6" /><stop offset="1" stopColor="#7d828c" /></linearGradient></defs>
      <circle cx="100" cy="100" r="84" fill="none" stroke="#08090a" strokeWidth="30" /><circle cx="100" cy="100" r="84" fill="none" stroke="url(#lea)" strokeWidth="25" /><circle cx="100" cy="100" r="76" fill="none" stroke="#fff" strokeOpacity=".18" strokeWidth="1.5" strokeDasharray="4 4" />
      <path d="M24 88q40-12 76-12t76 12l-4 26q-34 2-46 22l-10 42H84l-10-42q-12-20-46-22Z" fill="url(#lea)" /><path d="M38 97l26-5 3 13-28 4ZM162 97l-26-5-3 13 28 4ZM92 150h16l-3 22H95Z" fill="url(#met)" />
      <circle cx="100" cy="106" r="27" fill="#17181b" stroke="url(#met)" strokeWidth="3" /><path d="M94 16h12v24H94Z" fill="#ffb900" /><path d="M90 98l-8 8 8 8M110 98l8 8-8 8" fill="none" stroke="#ffb900" strokeWidth="4" /></svg>
  );
}

// What the same car costs with a driver and without one. Every car that has both prices per day is listed,
// those with a cut-out picture first: they drive in, the others show their photo.
function SameCar({ cars }) {
  const list = cars.filter((c) => dailyRate(c, "self") && dailyRate(c, "driver")).sort((a, b) => Number(!cutoutOf(a.displayName)) - Number(!cutoutOf(b.displayName)));
  const [pick, setPick] = useState("");
  const car = list.find((c) => c._id === pick) || list[0], cut = car && cutoutOf(car.displayName);
  const [stage, scene, on] = useScene(compareScene, true);
  useEffect(() => { if (cut) scene.current?.show(cut); }, [cut, scene, on]);

  return (
    <div className="same" style={car ? undefined : { visibility: "hidden" }}>
      <article className="way"><p className="rate"><b>{formatRupees(dailyRate(car, "driver"))}</b> a day with a driver</p>
        <ul><li>Verified, experienced drivers</li><li>Great for airports and events</li><li>Door-to-door pickup</li></ul>
        <Link className="btn big" to="/cars?drive=driver">Browse cars with driver</Link></article>
      <div className="same-car">
        <div className="same-view">
          <div className={`same-stage${car && !cut ? " still" : ""}`} aria-hidden="true" ref={stage} />
          {car && !cut && <img key={car._id} className="same-photo" src={carPhoto(car)} alt="" loading="lazy" decoding="async" />}
        </div>
        <h3 aria-live="polite">{car?.displayName}</h3>
        <div className="same-keys" role="group" aria-label="Choose a car to compare">
          {list.map((c) => {
            const k = cutoutOf(c.displayName);
            return <button type="button" key={c._id} aria-label={c.displayName} title={c.displayName} aria-pressed={c === car} onClick={() => setPick(c._id)}><img className={k ? undefined : "photo"} src={k ? carThumb(k) : carPhoto(c, 200)} alt="" loading="lazy" /></button>;
          })}
        </div>
      </div>
      <article className="way"><p className="rate"><b>{formatRupees(dailyRate(car, "self"))}</b> a day self drive</p>
        <ul><li>Pick up at a point near you</li><li>Daily or per-km plans</li><li>Fuel and tolls are yours</li></ul>
        <Link className="btn big" to="/cars?drive=self">Browse self-drive cars</Link></article>
    </div>
  );
}

export default function TwoWays({ cars }) {
  const [split] = useScene(splitScene, true);
  return (
    <section className="ways wrap">
      <div className="head">
        <h2>Drive yourself, or be driven</h2>
        <p>Drag the wheel to compare, then see what the same car costs each way.</p>
      </div>
      <div className="split" ref={split}>
        <img src={SELF} alt="A man at the wheel of a car on an open road" width="1900" height="1267" loading="lazy" decoding="async" draggable="false" />
        <img className="over" src={DRIVEN} alt="A chauffeur opening the door of a black Mercedes for a passenger" width="1900" height="1268" loading="lazy" decoding="async" draggable="false" />
        <div className="cap cap-l"><h3>Be driven</h3><p>Sit back while a trained driver does the road.</p></div>
        <div className="cap cap-r"><h3>Drive yourself</h3><p>Take the keys and set your own pace.</p></div>
        <input type="range" id="splitRange" min="25" max="92" defaultValue="50" aria-label="Compare being driven with driving yourself" />
        <div className="split-line" aria-hidden="true"><Wheel /></div>
      </div>
      <SameCar cars={cars} />
    </section>
  );
}
