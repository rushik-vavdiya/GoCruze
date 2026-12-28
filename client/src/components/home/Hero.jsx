import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CARS, carImg } from "../../storefront/engine.js";
import { carFor, plural, shortPrice, slugOf } from "../../storefront/fleet.js";
import { heroScene } from "../../storefront/scenes.js";
import { DrawnScene, useScene } from "../../storefront/scenes.jsx";

const KEYS = ["mini", "thar", "bmw", "swift", "nexon"];

// The driving stage: pick a car, hold the pedal and it goes faster.
export default function Hero({ user, cars, ready }) {
  const [key, setKey] = useState("mini");
  const [down, setDown] = useState(false);
  // Only cars the fleet still has. While the list loads, all five are shown.
  const has = ready ? KEYS.filter((k) => carFor(cars, k)) : KEYS, keys = has.length ? has : KEYS;
  const keysNow = useRef(keys);
  keysNow.current = keys;
  const [el, scene] = useScene((root) => heroScene(root, () => setKey((k) => { const all = keysNow.current; return all[(all.indexOf(k) + 1) % all.length]; })));
  const car = carFor(cars, key);

  useEffect(() => { scene.current?.choose(key); }, [key, scene]);
  // the next car is fetched before it drives in
  useEffect(() => {
    const t = setTimeout(() => { const all = keysNow.current; scene.current?.warm(all[(all.indexOf(key) + 1) % all.length]); }, 4000);
    return () => clearTimeout(t);
  }, [key, scene]);
  useEffect(() => { if (!keysNow.current.includes(key)) setKey(keysNow.current[0]); }, [cars, key]);

  // while the dash is in the bottom corner of the screen, the chat button would cover the car's price
  useEffect(() => {
    const dash = el.current.querySelector(".dash");
    const check = () => {
      const box = dash.getBoundingClientRect();
      document.documentElement.classList.toggle("dash-at-chat", box.top < window.innerHeight && box.bottom > window.innerHeight - 76);
    };
    const size = new ResizeObserver(check);
    size.observe(el.current);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      size.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      document.documentElement.classList.remove("dash-at-chat");
    };
  }, [el]);

  const press = (on) => { scene.current?.press(on); setDown(on); };

  return (
    <section className="hero" data-scene={key} ref={el}>
      <DrawnScene />
      <div className="hero-copy">
        <h1 id="headline"><span>Drive somewhere</span> <span>worth remembering</span></h1>
        <div className="hero-side">
          <p>Self-drive or with a driver. Clean cars, clear pricing and pickup points across the city.</p>
          <div className="row">
            <Link className="btn big" to="/cars">Browse cars</Link>
            {user ? <Link className="btn big line" to="/bookings">See your trips</Link> : <Link className="btn big line" to="/register">Create your account</Link>}
          </div>
        </div>
      </div>
      <div className="dash">
        <div className="keys" role="group" aria-label="Choose the car on the road">
          {keys.map((k) => <button type="button" key={k} aria-label={CARS[k].name} aria-pressed={k === key} onPointerEnter={() => scene.current?.warm(k)} onClick={() => { scene.current?.touch(); setKey(k); }}><img src={carImg(k)} alt="" decoding="async" fetchPriority={k === "mini" ? "high" : "low"} /></button>)}
        </div>
        <Link className="now" to={car ? `/cars/${car._id}` : `/cars?search=${slugOf(CARS[key].name).split("-")[0]}`}><b>{car?.displayName || CARS[key].name}</b><span>{car ? `${shortPrice(car)}, ${plural(car.seats, "seat")}` : "\u00a0"}</span></Link>
        <div className="speed" aria-hidden="true"><b>0</b><span>km/h</span></div>
        <button type="button" className={`pedal${down ? " down" : ""}`}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); press(true); }}
          onPointerUp={() => press(false)} onPointerCancel={() => press(false)} onLostPointerCapture={() => press(false)} onBlur={() => press(false)}
          onContextMenu={(e) => e.preventDefault()}
          onKeyDown={(e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); press(true); } }} onKeyUp={() => press(false)}>Hold to drive</button>
      </div>
    </section>
  );
}
