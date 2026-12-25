import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Globe, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.js";
import { APP_NAME } from "../config/app.js";
import Avatar from "../components/Avatar.jsx";
import { LogoArt } from "../storefront/logo.jsx";
import Bell from "../notifications/Bell.jsx";
import TabBar from "../components/ui/TabBar.jsx";
import "../styles/panel.css";

const Brand = ({ to, label }) => <Link to={to} className="gc pnl-logo" aria-label={label}><span className="logo"><LogoArt /></span></Link>;

function Side({ groups, onLogout, brandTo, name, bell, foot }) {
  const { user } = useAuth();
  return (
    <div className="pnl-side">
      <div className="pnl-brand"><Brand to={brandTo} label={`${APP_NAME} ${name}`} />{bell && <Bell side="left" />}</div>
      <nav aria-label={name}>
        {groups.map((g) => (
          <section key={g.title}>
            <h2>{g.title}</h2>
            {g.links.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end}><Icon aria-hidden="true" /><span>{label}</span></NavLink>
            ))}
          </section>
        ))}
        {foot && <Link to="/" className="pnl-web"><Globe aria-hidden="true" /><span>View website</span></Link>}
      </nav>
      <div className="pnl-user">
        <Avatar user={user} size="md" />
        <div><b>{user.name}</b><small>{user.email}</small></div>
        <button type="button" onClick={onLogout} title="Sign out" aria-label="Sign out"><LogOut aria-hidden="true" /></button>
      </div>
    </div>
  );
}

// A panel like the admin one: the menu stays at the side on a computer and slides in on a phone or tablet.
// Used for drivers.
export default function PanelLayout({ groups, tabs, onLogout, brandTo, name, className = "", children }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const links = groups.flatMap((g) => g.links);
  const here = [...links].sort((a, b) => b.to.length - a.to.length).find((l) => pathname === l.to || pathname.startsWith(`${l.to}/`));
  const side = { groups, onLogout, brandTo, name };

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const key = (e) => e.key === "Escape" && setOpen(false);
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", key);
    return () => { document.body.style.overflow = ""; document.removeEventListener("keydown", key); };
  }, [open]);

  return (
    <div className={`pnl ${tabs ? "has-tabbar " : ""}${className}`}>
      <aside className="pnl-fixed"><Side {...side} bell foot /></aside>

      <header className="pnl-top">
        <button type="button" className="pnl-btn" onClick={() => setOpen(true)} aria-expanded={open} aria-label="Open menu"><Menu aria-hidden="true" /></button>
        <Brand to={brandTo} label={`${APP_NAME} ${name}`} />
        <Bell />
      </header>

      {open && (
        <div className="pnl-drawer">
          <div className="pnl-shade" onClick={() => setOpen(false)} />
          <aside>
            <button type="button" className="pnl-close" onClick={() => setOpen(false)} aria-label="Close menu"><X aria-hidden="true" /></button>
            <Side {...side} foot />
          </aside>
        </div>
      )}

      <main className="pnl-main" id="main">
        {here && <p className="pnl-here"><here.icon aria-hidden="true" />{here.label}</p>}
        {children}
      </main>

      {tabs && <TabBar items={tabs} label={`${name} shortcuts`} />}
    </div>
  );
}
