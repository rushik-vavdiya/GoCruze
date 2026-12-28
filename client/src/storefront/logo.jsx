import { useEffect, useId, useRef } from "react";

// The GoCruze logo, seen from above: the road is the G of the name. One car drives round it, turns into the bar, brakes and parks.
const CURVE = "M44.85 14.27A22.5 22.5 0 1 0 50.87 42.56C53.45 37.7 51.5 34 45 34";
const ROAD = `${CURVE}H26.5`;
const DRIVE = { offsetPath: `path("${CURVE}H37")` }; // the middle of the car follows this and stops in the bar

// The trip takes 11 seconds (storefront-extra.css). From 62% to 96% of it the picture stands still, so the animation
// is paused for that time. It looks the same, but the browser no longer redraws the page for it on every frame.
const LOOP = 11000, WAIT = 900, FROM = LOOP * 0.62 + 20, TO = LOOP * 0.96 - 20;
function restWhileStill(el) {
  let timer = 0;
  const next = (f, ms) => { timer = setTimeout(f, ms); };
  const trips = () => el.getAnimations({ subtree: true }).filter((a) => a.effect.getTiming().iterations === Infinity);
  const look = () => {
    const list = trips();
    if (!list.length) return; // no animation here, such as on an invoice
    if (list[0].playState === "paused") return next(look, 1000); // out of sight, or waiting for the intro
    const time = list[0].currentTime - WAIT, start = Math.max(0, Math.floor(time / LOOP)) * LOOP, at = time - start;
    if (at < FROM) return next(look, FROM - at);
    if (at > TO) return next(look, LOOP - at + FROM);
    el.classList.add("still");
    next(() => {
      trips().forEach((a) => { a.currentTime = WAIT + start + TO; });
      el.classList.remove("still");
      next(look, LOOP - TO + FROM);
    }, TO - at);
  };
  next(look, 1000); // after the page is drawn, as asking for the animations makes the browser lay it out
  return () => { clearTimeout(timer); el.classList.remove("still"); };
}

export function LogoArt() {
  const id = useId(), el = useRef(null);
  useEffect(() => restWhileStill(el.current), []);
  return (
    <span className="lg" aria-hidden="true" ref={el}>
      <svg viewBox="2.2 3.2 57.6 57.6">
        <defs>
          <linearGradient id={`${id}b`}><stop offset="0" stopColor="#ffe9a8" stopOpacity=".95" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></linearGradient>
          <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="0" y="0" width="62" height="64"><path d={ROAD} fill="none" stroke="#fff" strokeWidth="12.5" /></mask>
        </defs>
        <path className="lg-road" d={ROAD} pathLength="100" />
        <path className="lg-lane" d={ROAD} />
        {/* the headlights only light up the road */}
        <g mask={`url(#${id}m)`}><g className="lg-drive" style={DRIVE}><path className="lg-beam" d="M7 -2.4 22 -7V7L7 2.4Z" fill={`url(#${id}b)`} /></g></g>
        <g className="lg-drive" style={DRIVE}>
          <path className="lg-body" d="M2.2 -4.5h1.3v9H2.2ZM-8.2 -3.4Q-9 -3 -9 -1.8V1.8Q-9 3 -8.2 3.4C-5 4 3 4 6 3.5Q9 2.8 9 0Q9 -2.8 6 -3.5C3 -4 -5 -4 -8.2 -3.4Z" />
          <path className="lg-glass" d="M1.2 -2.5 3.6 -3Q4.7 0 3.6 3L1.2 2.5Q1.9 0 1.2 -2.5ZM-4.6 -2.4 -6.3 -2.8Q-7 0 -6.3 2.8L-4.6 2.4Q-5 0 -4.6 -2.4ZM.5 -2.8H-4.1L-3.8 -3.4H2.3ZM.5 2.8H-4.1L-3.8 3.4H2.3Z" />
          <path className="lg-lamp" d="M6.6 -3 8.2 -2.1 7.6 -1.5 6.2 -2.3ZM6.6 3 8.2 2.1 7.6 1.5 6.2 2.3Z" />
          <path className="lg-tail" d="M-9 -2.7h1v1.7H-9ZM-9 1h1v1.7H-9Z" />
          <path className="lg-brake" d="M-8 -3.2h-3.4v2.7H-8ZM-8 .5h-3.4v2.7H-8Z" />
          <path className="lg-blink" d="M6.2 -4.4h2v1.6h-2ZM6.2 2.8h2v1.6h-2ZM-9.2 -4.2h2v1.5h-2ZM-9.2 2.7h2v1.5h-2Z" />
        </g>
      </svg>
      <span className="lg-word">oCruze</span>
    </span>
  );
}
