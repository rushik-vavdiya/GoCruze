import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import * as notificationApi from "../api/notification.api.js";
import { useAuth } from "../context/AuthContext.js";
import { NotificationContext } from "./NotificationContext.js";
import * as push from "./push.js";
import toast from "react-hot-toast";
import { connectLive } from "../live/live.js";

const EMPTY = { items: [], unread: 0, pushKey: null };

// Keeps the list for the bell. New ones come at once over the live connection. A look every minute is the safety net.
export default function NotificationProvider({ children }) {
  const { user } = useAuth(), id = user?.id || user?._id;
  const navigate = useNavigate(), { pathname, search } = useLocation();
  const [data, setData] = useState(EMPTY);
  const [state, setState] = useState(push.pushState);
  const [ready, setReady] = useState(false);
  const newest = useRef(null), last = useRef(0), owner = useRef(null);

  const load = useCallback(async () => {
    if (!id) return;
    last.current = Date.now();
    try {
      const next = await notificationApi.getNotifications();
      if (owner.current !== id) return; // signed out meanwhile
      const top = next.items[0]?._id || "";
      // Tell open pages (Messages) that something new came in
      if (newest.current !== null && top !== newest.current) window.dispatchEvent(new Event("notified"));
      newest.current = top;
      setData(next);
      setReady(true);
    } catch { /* offline or asleep: the next look tries again */ }
  }, [id]);

  // Another person, or signed out: start empty
  useEffect(() => {
    owner.current = id || null;
    newest.current = null;
    setData(EMPTY);
    setReady(false);
    if (!id) return;
    load();
    const look = () => document.visibilityState === "visible" && Date.now() - last.current > 5000 && load();
    const timer = setInterval(look, 60000);
    document.addEventListener("visibilitychange", look);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", look); };
  }, [id, load]);

  // The live connection. Without push on this device, a short line at the bottom says what is new.
  useEffect(() => {
    if (!id) return;
    return connectLive((note) => {
      load();
      if (note && document.visibilityState === "visible" && push.pushState() !== "on") toast(note.title, { id: "live-note" });
    });
  }, [id, load]);

  // Messages from public/sw.js
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const hear = ({ data: m }) => {
      if (m?.kind === "new-notification") load();
      if (m?.kind === "open-page") navigate(m.link);
    };
    navigator.serviceWorker.addEventListener("message", hear);
    return () => navigator.serviceWorker.removeEventListener("message", hear);
  }, [load, navigate]);

  // The browser said yes on an earlier visit: connect it to this account
  useEffect(() => {
    if (id && data.pushKey) push.reconnect(data.pushKey).catch(() => {});
  }, [id, data.pushKey]);

  const markRead = useCallback((ids) => {
    setData((d) => {
      const hit = d.items.filter((n) => !n.read && ids.includes(n._id)).length;
      return hit ? { ...d, unread: Math.max(0, d.unread - hit), items: d.items.map((n) => (ids.includes(n._id) ? { ...n, read: true } : n)) } : d;
    });
    ids.forEach((one) => notificationApi.readNotification(one).catch(() => {}));
  }, []);

  // Opening the page of a notification means it was read. A booking just made on this page shows up after a moment.
  const items = useRef([]);
  items.current = data.items;
  useEffect(() => {
    const here = items.current.filter((n) => !n.read && n.link === pathname + search).map((n) => n._id);
    if (here.length) markRead(here);
    const timer = setTimeout(() => Date.now() - last.current > 5000 && load(), 1500);
    return () => clearTimeout(timer);
  }, [pathname, search, ready, load, markRead]);

  const value = useMemo(() => ({
    ...data, state, load, markRead,
    markAllRead: () => { setData((d) => ({ ...d, unread: 0, items: d.items.map((n) => ({ ...n, read: true })) })); notificationApi.readAllNotifications().catch(() => {}); },
    turnOn: async () => { const now = await push.turnOn(data.pushKey); setState(now); return now; },
    turnOff: async () => setState(await push.turnOff()),
  }), [data, state, load, markRead]);

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
