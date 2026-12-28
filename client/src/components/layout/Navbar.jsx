import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { CarFront, CircleHelp, Compass, Gem, Heart, House, IdCard, Info, LayoutDashboard, LayoutGrid, LogOut, MapPin, MessageCircle, Phone, Plane, Route, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext.js";
import { ROLES } from "../../config/roles.js";
import { carPhotoSet, carsOfType, plural, useFleet } from "../../storefront/fleet.js";
import Bell from "../../notifications/Bell.jsx";
import { Logo } from "../../storefront/ui.jsx";

const Chevron = () => <svg className="chev" viewBox="0 0 12 8" width="12" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" /></svg>;

// The car that stands for each type in the Cars menu. Other types use their first car.
const FACE = { suv: "Toyota Fortuner", luxury: "Land Rover Range Rover Velar", sedan: "Honda City", hatchback: "Maruti Suzuki Swift", muv: "Toyota Innova Crysta", electric: "MG ZS EV", traveller: "Force Traveller 17-seater" };
const ORDER = Object.keys(FACE);
const rank = (c) => (ORDER.indexOf(c.slug) + 1 || 99);

function CarMenu({ open, warm }) {
  const { cars, categories } = useFleet();
  const [pics, setPics] = useState(false);
  // The photos wait until the menu is about to open, or until the page has settled
  useEffect(() => { if (open || warm) setPics(true); }, [open, warm]);
  useEffect(() => {
    if (pics) return;
    const t = setTimeout(() => setPics(true), 9000);
    return () => clearTimeout(t);
  }, [pics]);
  const types = categories.map((c) => ({ ...c, list: carsOfType(cars, c) })).filter((c) => c.list.length).sort((a, b) => rank(a) - rank(b)).slice(0, 7);
  return (
    <div className={`car-menu${open ? " open" : ""}`} id="carMenu">
      {types.map((c) => (
        <Link key={c._id} to={`/cars?category=${c._id}`}>
          <img {...(pics || open || warm ? carPhotoSet(c.list.find((x) => x.displayName === FACE[c.slug]) || c.list[0], "(max-width: 1240px) 64px, 170px") : {})} alt="" decoding="async" width="900" height="600" />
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
  const [acct, setAcct] = useState(false); // the account card in the phone menu
  const [warm, setWarm] = useState(false); // the Cars menu photos are fetched once someone heads for it
  const admin = user?.role === ROLES.ADMIN;

  useEffect(() => { setNav(false); setMenu(""); }, [pathname, search]);

  /* The phone menu starts closed up again, and the page behind it stays still */
  useEffect(() => {
    if (!nav) { setAcct(false); return; }
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, [nav]);

  // the opened card is brought into view inside the menu
  useEffect(() => {
    if (!acct) return;
    const t = setTimeout(() => document.getElementById("acctMenu")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 300);
    return () => clearTimeout(t);
  }, [acct]);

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
      if (!top.current.contains(e.target) || e.target.closest(".nt")) setNav(false);
    };
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", tap);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("pointerdown", tap); };
  }, [menu, nav]);

  /* tuck away on the way down, return on the way up */
  useEffect(() => {
    const bar = top.current;
    let last = window.scrollY, tuck = 0;
    // once the bar is out of sight its logo stops moving too
    const tucked = (on) => { clearTimeout(tuck); if (on) tuck = setTimeout(() => bar.classList.add("tucked"), 400); else bar.classList.remove("tucked"); };
    const scroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      const away = y > last && y > 400 && !bar.querySelector(".nav.open, .nt-box") && !bar.contains(document.activeElement);
      if (away !== bar.classList.contains("away")) tucked(away);
      bar.classList.toggle("away", away);
      if (away) setMenu("");
      last = y;
    };
    const show = () => { bar.classList.remove("away"); tucked(false); };
    window.addEventListener("scroll", scroll, { passive: true });
    bar.addEventListener("focusin", show);
    return () => { clearTimeout(tuck); window.removeEventListener("scroll", scroll); bar.removeEventListener("focusin", show); };
  }, []);

  const toggle = (name) => setMenu(menu === name ? "" : name);

  // Go home first, otherwise a protected page would send the visitor to sign in
  async function signOut() {
    setMenu(""); setNav(false);
    navigate("/", { replace: true });
    await logout();
    toast.success("Signed out");
  }

  const mine = [["/account", "Overview", LayoutGrid], ["/bookings", "My trips", Route], ["/messages", "Messages", MessageCircle], ["/saved", "Saved cars", Heart], ["/profile", "Profile", UserRound], ...(admin ? [["/admin", "Admin panel", LayoutDashboard]] : user?.role === ROLES.DRIVER ? [["/driver", "Driver panel", LayoutDashboard]] : [])];
  const initial = user?.name?.[0]?.toUpperCase();
  const face = user && (user.avatar?.url ? <img className="face-dot" src={user.avatar.url} alt="" /> : <span className="face-dot" aria-hidden="true">{initial}</span>);
  const accountLinks = mine.map(([to, name, Icon]) => <NavLink key={to} to={to}><Icon aria-hidden="true" />{name}</NavLink>);

  return (
    <header className="top" id="top" ref={top}>
      <div className="bar">
        <Logo />
        <nav className={`nav${nav ? " open" : ""}`} id="nav" aria-label="Main">
          <NavLink to="/" end><House className="ni" aria-hidden="true" />Home</NavLink>
          <div className="has-menu" onPointerEnter={() => setWarm(true)} onFocus={() => setWarm(true)}>
            <button type="button" className="menu-btn" ref={carsBtn} aria-expanded={menu === "cars"} aria-controls="carMenu" onClick={() => toggle("cars")}><CarFront className="ni" aria-hidden="true" />Cars <Chevron /></button>
            <CarMenu open={menu === "cars"} warm={warm || nav} />
          </div>
          <NavLink to="/locations"><MapPin className="ni" aria-hidden="true" />Locations</NavLink>
          <NavLink to="/trips"><Compass className="ni" aria-hidden="true" />Trips</NavLink>
          <NavLink to="/convoy"><Gem className="ni" aria-hidden="true" />Convoy</NavLink>
          <NavLink to="/helicopter"><Plane className="ni" aria-hidden="true" />Helicopter</NavLink>
          {!admin && <NavLink to="/drive"><IdCard className="ni" aria-hidden="true" />Drive with us</NavLink>}
          <div className="nav-more"><NavLink to="/about"><Info aria-hidden="true" />About</NavLink><NavLink to="/faq"><CircleHelp aria-hidden="true" />FAQ</NavLink><NavLink to="/contact"><Phone aria-hidden="true" />Contact</NavLink></div>
          {user ? (
            <div className="acct">
              <button type="button" className="acct-btn" aria-expanded={acct} aria-controls="acctMenu" onClick={() => setAcct(!acct)}>{face}<span><b>{user.name}</b><small>{user.email}</small></span><Chevron /></button>
              <div className={`acct-menu${acct ? " open" : ""}`} id="acctMenu">
                <div>{accountLinks}<button type="button" onClick={signOut}><LogOut aria-hidden="true" />Sign out</button></div>
              </div>
            </div>
          ) : <div className="nav-auth"><Link className="btn line" to="/login">Sign in</Link><Link className="btn" to="/register">Create account</Link></div>}
        </nav>
        {user ? (
          <div className="has-menu me">
            <button type="button" className="menu-btn" ref={meBtn} aria-expanded={menu === "me"} aria-controls="meMenu" onClick={() => toggle("me")}>{face}{user.name.split(" ")[0]} <Chevron /></button>
            <div className={`me-menu${menu === "me" ? " open" : ""}`} id="meMenu">
              <p className="me-who"><b>{user.name}</b><small>{user.email}</small></p>
              {accountLinks}
              <button type="button" onClick={signOut}><LogOut aria-hidden="true" />Sign out</button>
            </div>
          </div>
        ) : <Link className="signin" to="/login" style={loading ? { visibility: "hidden" } : undefined}>Sign in</Link>}
        {user && <Bell />}
        <Link className="btn" to="/cars">Book{user ? <span className="wide-only"> a car</span> : " a car"}</Link>
        <button type="button" className="burger" aria-expanded={nav} aria-controls="nav" aria-label="Menu" onClick={() => { setMenu(""); setNav(!nav); }}><i /><i /></button>
      </div>
      {nav && <div className="nav-shade" onClick={() => setNav(false)} />}
    </header>
  );
}
