import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getStats } from "../api/stats.api.js";
import NightCall from "../storefront/NightCall.jsx";
import { calm, carImg, clamp } from "../storefront/engine.js";
import { useTitle } from "../storefront/fleet.js";
import { PageHero } from "../storefront/scenes.jsx";
import { photo as photoUrl } from "../storefront/photos.js";

const VOWS = [
  ["Honest pricing", "The price you see is the price you pay. No surprise fees at the counter, no fine print you find out about later.", "swift"],
  ["Spotless cars", "Every car is cleaned and inspected before each handover, so the first thing you notice is the drive, not the car.", "eclass"],
  ["Greener choices", "More electric and CNG cars join the fleet every month, so a good trip does not have to cost the earth.", "nexon"],
  ["People who pick up", "A real person answers, day or night. Trips do not keep office hours, and neither do we.", "thar"],
];

// Counts up the first time it is seen
function Num({ n }) {
  const el = useRef(null), dp = n % 1 ? 1 : 0;
  useEffect(() => {
    let id = 0;
    const see = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      see.disconnect();
      if (calm) return;
      const t0 = performance.now();
      const count = (now) => {
        const k = clamp((now - t0) / 1100);
        if (el.current) el.current.textContent = (n * (1 - (1 - k) ** 3)).toFixed(dp);
        if (k < 1) id = requestAnimationFrame(count);
      };
      count(t0);
    }, { threshold: 0.4 });
    see.observe(el.current);
    return () => { see.disconnect(); cancelAnimationFrame(id); };
  }, [n, dp]);
  return <dd ref={el}>{n.toFixed(dp)}</dd>;
}

function Vow({ title, text, car }) {
  const el = useRef(null), [seen, setSeen] = useState(false);
  useEffect(() => {
    const see = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); see.disconnect(); } }, { threshold: 0.35 });
    see.observe(el.current);
    return () => see.disconnect();
  }, []);
  return <li ref={el} className={seen ? "in" : undefined}><h3>{title}</h3><p>{text}</p><img src={carImg(car)} alt="" loading="lazy" decoding="async" /></li>;
}

export default function About() {
  useTitle("About us");
  const [stats, setStats] = useState(null);
  useEffect(() => { let live = true; getStats().then((s) => live && setStats(s)).catch(() => {}); return () => { live = false; }; }, []);
  const numbers = stats ? [["Cars ready to go", stats.cars], ["Pickup points", stats.locations], ["Customer reviews", stats.reviews], ["Average rating", stats.rating]].filter(([, n]) => n > 0) : [];

  return (
    <>
      <PageHero car="mini" photo={photoUrl("drive-coast")} at="50% 26%">
        <h1>We make renting a car feel easy</h1>
        <p className="lead">Getting a car should take minutes, not an afternoon of paperwork. That one idea shapes everything we build.</p>
        <div className="row"><Link className="btn big" to="/cars">Browse cars</Link><Link className="btn big line" to="/contact">Talk to us</Link></div>
      </PageHero>
      <section className="wrap gap story">
        <div className="pic2"><img src="/design/photos/ask-book.webp" alt="A customer booking a car on a phone" loading="lazy" /><img src="/design/photos/ask-deposit.webp" alt="Car keys being handed over" loading="lazy" /></div>
        <div><h2>Built by drivers, for people who love the road</h2><p>We run a growing fleet across several cities, with self-drive cars and verified drivers. Everything is online: book, send your licence and ID, and we bring the car to you.</p>
          <ul className="ticks"><li>Comprehensive insurance in every rental</li><li>Free cancellation before the window on your booking</li><li>24/7 roadside help and replacement cars</li><li>Refundable deposits, returned within days</li></ul><Link className="btn big" to="/cars">Find your car</Link></div>
      </section>
      {numbers.length > 0 && <section className="wrap gap"><dl className="numbers">{numbers.map(([k, n]) => <div key={k}><dt>{k}</dt><Num n={n} /></div>)}</dl></section>}
      <section className="wrap gap"><div className="head"><h2>Four promises we keep on every trip</h2></div><ul className="vows">{VOWS.map(([title, text, car]) => <Vow key={title} title={title} text={text} car={car} />)}</ul></section>
      <div className="gap" />
      <NightCall />
    </>
  );
}
