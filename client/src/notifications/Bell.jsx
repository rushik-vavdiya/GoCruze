import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell as BellIcon, CarFront, Compass, FileText, Gem, IdCard, IndianRupee, MessageCircle, Star } from "lucide-react";
import { useNotifications } from "./NotificationContext.js";
import PushSwitch from "./PushSwitch.jsx";
import "../styles/notifications.css";

const ICONS = { car: CarFront, trip: Compass, wedding: Gem, message: MessageCircle, payment: IndianRupee, document: FileText, driver: IdCard, review: Star };
const ago = (value) => {
  const m = Math.floor((Date.now() - new Date(value)) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.floor(m / 60)} h ago`;
  return m < 2880 ? "Yesterday" : new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

// The bell with the list behind it. side="left" opens to the right (admin side menu).
export default function Bell({ side = "right" }) {
  const { items, unread, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const box = useRef(null), button = useRef(null), navigate = useNavigate(), { pathname, search } = useLocation();

  useEffect(() => { setOpen(false); }, [pathname, search]);
  useEffect(() => {
    if (!open) return;
    const key = (e) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } };
    const tap = (e) => !box.current.contains(e.target) && setOpen(false);
    window.addEventListener("keydown", key);
    document.addEventListener("pointerdown", tap);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("pointerdown", tap); };
  }, [open]);

  function choose(n) {
    if (!n.read) markRead([n._id]);
    setOpen(false);
    navigate(n.link);
  }

  return (
    <div className={`nt ${side}`} ref={box}>
      <button type="button" className="nt-bell" ref={button} aria-expanded={open} aria-label={unread ? `Notifications, ${unread} new` : "Notifications"} onClick={() => setOpen(!open)}>
        <BellIcon aria-hidden="true" />{unread > 0 && <span aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <section className="nt-box" aria-label="Notifications">
          <header><b>Notifications{unread > 0 && <em>{unread} new</em>}</b>{unread > 0 && <button type="button" onClick={markAllRead}>Mark all read</button>}</header>
          {items.length ? (
            <ul>
              {items.map((n) => {
                const Icon = ICONS[n.type] || BellIcon;
                return (
                  <li key={n._id}>
                    <button type="button" className={n.read ? undefined : "new"} onClick={() => choose(n)}>
                      <span className="nt-icon"><Icon aria-hidden="true" /></span>
                      <span className="nt-text"><b>{n.title}</b><small>{ago(n.createdAt)}{!n.read && <em className="nt-hide">, new</em>}</small><span>{n.text}</span></span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : <p className="nt-empty">Nothing yet. News about your bookings and messages will show here.</p>}
          <PushSwitch />
        </section>
      )}
    </div>
  );
}
