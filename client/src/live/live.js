// The live connection (Socket.IO). It starts after signing in and only says what changed; pages then load their data again.
import { useEffect, useRef } from "react";
import { getAccessToken } from "../api/client.js";
import { LIVE_SERVER } from "../config/app.js";

const tell = (detail) => window.dispatchEvent(new CustomEvent("live", { detail }));

// Returns a function that closes the line. onNote runs for every new notification of this person.
export function connectLive(onNote) {
  let socket, timer, closed = false;
  // Loaded only for signed-in people, so visitors do not download it
  import("socket.io-client").then(({ io }) => {
    if (closed) return;
    socket = io(LIVE_SERVER || undefined, { path: "/api/live", transports: ["websocket", "polling"], auth: (send) => send({ token: getAccessToken() }), reconnectionDelayMax: 30000 });
    let again = false;
    const retry = () => { clearTimeout(timer); timer = setTimeout(() => socket.connect(), 15000); };
    socket.on("connect", () => { if (again) { onNote(null); tell({ what: "all" }); } again = true; }); // back after a break: something may be missed
    socket.on("notification", onNote);
    socket.on("changed", tell);
    socket.on("car-dates", ({ carId }) => tell({ what: `dates-${carId}` }));
    // The server closed the line or said no (an old token): Socket.IO does not try again by itself then
    socket.on("connect_error", () => { if (!socket.active) retry(); });
    socket.on("disconnect", (why) => { if (why === "io server disconnect") retry(); });
  }).catch(() => {}); // without it the bell still looks every minute
  return () => { closed = true; clearTimeout(timer); socket?.disconnect(); };
}

// useLive(["bookings"], load): runs `load` when one of these changed. Many changes together count as one.
export function useLive(what, run) {
  const latest = useRef(run), names = what.join();
  latest.current = run;
  useEffect(() => {
    let timer;
    const hear = ({ detail }) => {
      if (detail.what !== "all" && !names.split(",").includes(detail.what)) return;
      clearTimeout(timer);
      timer = setTimeout(() => latest.current(detail), 250);
    };
    window.addEventListener("live", hear);
    return () => { clearTimeout(timer); window.removeEventListener("live", hear); };
  }, [names]);
}
