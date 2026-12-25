import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { CalendarDays, CarFront, FileSignature, Globe, House, Inbox, LogOut, Menu, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext.js";
import { APP_NAME } from "../config/app.js";
import Avatar from "../components/Avatar.jsx";
import CountBadge from "../components/ui/CountBadge.jsx";
import { LogoArt } from "../storefront/logo.jsx";
import * as adminApi from "../api/admin.api.js";
import * as messageApi from "../api/message.api.js";
import * as tripApi from "../api/trip.api.js";
import * as weddingApi from "../api/wedding.api.js";
import { useLive } from "../live/live.js";
import Bell from "../notifications/Bell.jsx";
import AskPush from "../notifications/AskPush.jsx";
import TabBar from "../components/ui/TabBar.jsx";
import "../styles/admin.css";

// The whole menu, always open: the two daily pages first, then four groups. Only groups and daily pages have an icon.
const daily = [
  { to: "/admin", label: "Home", icon: House, end: true, badge: "help" },
  { to: "/admin/messages", label: "Messages", icon: Inbox, badge: "messages" },
];
const groups = [
  { title: "Bookings", icon: CalendarDays, links: [
    { to: "/admin/bookings", label: "Car bookings", badge: "bookings" },
    { to: "/admin/trip-bookings", label: "Trip bookings", badge: "trips" },
    { to: "/admin/weddings", label: "Wedding bookings", badge: "weddings" },
    { to: "/admin/agreements", label: "Rental agreements" },
  ] },
  { title: "Cars", icon: CarFront, links: [
    { to: "/admin/cars", label: "All cars" },
    { to: "/admin/categories", label: "Car types" },
    { to: "/admin/locations", label: "Pickup points" },
  ] },
  { title: "People", icon: Users, links: [
    { to: "/admin/users", label: "Accounts" },
    { to: "/admin/drivers", label: "Drivers", badge: "drivers" },
    { to: "/admin/driver-work", label: "Work and salary" },
    { to: "/admin/documents", label: "Documents", badge: "documents" },
  ] },
  { title: "Website", icon: Globe, links: [
    { to: "/admin/trips", label: "Trip pages" },
    { to: "/admin/services", label: "Wedding pages" },
    { to: "/admin/reviews", label: "Reviews" },
    { to: "/admin/send-notification", label: "Send notification" },
  ] },
];

const Brand = () => <Link to="/admin" className="gc adm-logo" aria-label={`${APP_NAME} admin home`}><span className="logo"><LogoArt /></span></Link>;

// On a computer the rows get a little lower on a small screen, so the whole menu fits without scrolling
const look = (extra) => ({ isActive }) => `flex min-h-11 items-center rounded-lg px-3 transition-colors lg:min-h-[clamp(30px,calc((100dvh-400px)/14),40px)] ${extra} ${isActive ? "bg-amber-400 font-bold text-stone-900" : "text-white hover:bg-white/10"}`;

function SidebarContent({ onLogout, badges, bell }) {
  const { user } = useAuth(), { pathname } = useLocation(), list = useRef(null);
  // On a very low screen the open page can be further down in the menu
  useEffect(() => { list.current?.querySelector("[aria-current=page]")?.scrollIntoView({ block: "nearest" }); }, [pathname]);

  return (
    <div className="flex h-full flex-col text-white">
      <div className="flex items-center justify-between pt-4 pr-4 pb-3 pl-6"><Brand />{bell && <Bell side="left" />}</div>

      <nav ref={list} className="min-h-0 overflow-y-auto px-3 pb-3 lg:flex-1" aria-label="Admin">
        {daily.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end} className={look("gap-3 text-base font-bold")}>
            <Icon className="size-5 shrink-0" aria-hidden="true" /><span className="pt-0.5">{label}</span><CountBadge n={badges[badge]} className="ml-auto" />
          </NavLink>
        ))}
        {groups.map(({ title, icon: Icon, links }) => (
          <section key={title} aria-label={title} className="mt-2 border-t border-white/12 pt-2">
            <h2 className="flex h-6 items-center gap-3 px-3 !font-sans text-xs !font-semibold text-[#a9aeb9]"><Icon className="size-5 shrink-0" aria-hidden="true" /><span className="pt-0.5">{title}</span></h2>
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={look("pl-11 text-sm font-semibold")}>
                <span className="pt-0.5">{l.label}</span><CountBadge n={badges[l.badge]} className="ml-auto" />
              </NavLink>
            ))}
          </section>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-white/15 py-3.5 pr-3 pl-5">
        <Avatar user={user} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm leading-tight font-bold">{user.name}</p>
          <Link to="/" className="inline-flex min-h-7 items-center text-xs text-[#c3c7d0] underline underline-offset-4 hover:text-white">View website</Link>
        </div>
        <button type="button" onClick={onLogout} title="Log out" aria-label="Log out" className="grid size-11 shrink-0 place-items-center rounded-lg text-white transition-colors hover:bg-white/10"><LogOut className="size-5" aria-hidden="true" /></button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [badges, setBadges] = useState({ messages: 0, trips: 0, weddings: 0 }); // and everything of /admin/waiting

  // Turns on the admin colours and fonts (styles/admin.css) while an admin page is open
  useLayoutEffect(() => {
    document.documentElement.classList.add("adm");
    return () => document.documentElement.classList.remove("adm");
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // The open phone menu closes with Escape, and the page behind it stays still
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", onKey); };
  }, [menuOpen]);

  // Like the website header: it moves out of the way on the way down and comes back on the way up
  const bar = useRef(null);
  useEffect(() => {
    const top = bar.current;
    let last = window.scrollY;
    const show = () => top.classList.remove("away");
    const onScroll = () => {
      const y = Math.max(0, window.scrollY);
      if (y < 80) show();
      else if (Math.abs(y - last) < 8) return;
      else top.classList.toggle("away", y > last && !top.querySelector(":focus-visible"));
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    top.addEventListener("focusin", show);
    return () => { window.removeEventListener("scroll", onScroll); top.removeEventListener("focusin", show); };
  }, []);

  // The numbers in the menu. Counted on every page, and again at once when something changed (live connection).
  const asked = useRef(0);
  const count = useCallback(() => {
    const mine = ++asked.current; // a slow older answer must not bring back an old number
    adminApi.getWaiting().then((all) => mine === asked.current && setBadges((b) => ({ ...b, ...all }))).catch(() => {});
    const put = (name, request, pick) => request.then((stats) => mine === asked.current && setBadges((b) => ({ ...b, [name]: pick(stats) }))).catch(() => {});
    put("messages", messageApi.getMessageStats(), (s) => s.new);
    put("trips", tripApi.getTripStats(), (s) => s.pending);
    put("weddings", weddingApi.getWeddingStats(), (s) => s.pending);
  }, []);
  useEffect(() => { count(); }, [count, location.pathname]);
  useLive(["messages", "trips", "weddings", "bookings", "drivers", "documents"], count);
  useEffect(() => {
    window.addEventListener("saved", count); // I did something: the number goes down at once
    window.addEventListener("notified", count); // the look every minute, when the live connection is down
    return () => { window.removeEventListener("saved", count); window.removeEventListener("notified", count); };
  }, [count]);

  // The Messages page tells the new count as soon as something is read
  useEffect(() => {
    const onChange = (e) => setBadges((b) => ({ ...b, messages: e.detail }));
    window.addEventListener("messages-changed", onChange);
    return () => window.removeEventListener("messages-changed", onChange);
  }, []);

  async function handleLogout() {
    navigate("/", { replace: true });
    await logout();
    toast.success("Logged out");
  }

  const waiting = ["help", "messages", "bookings", "trips", "weddings", "drivers", "documents"].reduce((sum, name) => sum + (badges[name] || 0), 0);
  const shared = useMemo(() => ({ badges }), [badges]); // for the pages: useOutletContext()

  return (
    <div className="has-tabbar min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-stone-900 lg:block">
        <SidebarContent bell onLogout={handleLogout} badges={badges} />
      </aside>

      <div ref={bar} className="adm-top no-print sticky top-2 z-30 mx-3 flex h-15 items-center justify-between rounded-2xl bg-white pr-1.5 pl-4 sm:top-3 sm:mx-6 sm:h-17 sm:pr-3 sm:pl-6 lg:hidden">
        <Brand />
        <div className="flex items-center">
        <Bell />
        <button type="button" onClick={() => setMenuOpen(true)} className="flex min-h-11 items-center gap-2 rounded-lg px-2 text-base font-bold text-stone-900 transition-colors hover:bg-stone-100" aria-expanded={menuOpen}>
          <Menu className="size-6" aria-hidden="true" /> <span className="pt-0.5">Menu</span>
          {waiting > 0 && <CountBadge n={waiting} />}
        </button>
        </div>
      </div>

      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-stone-950/60" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[min(19rem,82vw)] bg-stone-900">
            <button type="button" onClick={() => setMenuOpen(false)} className="absolute top-4 right-3 z-10 grid size-11 place-items-center rounded-lg text-white hover:bg-white/10" aria-label="Close menu"><X className="size-6" /></button>
            <SidebarContent onLogout={handleLogout} badges={badges} />
          </aside>
        </div>
      )}

      <AskPush />
      <main className="lg:pl-64">
        <div className="mx-auto max-w-[1500px] px-3 pt-7 pb-10 sm:px-6 sm:pt-9 sm:pb-12 lg:px-8">
          <Outlet context={shared} />
        </div>
      </main>

      <TabBar label="Admin shortcuts" items={[
        { to: "/admin", label: "Home", icon: House, end: true, badge: badges.help },
        { to: "/admin/bookings", label: "Bookings", icon: CalendarDays, badge: badges.bookings },
        { to: "/admin/agreements", label: "Agreements", icon: FileSignature },
        { to: "/admin/messages", label: "Messages", icon: Inbox, badge: badges.messages },
      ]} more={<button type="button" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen}><span><Menu aria-hidden="true" /></span>More</button>} />
    </div>
  );
}
