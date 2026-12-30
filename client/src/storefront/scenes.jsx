// React wrappers for the moving scenes. React draws the still parts once; scenes.js moves them through refs.
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ART, CARS, LAMPS, calm, carImg, clamp, tiles, whenNear } from "./engine.js";
import * as make from "./scenes.js";

/* useScene(setup): runs setup(element) when the element is on the page and stops it when it leaves.
   near: wait with the setup until the element is about to be reached, for scenes further down a page.
   Returns [ref for the element, ref to the running scene, true once it runs]. */
export function useScene(setup, near = false) {
  const el = useRef(null), scene = useRef(null), start = useRef(setup), [on, setOn] = useState(!near);
  start.current = setup;
  useEffect(() => {
    if (!near) return;
    const box = el.current;
    box.classList.add("rest"); // nothing in it moves yet
    return whenNear(box, () => { box.classList.remove("rest"); setOn(true); });
  }, [near]);
  useLayoutEffect(() => {
    if (!on) return;
    const s = (scene.current = start.current(el.current));
    return () => { s.stop(); scene.current = null; };
  }, [on]);
  return [el, scene, on];
}

function Layer({ kind, speed }) {
  return (
    <div className={`layer ${kind}`} data-speed={speed}>
      {Array.from({ length: tiles() }, (_, i) => (
        <svg key={i} viewBox="0 0 1600 300" preserveAspectRatio="none">
          <path d={ART[kind]} />
          {kind === "near" && LAMPS.map((x) => <ellipse key={x} className="lamp" cx={x + 40} cy="115" rx="11" ry="4" />)}
        </svg>
      ))}
    </div>
  );
}
export const DrawnScene = memo(function DrawnScene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="sun" />
      <Layer kind="far" speed=".06" /><Layer kind="city" speed=".16" /><Layer kind="near" speed=".5" />
      <div className="road"><div className="kerb" /><div className="lane" /></div>
      <div className="stage" />
    </div>
  );
});
const Road = () => <div className="road" aria-hidden="true"><div className="lane" /></div>;

/* The top of a page. scene: colours of a drawn road ("mini", "thar" ...). photo: a real photo instead. */
export function PageHero({ car, scene, photo, at, beam, slim, className = "", children }) {
  const [el, ctrl] = useScene((root) => make.pageHeroScene(root, scene === "bmw" || beam));
  useLayoutEffect(() => ctrl.current?.set(car), [car, ctrl]);
  return (
    <section className={`ph${photo ? " photo" : ""}${slim ? " slim" : ""} ${className}`} data-scene={scene} data-beam={beam ? "" : undefined} ref={el}>
      {photo ? (
        <div className="scene" aria-hidden="true"><img className="ph-bg" src={photo} alt="" fetchPriority="high" style={{ "--at": at }} /><Road /><div className="stage" /></div>
      ) : <DrawnScene />}
      <div className="wrap copy">{children}</div>
    </section>
  );
}

export function AuthScene({ car, progress, leaving, title, text }) {
  const [el, ctrl] = useScene((root) => make.authScene(root, car));
  useEffect(() => ctrl.current?.progress(progress), [progress, ctrl]);
  useEffect(() => { if (leaving) ctrl.current?.leave(); }, [leaving, ctrl]);
  return (
    <section className="ph solo" data-scene={car} ref={el}>
      <DrawnScene />
      <div className="copy"><p className="big1">{title}</p>{text && <p className="lead">{text}</p>}</div>
    </section>
  );
}

export function RoadStrip({ car }) {
  const [el] = useScene((root) => make.stripScene(root, car), true);
  return <div className="strip" aria-hidden="true" ref={el}><Road /></div>;
}

export function NightDrive({ children }) {
  const [el] = useScene(make.nightScene, true), line = "Your next trip starts here";
  return (
    <section className="night" ref={el}>
      <h2 className="beamtext"><span className="dim">{line}</span><span className="lit" aria-hidden="true">{line}</span></h2>
      <div className="night-row">{children}</div>
      <div className="night-car" aria-hidden="true" />
      <Road />
    </section>
  );
}

export function FootRoad({ children }) {
  const [el] = useScene(make.footScene, true);
  return (
    <footer className="foot" id="foot" ref={el}>
      {children}
      <div className="foot-road" aria-hidden="true"><div className="kerb" /><div className="road"><div className="lane" /></div></div>
      <div className="foot-end"><div className="wrap"><span>© {new Date().getFullYear()} GoCruze. All rights reserved.</span><a href="#top">Back to top</a></div></div>
    </footer>
  );
}

