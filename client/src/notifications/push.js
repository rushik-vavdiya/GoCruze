// Everything that talks to the browser about push notifications.
import { addDevice, removeDevice } from "../api/notification.api.js";

const OFF = "gc-push-off"; // the person turned it off in this browser
const isOff = () => { try { return localStorage.getItem(OFF) === "1"; } catch { return false; } };
const setOff = (off) => { try { off ? localStorage.setItem(OFF, "1") : localStorage.removeItem(OFF); } catch { /* storage blocked */ } };

const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isApple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

// "on", "off", "ask" (never asked), "blocked" (in the browser settings), "iphone" (needs the Home Screen first) or "none"
export function pushState() {
  if (!supported()) return isApple ? "iphone" : "none";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission === "default") return "ask";
  return isOff() ? "off" : "on";
}

const toBytes = (key) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const sameKey = (sub, bytes) => { const old = new Uint8Array(sub.options.applicationServerKey || []); return old.length === bytes.length && old.every((b, i) => b === bytes[i]); };

// Gives this browser's address to our server. The permission must be there already.
async function connect(pushKey) {
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready, key = toBytes(pushKey);
  let sub = await pushManager.getSubscription();
  if (sub && !sameKey(sub, key)) { await sub.unsubscribe(); sub = null; } // the server got new keys
  sub ||= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  const { endpoint, keys } = sub.toJSON();
  await addDevice({ endpoint, keys });
}

// The browser's own push service can be slow the first time. Nobody has to look at "Please wait" for that: it goes on in the background.
const atMost = (ms, work) => Promise.race([work, new Promise((done) => setTimeout(done, ms))]);

// Call it from a click: this shows the browser's own question
export async function turnOn(pushKey) {
  if ((await Notification.requestPermission()) !== "granted") return pushState();
  setOff(false);
  await atMost(4000, connect(pushKey)); // if it fails later, the next visit tries again
  return "on";
}

export async function turnOff() {
  setOff(true);
  await disconnect();
  return pushState();
}

// After signing in: the browser said yes before, so connect it to this account
export const reconnect = (pushKey) => (pushKey && pushState() === "on" ? connect(pushKey) : Promise.resolve());

// Before signing out: the next person on this computer must not see these notifications
export async function disconnect() {
  if (!supported()) return;
  const worker = await navigator.serviceWorker.getRegistration("/");
  (await worker?.getNotifications())?.forEach((note) => note.close()); // also the ones still on the screen
  const sub = await worker?.pushManager.getSubscription();
  if (!sub) return;
  await atMost(2500, Promise.allSettled([sub.unsubscribe(), removeDevice(sub.endpoint)]));
}
