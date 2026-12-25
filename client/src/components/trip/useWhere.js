import { useCallback, useEffect, useRef, useState } from "react";
import * as tripApi from "../../api/tripday.api.js";
import { getErrorMessage } from "../../utils/errors.js";

const EVERY = 10000; // look and send every 10 seconds
const NO = { 1: "Location is blocked. Allow it for this website in the settings of your browser.", 2: "Your phone cannot find where you are. Switch on GPS.", 3: "Finding your place takes long. Please wait, or go outside." };
const key = (id) => `gc-share-${id}`;
const remembered = (id) => { try { return sessionStorage.getItem(key(id)) === "1"; } catch { return false; } };
const remember = (id, on) => { try { on ? sessionStorage.setItem(key(id), "1") : sessionStorage.removeItem(key(id)); } catch { /* storage blocked */ } };

// One time: where is this phone? null when it is not allowed or not found.
export const placeNow = () => new Promise((done) => {
  if (!navigator.geolocation) return done(null);
  navigator.geolocation.getCurrentPosition(({ coords }) => done({ lat: coords.latitude, lng: coords.longitude }), () => done(null), { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 });
});

// Live location of one booking. It is sent only while this page is open, and only after the person pressed "Share"
// or said before (auto) that they want to share on the day of the trip.
export default function useWhere(id, auto = false) {
  const [where, setWhere] = useState(null);
  const [sharing, setSharing] = useState(() => auto || remembered(id));
  const [error, setError] = useState("");
  const place = useRef(null), sent = useRef(null);

  const stopHere = useCallback(() => { remember(id, false); setSharing(false); }, [id]);

  useEffect(() => {
    let alive = true, busy = false;
    const step = async () => {
      if (busy || (document.visibilityState !== "visible" && !sharing)) return;
      busy = true;
      try {
        const next = sharing && place.current ? await tripApi.shareWhere(id, (sent.current = place.current)) : await tripApi.getWhere(id);
        if (!alive) return;
        setWhere(next);
        if (sharing && !next.live) stopHere();
      } catch (err) {
        // No signal for a moment is normal on the road: the next step tries again
        if (alive && err.response) { if (err.response.data?.code === "NOT_NOW") stopHere(); if (sharing) setError(getErrorMessage(err)); }
      } finally {
        busy = false;
        if (alive && sharing && place.current && !sent.current) step(); // the phone found its place while we were loading: send it now
      }
    };
    let watch = null;
    if (sharing) {
      if (!navigator.geolocation) { setError("This browser cannot share a location."); stopHere(); return; }
      watch = navigator.geolocation.watchPosition(
        ({ coords }) => { place.current = { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }; setError(""); if (!sent.current) step(); },
        (e) => { setError(NO[e.code] || NO[2]); if (e.code === 1) stopHere(); },
        { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 }
      );
    }
    step();
    const timer = setInterval(step, EVERY);
    return () => { alive = false; clearInterval(timer); if (watch !== null) navigator.geolocation.clearWatch(watch); };
  }, [id, sharing, stopHere]);

  // A dark screen stops the location, so the screen stays on while sharing
  useEffect(() => {
    if (!sharing || !navigator.wakeLock) return;
    let lock, off = false;
    const hold = () => document.visibilityState === "visible" && navigator.wakeLock.request("screen").then((l) => { if (off) l.release(); else lock = l; }).catch(() => {});
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => { off = true; document.removeEventListener("visibilitychange", hold); lock?.release().catch(() => {}); };
  }, [sharing]);

  return {
    where, sharing, error, setWhere,
    start: () => { setError(""); sent.current = null; remember(id, true); setSharing(true); },
    stop: async () => { stopHere(); place.current = null; try { setWhere(await tripApi.stopWhere(id)); } catch (err) { setError(getErrorMessage(err)); } },
  };
}
