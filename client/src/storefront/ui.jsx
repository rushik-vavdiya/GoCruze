import { useEffect, useRef } from "react";
import { Link, NavLink } from "react-router-dom";
import { capitalize, shownPlan } from "../components/cars/filterOptions.js";
import { CONTACT } from "../config/app.js";
import { useWishlist } from "../context/WishlistContext.js";
import { formatRupees } from "../utils/format.js";
import { TEL, carPhotoSet } from "./fleet.js";
import { LogoArt } from "./logo.jsx";

export const Arrow = ({ back }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={back ? "m15 4-8 8 8 8" : "m9 4 8 8-8 8"} /></svg>;

export const Logo = () => (
  <Link className="logo" to="/" aria-label="GoCruze home"><LogoArt /></Link>
);

export function Heart({ car }) {
  const { isSaved, toggle } = useWishlist();
  const on = isSaved(car._id);
  return (
    <button type="button" className="heart" aria-pressed={on} aria-label={`Save ${car.displayName}`} onClick={() => toggle(car._id)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.3 3.5 9.2A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.4c0 6.1-8.5 11.3-8.5 11.3Z" /></svg>
    </button>
  );
}

const STATUS = { not_available: "Not available", in_service: "In service" };

// The price box of a car: a day and a km in two halves, and below it who drives
function Prices({ car, drive }) {
  const plan = shownPlan(car, drive);
  if (!plan) return <div className="rates"><p className="rate-none">Price on request</p></div>;
  const of = (option, type) => (car.plans || []).find((p) => p.isActive !== false && p.drivingOption === option && p.pricingType === type);
  const rows = [[of(plan.drivingOption, "daily"), "day"], [of(plan.drivingOption, "perKm"), "km"]].filter(([p]) => p);
  const driver = plan.drivingOption === "self" && !drive ? of("driver", "daily") || of("driver", "perKm") : null;
  return (
    <div className="rates">
      <div className="rate-row">{rows.map(([p, unit]) => <p key={unit}><b>{formatRupees(p.ratePaise)}</b><span> / {unit}</span></p>)}</div>
      <p className="rate-note">{driver ? <><span>With driver</span> <b>{formatRupees(driver.ratePaise)} / {driver.pricingType === "daily" ? "day" : "km"}</b></> : plan.drivingOption === "driver" ? "With driver" : "Self drive"}</p>
    </div>
  );
}

const CARD = "(max-width: 600px) 92vw, (max-width: 820px) 48vw, (max-width: 1240px) 34vw, 420px";
// One car in a list. `drive` picks which price is shown, `query` carries the chosen dates to the car page.
export function CarItem({ car, drive = "", query = "" }) {
  const away = car.availability && car.availability !== "available";
  return (
    <Link className="item" to={`/cars/${car._id}${query ? `?${query}` : ""}`}>
      <div className="ph-pic">
        <img {...carPhotoSet(car, CARD)} alt={car.displayName} width="900" height="600" loading="lazy" decoding="async" />
        {away && <span className="state off on-pic">{STATUS[car.availability] || STATUS.not_available}</span>}
      </div>
      <h3>{car.displayName}</h3>
      {car.locationId?.name && <p className="at">{car.locationId.name}</p>}
      <ul className="specs" aria-label="Details">{[`${car.seats} seats`, capitalize(car.fuel), capitalize(car.transmission)].map((x) => <li key={x}>{x}</li>)}</ul>
      <Prices car={car} drive={drive} />
    </Link>
  );
}
export const CarTile = (props) => <div className="card"><CarItem {...props} /><Heart car={props.car} /></div>;

// Empty cards of the right size while the real ones load
export const CarHolders = ({ count = 4 }) => Array.from({ length: count }, (_, i) => (
  <div className="card hold" key={i} aria-hidden="true"><div className="item"><div className="ph-pic" /><i /><i /><i /></div></div>
));

/* ---------- Messages: nothing here, something went wrong ---------- */
export function Notice({ title, text, children, as: H = "h2" }) {
  return <div className="none"><H>{title}</H>{text && <p>{text}</p>}{children}</div>;
}
export const LoadError = ({ title = "This didn’t load", text, retry }) => (
  <div className="none" role="alert"><h2>{title}</h2><p>{text}</p>{retry && <button type="button" className="btn big" onClick={retry}>Try again</button>}</div>
);

export function SearchBox({ value, onChange, onSubmit, placeholder, label }) {
  return (
    <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
      <input type="search" placeholder={placeholder} aria-label={label} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      <button className="btn" type="submit">Search</button>
    </form>
  );
}

// A row of buttons where one is chosen. options: [value, label]
export function Pick({ options, value, onChange, label, className = "", ...rest }) {
  const row = useRef(null);
  // On phones the row slides, so bring the chosen button into view
  useEffect(() => {
    const box = row.current, on = box?.querySelector("[aria-pressed=true]");
    if (on && box.scrollWidth > box.clientWidth) box.scrollTo({ left: on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2 });
  }, [value, options.length]);
  return (
    <div ref={row} className={`pick ${className}`} role="group" aria-label={label} {...rest}>
      {options.map(([v, text]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{text}</button>)}
    </div>
  );
}

// The road with numbered stops
export function Flow({ steps, auto, style }) {
  return (
    <ol className="flow" style={auto ? { gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", ...style } : style}>
      {steps.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
    </ol>
  );
}

const ACCOUNT = [["/bookings", "My trips"], ["/messages", "Messages"], ["/saved", "Saved cars"], ["/profile", "Profile"]];
export const AccountNav = () => (
  <nav className="acc wrap" aria-label="Your account"><div className="pick">{ACCOUNT.map(([to, name]) => <NavLink key={to} to={to}>{name}</NavLink>)}</div></nav>
);

// A native dialog that follows a React value
export function Dialog({ open, onClose, className = "ask-box", children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const box = ref.current;
    if (open && !box.open) box.showModal();
    if (!open && box.open) box.close();
  }, [open]);
  return <dialog ref={ref} className={className} onClose={onClose} {...rest}>{children}</dialog>;
}

export const HelpBox = () => (
  <div className="help"><p>Need help booking? Call us any day, 7 am to 10 pm.</p><p><a href={TEL}><b>{CONTACT.phone}</b></a></p></div>
);
// "Label … value" lines. rows: [label, value, isTotal]
export const Sum = ({ rows, children, ...rest }) => (
  <dl className="sum" {...rest}>{rows.filter(Boolean).map(([k, v, total]) => <div key={k} className={total ? "tot" : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}{children}</dl>
);

// Conditions on the left, rules that open on the right
export function Terms({ facts, conditions, rules, note }) {
  return (
    <section className="wrap gap" id="rules">
      <div className="head"><h2>Conditions and rules</h2><p>The important points first. Open any rule to read the details.</p></div>
      {facts && <dl className="keyfacts">{facts.map(([dd, dt]) => <div key={dt}><dt>{dt}</dt><dd>{dd}</dd></div>)}</dl>}
      <div className="rules">
        <div><h3>Conditions</h3><ol>{conditions.map((c) => <li key={c}>{c}</li>)}</ol></div>
        <div><h3>Rules</h3>{rules.map((r) => <details className="fold" key={r.title}><summary>{r.title}</summary><p>{r.text}</p></details>)}{note && <p className="hint" style={{ marginTop: "1rem" }}>{note}</p>}</div>
      </div>
    </section>
  );
}
