import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { Bell as BellIcon } from "lucide-react";
import { ROLES } from "../config/roles.js";
import { useAuth } from "../context/AuthContext.js";
import { useNotifications } from "./NotificationContext.js";
import "../styles/notifications.css";

const LATER = "gc-push-later", TWO_WEEKS = 14 * 86400000;
const waiting = () => { try { return Date.now() - Number(localStorage.getItem(LATER) || 0) < TWO_WEEKS; } catch { return false; } };

// Our own question first. Only "Allow" opens the browser's question, because a "Block" there cannot be asked again.
// "Not now" is remembered for two weeks. Not shown on pages where it would cover a form.
export default function AskPush() {
  const { user } = useAuth(), { pushKey, state, turnOn } = useNotifications(), { pathname } = useLocation();
  const [show, setShow] = useState(false), [busy, setBusy] = useState(false);
  const wanted = Boolean(user && pushKey && state === "ask") && !/^\/(cars\/|contact|messages|profile|login|register|forgot|verify)/.test(pathname);
  useEffect(() => {
    if (!wanted || waiting()) return setShow(false);
    const timer = setTimeout(() => setShow(true), 2500);
    return () => clearTimeout(timer);
  }, [wanted, pathname]);
  if (!show || !wanted) return null;

  const later = () => { try { localStorage.setItem(LATER, String(Date.now())); } catch { /* storage blocked */ } setShow(false); };
  async function allow() {
    setBusy(true);
    try {
      if ((await turnOn()) === "on") toast.success("Notifications are on");
      else later();
    } catch {
      toast.error("This did not work. You can try again from the bell.");
      later();
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="nt-ask" aria-labelledby="ntAsk">
      <span className="nt-icon"><BellIcon aria-hidden="true" /></span>
      <div>
        <b id="ntAsk">{user.role === ROLES.ADMIN ? "Hear about new bookings at once?" : user.role === ROLES.DRIVER ? "Hear about new jobs at once?" : "Hear about your booking at once?"}</b>
        <p>{user.role === ROLES.ADMIN ? "We send a notification for every new booking and message." : user.role === ROLES.DRIVER ? "We send a notification for new jobs, your customer and your salary." : "We send a notification for booking news, replies to your messages and pickup reminders."}</p>
        <div><button type="button" className="yes" disabled={busy} onClick={allow}>{busy ? "Please wait…" : "Allow notifications"}</button><button type="button" onClick={later}>Not now</button></div>
      </div>
    </section>
  );
}
