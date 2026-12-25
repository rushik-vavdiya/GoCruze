import { useState } from "react";
import toast from "react-hot-toast";
import { useNotifications } from "./NotificationContext.js";

const SAY = {
  on: "This device shows new notifications, also when the website is closed.",
  off: "Turn them on to hear about changes when the website is closed.",
  blocked: "Notifications are blocked. Allow them for this site in your browser settings, then reload the page.",
  iphone: "On iPhone or iPad: tap Share, then Add to Home Screen, and open GoCruze from there.",
  none: "This browser cannot show notifications. You still see everything in this list.",
};

// "Notifications on this device" with an on/off switch. Used in the bell and on the Profile page.
export default function PushSwitch() {
  const { pushKey, state, turnOn, turnOff } = useNotifications(), [busy, setBusy] = useState(false);
  if (!pushKey) return null; // the server has no push keys
  const on = state === "on", can = ["on", "off", "ask"].includes(state);
  async function change() {
    setBusy(true);
    try {
      if (on) await turnOff();
      else if ((await turnOn()) === "on") toast.success("Notifications are on");
    } catch {
      toast.error("This did not work. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="nt-switch">
      <div><b id="ntSwitch">Notifications on this device</b><small>{SAY[state] || SAY.off}</small></div>
      {can && <button type="button" role="switch" aria-checked={on} aria-labelledby="ntSwitch" disabled={busy} onClick={change}><i /></button>}
    </div>
  );
}
