import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import { ROLES } from "../../config/roles.js";
import { carPhoto, carsOfType, plural, useFleet } from "../../storefront/fleet.js";
import { Logo } from "../../storefront/ui.jsx";

const Chevron = () => <svg viewBox="0 0 12 8" width="12" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>;

// The car that stands for each type in the Cars menu. Other types use their first car.
const FACE = { suv: "Toyota Fortuner", luxury: "Land Rover Range Rover Velar", sedan: "Honda City", hatchback: "Maruti Suzuki Swift", muv: "Toyota Innova Crysta", electric: "MG ZS EV", traveller: "Force Traveller 17-seater" };
const ORDER = Object.keys(FACE);
const rank = (c) => (ORDER.indexOf(c.slug) + 1 || 99);

function CarMenu({ open }) {
  const { cars, categories } = useFleet();
  const types = categories.map((c) => ({ ...c, list: carsOfType(cars, c) })).filter((c) => c.list.length).sort((a, b) => rank(a) - rank(b)).slice(0, 7);
  return (
    <div className={`car-menu${open ? " open" : ""}`} id="carMenu">
      {types.map((c) => (
        <Link key={c._id} to={`/cars?category=${c._id}`}>
          <img src={carPhoto(c.list.find((x) => x.displayName === FACE[c.slug]) || c.list[0])} alt="" loading="lazy" width="900" height="600" />
          <b>{c.name}</b><span>{plural(c.list.length, "car")}</span>
        </Link>
      ))}
      <Link className="all" to="/cars"><b>{cars.length ? `All ${plural(cars.length, "car")}` : "All cars"}</b></Link>
    </div>
  );
}

// The floating bar at the top of every customer page.
export default function Navbar() {
  const { user, loading, logout } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const top = useRef(null), carsBtn = useRef(null), meBtn = useRef(null);
  const [nav, setNav] = useState(false);
  const [menu, setMenu] = useState(""); // "cars", "me" or closed
  const admin = user?.role === ROLES.ADMIN;

  useEffect(() => { setNav(false); setMenu(""); }, [pathname, search]);

  /* Escape and a tap outside close what is open */
  useEffect(() => {
    if (!menu && !nav) return;
    const key = (e) => {
      if (e.key !== "Escape") return;
      if (menu) (menu === "cars" ? carsBtn : meBtn).current?.focus();
      setMenu(""); setNav(false);
    };
    const tap = (e) => {
      if (!e.target.closest(".has-menu")) setMenu("");
      if (!top.current.contains(e.target)) setNav(false);
    };
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", tap);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("pointerdown", tap); };
  }, [menu, nav]);

  /* tuck away on the way down, return on the way up */
  useEffect(() => {
    const bar = top.current;
    let last = window.scrollY;
    const scroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      const away = y > last && y > 400 && !bar.querySelector(".nav.open") && !bar.contains(document.activeElement);
      bar.classList.toggle("away", away);
      if (away) setMenu("");
      last = y;
    };
    const show = () => bar.classList.remove("away");
    window.addEventListener("scroll", scroll, { passive: true });
    bar.addEventListener("focusin", show);
    return () => { window.removeEventListener("scroll", scroll); bar.removeEventListener("focusin", show); };
  }, []);

  const toggle = (name) => setMenu(menu === name ? "" : name);

  // Go home first, otherwise a protected page would send the visitor to sign in
  async function signOut() {
    setMenu(""); setNav(false);
    navigate("/", { replace: true });
    await logout();
    toast.success("Signed out");
  }

  const mine = [["/bookings", "My trips"], ["/saved", "Saved cars"], ["/documents", "Documents"], ["/profile", "Profile"], ...(admin ? [["/admin", "Admin panel"]] : [])];

  return (
    <header className="top" id="top" ref={top}>
      <div className="bar">
        <Logo />
        <nav className={`nav${nav ? " open" : ""}`} id="nav" aria-label="Main">
          <NavLink to="/" end>Home</NavLink>
          <div className="has-menu">
            <button type="button" className="menu-btn" ref={carsBtn} aria-expanded={menu === "cars"} aria-controls="carMenu" onClick={() => toggle("cars")}>Cars <Chevron /></button>
            <CarMenu open={menu === "cars"} />
          </div>
          <NavLink to="/locations">Locations</NavLink>
          <NavLink to="/trips">Trips</NavLink>
          <NavLink to="/convoy">Convoy</NavLink>
          <NavLink to="/helicopter">Helicopter</NavLink>
          {!admin && <NavLink to="/drive">Drive with us</NavLink>}
          {user ? (
            <>
              {mine.map(([to, name]) => <NavLink key={to} className="only-small" to={to}>{name}</NavLink>)}
              <button type="button" className="only-small nav-out" onClick={signOut}>Sign out</button>
            </>
          ) : <NavLink className="only-small" to="/login">Sign in</NavLink>}
        </nav>
        {user ? (
          <div className="has-menu me">
            <button type="button" className="menu-btn" ref={meBtn} aria-expanded={menu === "me"} aria-controls="meMenu" onClick={() => toggle("me")}>{user.name.split(" ")[0]} <Chevron /></button>
            <div className={`me-menu${menu === "me" ? " open" : ""}`} id="meMenu">
              {mine.map(([to, name]) => <NavLink key={to} to={to}>{name}</NavLink>)}
              <button type="button" onClick={signOut}>Sign out</button>
            </div>
          </div>
        ) : <Link className="signin" to="/login" style={loading ? { visibility: "hidden" } : undefined}>Sign in</Link>}
        <Link className="btn" to="/cars">Book a car</Link>
        <button type="button" className="burger" aria-expanded={nav} aria-controls="nav" aria-label="Menu" onClick={() => setNav(!nav)}><i /><i /></button>
      </div>
    </header>
  );
}