/* The street in front of the palace. cars: keys of the cars in driving order. title: text in the sky, which makes it a full banner. */
export function ConvoyRoad({ cars, stageRef, title }) {
  const [el, ctrl, on] = useScene(make.convoyScene, !title), order = cars.join();
  useEffect(() => { if (order) ctrl.current?.summon(order.split(",")); }, [order, ctrl, on]);
  return (
    <div className={`con-stage${title ? " full" : ""}`} ref={(n) => { el.current = n; if (stageRef) stageRef.current = n; }}>
      {title && <div className="wrap sky-copy">{title}</div>}
      <div className="palace" aria-hidden="true" /><div className="parade-line" aria-hidden="true" /><Road />
    </div>
  );
}

export function HeliSky({ flight, children }) {
  const [el, ctrl] = useScene(make.heliScene), body = "/design/cars/heli.webp?v=5";
  useEffect(() => ctrl.current?.fly(flight), [flight, ctrl]);
  return (
    <div className="sky full" ref={el}>
      <div className="wrap sky-copy">{children}</div>
      <div className="sky-scene" aria-hidden="true">
      <div className="palace" /><Road />
      <svg className="pad" viewBox="0 0 620 128"><ellipse cx="310" cy="64" rx="300" ry="58" fill="none" stroke="#ffb900" strokeWidth="9" /><path d="M246 30h30l-5 26h78l-5-26h30l14 68h-34l-6-28h-86l-6 28h-34Z" fill="#fff" opacity=".9" /></svg>
      <div className="heli-shade" />
      <canvas className="dust" />
      <div className="heli"><div className="heli-tilt"><img className="body" src={body} alt="" width="1800" height="863" /><img className="tail" src="/design/cars/heli-tail.webp?v=5" alt="" /><img className="rotor" src="/design/cars/heli-rotor.webp?v=5" alt="" /><img className="body cap" src={body} alt="" /><img className="body cap stab" src={body} alt="" /></div></div>
      <canvas className="dust near" />
      </div>
    </div>
  );
}

/* A price that counts to its new value. format: rupees => text */
export function CountTo({ value, format }) {
  const out = useRef(null), shown = useRef(value), form = useRef(format);
  form.current = format;
  useLayoutEffect(() => {
    const from = shown.current, t0 = performance.now();
    let id = 0;
    if (from === value) { if (out.current) out.current.textContent = form.current(value); return; }
    const count = (now) => {
      const k = calm ? 1 : clamp((now - t0) / 700), n = k < 1 ? Math.round((from + (value - from) * (1 - (1 - k) ** 3)) / 100) * 100 : value;
      shown.current = n;
      const text = form.current(n);
      if (out.current && out.current.textContent !== text) out.current.textContent = text;
      if (k < 1) id = requestAnimationFrame(count);
    };
    count(t0);
    return () => cancelAnimationFrame(id);
  }, [value]);
  return <b ref={out} />;
}

/* Photos that swap with a wipe: the new one is laid over the old one. */
export function PhotoSwap({ src, at, className, first = "", next = "", vars, ...rest }) {
  const box = useRef(null), style = useRef(null);
  style.current = { objectPosition: at, ...vars };
  useEffect(() => {
    const el = box.current, im = new Image(), started = el.children.length > 0;
    let off = false, timer = 0;
    im.alt = "";
    im.decoding = "async";
    im.className = started ? next : first;
    for (const [k, v] of Object.entries(style.current)) if (v) k.startsWith("--") ? im.style.setProperty(k, v) : (im.style[k] = v);
    const show = () => {
      if (off) return;
      el.append(im);
      const tidy = () => { while (im.isConnected && el.firstChild !== im) el.firstChild.remove(); };
      if (!started || calm) tidy(); else timer = setTimeout(tidy, 900);
    };
    // the photo is fetched only when its place on the page comes near
    const cancel = whenNear(el, () => { im.src = src; im.decode().then(show, show); });
    return () => { off = true; cancel(); clearTimeout(timer); };
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const el = box.current; return () => el.replaceChildren(); }, []);
  return <div ref={box} className={className} aria-hidden="true" {...rest} />;
}

export { CARS, carImg, make };
