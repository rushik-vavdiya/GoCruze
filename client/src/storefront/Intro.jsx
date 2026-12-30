import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CARS, Car, calm, carThumb, clamp, put } from "./engine.js";
import { LogoArt } from "./logo.jsx";
import { drape, dust, trailerArt } from "./introFx.js";

// Logo reveal inside the navbar, once per page load: a car tows the covered logo to its place, a man pulls
// the cloth off and cheers, the car drives away and the header's usual logo animation takes over.
let played = false;

const CAR = "thar";
const LEAVE = 4.35;
const HOP = 0.56; // time in the air when stepping out of the car's way
const WHEEL = `/design/cars/${CAR}-w1.webp?v=2`; // the trailer runs on the same real wheels

const RAD = Math.PI / 180;
const mix = (a, b, p) => a + (b - a) * p;
const part = (t, from, to) => clamp((t - from) / (to - from));
const out = (p) => 1 - (1 - p) ** 3;
const inn = (p) => p ** 3;
const soft = (p) => p * p * (3 - 2 * p);

const Arm = ({ side, x, sleeve }) => (
  <g className={`in-arm ${side}`} style={{ transformOrigin: `${x}px 45px` }}>
    <path d={`M${x} 45V70`} stroke={sleeve} strokeWidth="11" strokeLinecap="round" />
    <g className="in-fore" style={{ transformOrigin: `${x}px 70px` }}>
      <path d={`M${x} 70V89`} stroke={sleeve} strokeWidth="9" strokeLinecap="round" />
      <path d={`M${x - 3.5} 89H${x + 3.5}`} stroke="#fff" strokeWidth="3" />
      <path className="in-hand" d={`M${x} 92v5`} stroke="#c98a62" strokeWidth="7.5" strokeLinecap="round" />
    </g>
  </g>
);

const Leg = ({ side, x, cloth }) => (
  <g className={`in-leg ${side}`} style={{ transformOrigin: `${x}px 91px` }}>
    <path d={`M${x} 92V124`} stroke={cloth} strokeWidth="13" strokeLinecap="round" />
    <g className="in-shin" style={{ transformOrigin: `${x}px 124px` }}>
      <path d={`M${x} 124V154`} stroke={cloth} strokeWidth="10.5" strokeLinecap="round" />
      <path d={`M${x - 5} 153h6q9 1 9 7h-15Z`} fill="#15110f" />
    </g>
  </g>
);

const Man = () => (
  <svg className="in-man" viewBox="0 0 100 164" aria-hidden="true">
    <defs>
      <linearGradient id="in-coat"><stop offset="0" stopColor="#3a4d7c" /><stop offset="1" stopColor="#1b2647" /></linearGradient>
      <radialGradient id="in-skin" cx=".38" cy=".38" r=".75"><stop offset="0" stopColor="#e6ab80" /><stop offset="1" stopColor="#b87650" /></radialGradient>
    </defs>
    <ellipse cx="50" cy="160" rx="25" ry="3.5" fill="rgb(0 0 0/.3)" />
    <Arm side="far" x={62} sleeve="#1b2647" />
    <Leg side="a" x={44} cloth="#232838" />
    <Leg side="b" x={57} cloth="#1a1e2c" />
    <path d="M45 33h10v11H45Z" fill="#b87650" />
    <path d="M36 44Q50 37 64 44Q67 50 64 66L62 96Q50 100 38 96L36 66Q33 50 36 44Z" fill="url(#in-coat)" />
    <path d="M43 40 50 68 57 40 54 38H46Z" fill="#fff" />
    <path d="M48 43h4l2 20-4 6-4-6Z" fill="#c4202c" />
    <path d="M43 40 50 68 40 52ZM57 40 50 68 60 52Z" fill="#2c3c68" />
    <circle cx="50" cy="76" r="1.6" fill="#0f1630" />
    <ellipse cx="50" cy="20" rx="13" ry="15.5" fill="url(#in-skin)" />
    <ellipse cx="37" cy="22" rx="2.4" ry="3.6" fill="#b87650" /><ellipse cx="63" cy="22" rx="2.4" ry="3.6" fill="#b87650" />
    <path d="M36 20C33 2 46 2 52 4C62 2 68 9 64 20C62 12 58 11 52 12C46 14 40 10 38 15Z" fill="#1f140f" />
    <path d="M42 17q3-2 6 0M52 17q3-2 6 0" fill="none" stroke="#1f140f" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M50 21v5l-2 1" fill="none" stroke="#98603f" strokeWidth="1.2" strokeLinecap="round" />
    <g className="in-calm" fill="none" stroke="#2a1a12" strokeLinecap="round"><path d="M45 21h.1M55 21h.1" strokeWidth="3" /><path d="M46 29q4 1.5 8 0" strokeWidth="1.5" /></g>
    <g className="in-glad" fill="none" stroke="#2a1a12" strokeWidth="1.8" strokeLinecap="round"><path d="M42.5 22q2.5-3.5 5 0M52.5 22q2.5-3.5 5 0" /><path d="M43 27q7 10 14 0Z" fill="#fff" strokeWidth="1.3" /></g>
    <Arm side="near" x={38} sleeve="url(#in-coat)" />
  </svg>
);

export default function Intro() {
  const [host, setHost] = useState(null);
  const box = useRef(null);

  useEffect(() => { if (!played && !calm) setHost(document.querySelector(".gc .bar")); }, []);

  useEffect(() => {
    const root = box.current;
    if (!host || !root) return;
    const page = document.documentElement, home = host.querySelector(".logo");
    const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
    const rig = $(".in-rig"), holder = $(".in-car"), mark = $(".in-mark"), load = $(".in-load"), canvas = $(".in-fx"), trailer = $(".in-trailer"), man = $(".in-man"), yes = $(".in-yes");
    const legs = $$(".in-leg"), shins = $$(".in-shin"), far = $(".in-arm.far"), near = $(".in-arm.near"), fores = new Map([far, near].map((el) => [el, el.querySelector(".in-fore")])), wheels = $$(".in-wheel");
    const car = new Car(CAR, holder, false, null, carThumb(CAR));
    const ctx = canvas.getContext("2d");
    let frame = 0, started = 0, size = null, rigX = null, gone = false, items = [], cover = null;
    const rest = () => items.forEach((it) => ["translate", "scale", "rotate"].forEach((k) => put(it.el, k, "")));
    const PAD = 40; // the canvas reaches above and below the bar

    const px = (el, box2) => Object.assign(el.style, Object.fromEntries(Object.entries(box2).map(([k, v]) => [k, `${v}px`])));

    // Everything is measured from the navbar and its logo, so the scene fits any screen
    const fit = () => {
      const bar = host.getBoundingClientRect(), art = home.querySelector(".lg").getBoundingClientRect();
      const H = bar.height, x = art.left - bar.left, y = art.top - bar.top;
      const ground = H * 0.95, wheel = H * 0.29, deckTop = ground - wheel * 0.72 - H * 0.09;
      const deckX = x - H * 0.08, deckW = art.width + H * 0.16;
      const carW = H * 1.66, carX = Math.min(deckX + deckW + H * 0.42, bar.width - carW - 4);
      const manH = H * 0.9, manX = (deckX + deckW + carX) / 2;
      px(root, { left: host.offsetLeft, top: host.offsetTop, width: host.offsetWidth, height: host.offsetHeight }); // the bar itself is not a positioning box
      mark.style.fontSize = getComputedStyle(home).fontSize;
      px(mark, { left: x, top: y, width: art.width, height: art.height });
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = bar.width * dpr; canvas.height = (H + PAD * 3) * dpr;
      px(canvas, { left: 0, top: -PAD, width: bar.width, height: H + PAD * 3 });
      ctx.setTransform(dpr, 0, 0, dpr, 0, PAD * dpr);
      const lift = deckTop - (y + art.height);
      // where the covered logo sits on the trailer
      cover = { x: x - H * 0.07, y: y + lift - H * 0.08, w: art.width + H * 0.14, h: art.height + H * 0.09 };
      trailer.setAttribute("viewBox", `0 0 ${bar.width} ${H}`);
      px(trailer, { left: 0, top: 0, width: bar.width, height: H });
      trailer.innerHTML = trailerArt({ x: deckX, top: deckTop, w: deckW, H, wheel, ground, hook: carX + H * 0.16 });
      wheels.forEach((w, i) => px(w, { left: deckX + deckW * (i ? 0.72 : 0.27) - wheel / 2, top: ground - wheel, width: wheel, height: wheel }));
      px(holder, { left: carX, top: ground - carW * (471 / 952), width: carW });
      car.el.style.setProperty("--w", `${carW}px`);
      car.measure();
      px(man, { left: manX - manH * (50 / 164), top: ground - manH * (160 / 164), width: manH * (100 / 164), height: manH });
      px(yes, { left: manX - H * 0.3, top: H + 6 });
      // leaving: the car and trailer pull into a lower line, then run along the bar under everything on it
      const small = 0.72, speed = Math.max(460, (bar.width - deckX) / 2.1);
      const front = deckX + (carX + carW - deckX) * small; // nose of the car once it is smaller
      // the moment the nose or tail reaches a place on the bar
      const when = (distance) => LEAVE + (distance < speed * 0.15 ? Math.sqrt(Math.max(0, distance) * 0.6 / speed) : distance / speed + 0.15);
      rest();
      const list = [...host.querySelectorAll(":scope > .nav > *, :scope > .signin, :scope > .me, :scope > .nt, :scope > .btn, :scope > .burger")]
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0) // "Sign in" is still invisible while the sign-in check runs, it jumps all the same
        .map(({ el, r }) => ({ el, left: r.left - bar.left, right: r.right - bar.left, mid: r.top + r.height / 2 - bar.top }))
        .sort((p, q) => p.left - q.left);
      // While the car is parked, everyone in its way stands a little to the right, closing up the gaps between them
      const nose = carX + carW;
      let edge = nose + 6;
      const moved = list.map((it) => {
        const at = Math.max(it.left, edge);
        edge = at + (it.right - it.left) - 9;
        return at - it.left;
      });
      // no room to stand aside (phones): they wait just under the bar instead
      const tight = edge + 9 > bar.width - 4;
      page.classList.toggle("in-tight", tight); // phones: the buttons fade away and come back, they never leave the bar
      // when the nose reaches a place while arriving (the arrival eases out)
      const arrive = (place) => 1.35 * (1 - Math.cbrt(clamp((nose - place) / (carX + carW + 12))));
      let inAt = 0, outAt = LEAVE - 0.2;
      items = (tight ? [] : list).map((it, i) => {
        const dx = moved[i], dy = 0;
        const goes = dx > 1 || dy > 0;
        if (goes) inAt = Math.max(arrive(it.left - 40), inAt + 0.09);
        // leaving: the car is beside some of them already, so they hop one after another
        outAt = Math.max(when(it.left + dx - front - 34) - 0.1, outAt + 0.09);
        const down = Math.max(outAt + 0.55, when(it.right - deckX - 8) + 0.05);
        return { el: it.el, x: it.left, w: it.right - it.left, mid: it.mid, dx, dy, goes, inAt: goes ? inAt : null, outAt, down };
      });
      const end = Math.max(when(bar.width - deckX) , ...items.map((it) => it.down + 0.3)) + 0.1;

      size = { from: -(carX + carW + 12), lift, behind: carX + carW * 0.3 - manX, wheel, H, W: bar.width, ground, deckX, tail: deckX, rear: carX + carW * 0.2, speed, small, end,
        walk: art.width * 1.08, jump: bar.top + H / 2 - 9, manX: manX - manH * (50 / 164), manY: ground - manH * (160 / 164), manK: manH / 164 };
    };

    const done = () => {
      if (gone) return;
      gone = true; played = true;
      late.disconnect();
      cancelAnimationFrame(frame);
      rest();
      // phones: the buttons hop as they come back
      if (page.classList.contains("in-tight")) host.querySelectorAll(":scope > :is(.signin, .nt, .btn, .burger)").forEach((el, i) =>
        el.animate({ translate: ["0 0", "0 -11px", "0 0", "0 -4px", "0 0"] }, { duration: 620, delay: 120 + i * 100, easing: "ease-out" }));
      page.classList.remove("gc-intro", "in-tight");
      setHost(null);
    };

    // one menu item jumping: crouch, spring up leaning into it, hang over the car, fall, squash, rebound
    const jump = (it, t) => {
      let x = 0, y = 0, sx = 1, sy = 1, turn = 0;
      const leap = (up, down, fromX, toX, fromY, toY, high) => {
        const crouch = part(t, up - 0.16, up), air = part(t, up, down), land = part(t, down, down + 0.34);
        if (t < up - 0.16) return false;
        x = mix(fromX, toX, soft(air)); y = mix(fromY, toY, air * air * (3 - 2 * air));
        if (air > 0 && air < 1) {
          y -= high * (1 - Math.abs(2 * air - 1) ** 2.3);
          const stretch = Math.abs(2 * air - 1) ** 1.5 * 0.17;
          sx = 1 - stretch * 0.6; sy = 1 + stretch;
          turn = Math.sin(air * Math.PI * 2) * -8;
        } else if (crouch < 1) {
          const c = soft(crouch); sx = 1 + c * 0.16; sy = 1 - c * 0.26; y += c * 5;
        } else if (land < 1) {
          const c = Math.sin(land * Math.PI * 2.5) * (1 - land) ** 2; sx = 1 + c * 0.24; sy = 1 - c * 0.38; y += c * 6;
        }
        return true;
      };
      if (!leap(it.outAt, it.down, it.dx, 0, it.dy, 0, size.jump) && it.goes) {
        // stepping aside as the car arrives (or down under the bar on a phone)
        leap(it.inAt, it.inAt + HOP, 0, it.dx, 0, it.dy, it.dy ? size.jump * 0.55 : size.jump);
      }
      put(it.el, "translate", `${x}px ${y}px`);
      put(it.el, "scale", `${sx} ${sy}`);
      put(it.el, "rotate", `${turn}deg`);
      // a puff where it lands
      for (const [down, at, low] of [[it.goes ? it.inAt + HOP : -9, it.dx, it.dy], [it.down, 0, 0]])
        for (const side of [-1, 1]) dust(ctx, it.x + at + it.w / 2 + side * it.w * 0.3, it.mid + low + size.H * 0.14, part(t, down, down + 0.4), size.H * 0.6, side);
    };

    const draw = (t) => {
      const d = t - LEAVE;
      const x = t < LEAVE ? mix(size.from, 0, out(part(t, 0, 1.35))) : size.speed * (d < 0.3 ? d * d / 0.6 : d - 0.15);
      const scale = mix(1, size.small, soft(part(t, LEAVE - 0.3, LEAVE + 0.05)));
      const moved = rigX === null ? 0 : x - rigX;
      rigX = x;
      put(rig, "transformOrigin", `${size.deckX}px ${size.ground}px`);
      put(rig, "transform", `translateX(${x}px) scale(${scale})`);
      car.roll(moved / scale);
      // weight: a shake on the road, a nose dive when it brakes, a squat when it pulls away
      const speed = clamp(Math.abs(moved) / (size.H * 0.09));
      const braking = part(t, 1.2, 1.75), away = part(t, LEAVE, LEAVE + 0.45);
      const dive = Math.sin(braking * Math.PI * 3) * (1 - braking) * 2.2 - Math.sin(away * Math.PI) * 1.6;
      const shake = Math.sin(t * 34) * speed * 0.7;
      car.place(0, shake + Math.abs(dive) * 0.5, dive);
      const sag = shake * 0.8 + Math.sin(braking * Math.PI * 3) * (1 - braking) * 1.6;
      put(trailer, "transform", `translateY(${sag}px)`);
      wheels.forEach((w) => put(w, "transform", `rotate(${x / scale / (size.wheel / 2)}rad)`));

      // the man: out from behind the car, takes the corner, draws it down, gathers it up, cheers, goes back
      const come = soft(part(t, 1.3, 1.85)), back = soft(part(t, 3.75, 4.25));
      const reach = soft(part(t, 1.83, 2.07)), tug = soft(part(t, 2.1, 2.75)), scoop = soft(part(t, 2.75, 3.15)), let_go = soft(part(t, 3.12, 3.3));
      const haul = scoop * size.H * 0.36;
      const walking = (come > 0 && come < 1) || (scoop > 0 && scoop < 1) || (back > 0 && back < 1);
      const swing = walking ? Math.sin(t * 20) : 0;
      const cheer = soft(part(t, 3.25, 3.42)) * (1 - soft(part(t, 3.68, 3.78)));
      const hop = cheer * Math.abs(Math.sin((t - 3.25) * 9)) * -4 - Math.abs(swing) * 1.5 + tug * (1 - scoop) * 2;
      const mx = mix(mix(size.behind, 0, come) + haul, size.behind, back);
      put(man, "transform", `translate(${mx}px,${hop}px)`);
      put(man, "opacity", Math.min(part(t, 1.3, 1.45), 1 - part(t, 4.1, 4.25)));
      put(man, "zIndex", come > 0.55 && back < 0.45 ? 6 : 2);
      legs.forEach((leg, i) => put(leg, "transform", `rotate(${swing * (i ? -24 : 24)}deg)`));
      shins.forEach((shin, i) => put(shin, "transform", `rotate(${walking ? Math.max(0, (i ? -1 : 1) * Math.cos(t * 20)) * 34 : 0}deg)`));
      // the near arm reaches high for the corner, draws it down, then lifts the bundle
      const held = mix(mix(mix(swing * 22, 108, reach), 42, tug), 78, scoop);
      const arm = (el, angle, up, bend, upBend) => {
        put(el, "transform", `rotate(${mix(angle, up, cheer)}deg)`);
        put(fores.get(el), "transform", `rotate(${mix(bend, upBend, cheer)}deg)`);
      };
      const nearAngle = mix(held, swing * 22, let_go), nearBend = tug * 22 * (1 - let_go);
      arm(near, nearAngle, 140, nearBend, 30);
      arm(far, mix(-swing * 22, 22, reach * (1 - let_go)), -140, 0, -30);
      man.classList.toggle("glad", t > 2.7);
      put(yes, "opacity", cheer);
      put(yes, "translate", `${haul}px 0`);
      put(yes, "transform", `scale(${0.5 + 0.5 * cheer}) rotate(-4deg)`);

      // the logo rides on the trailer, then settles into its place as the trailer leaves
      const settle = soft(part(t, LEAVE, LEAVE + 0.5)), pop = Math.sin(part(t, 3.0, 3.55) * Math.PI) * 0.12;
      const rideY = t < 2.5 ? sag : 0;
      put(load, "transform", `translate(${t < 3 ? x : 0}px,${size.lift * (1 - settle) - pop * 14 + rideY}px) scale(${1 + pop})`);

      // the cloth: rides on the logo, slides down into a heap like a sari let go of, and he gathers it up
      ctx.clearRect(0, -PAD, size.W, size.H + PAD * 3);
      // where his hand is, worked out from the turns of his arm instead of asking the page
      let fist = null;
      if (t > 1.8 && t < 3.34) {
        const a1 = mix(nearAngle, 140, cheer) * RAD, a2 = a1 + mix(nearBend, 30, cheer) * RAD;
        const ex = 38 - Math.sin(a1) * 25, ey = 45 + Math.cos(a1) * 25;
        fist = { x: size.manX + mx + (ex - Math.sin(a2) * 24.5) * size.manK, y: size.manY + hop + (ey + Math.cos(a2) * 24.5) * size.manK };
      }
      drape(ctx, { x: cover.x + (t < 2 ? x : 0), y: cover.y + rideY, w: cover.w, h: cover.h }, size.H, {
        t, fall: part(t, 2.08, 2.85), gather: part(t, 2.75, 3.15), grab: reach * (1 - let_go),
        fist,
        wind: t < 1.5 ? speed : 0, alpha: 1 - part(t, 3.12, 3.34),
      });
      dust(ctx, size.tail + x, size.ground, part(t, 1.0, 1.9), size.H, 1);
      dust(ctx, size.rear, size.ground, part(t, LEAVE, LEAVE + 0.65), size.H, -1);

      // the menu is there all along; each one hops out of the car's way as it comes, and back as it leaves
      items.forEach((it) => jump(it, t));
    };

    const tick = (now) => {
      started ||= now;
      const t = (now - started) / 1000;
      draw(Math.min(t, size.end));
      if (t < size.end) frame = requestAnimationFrame(tick);
      else done();
    };
    const key = (e) => e.key === "Escape" && done();
    const resize = () => { fit(); rigX = null; };

    // the bell and the account name only appear once the sign-in check is back: measure again so they jump too
    const late = new MutationObserver(resize);
    late.observe(host, { childList: true });

    page.classList.add("gc-intro");
    fit();
    draw(0);
    // start once the car's photos and the fonts are here, so nothing shows half drawn
    const files = [carThumb(CAR), ...CARS[CAR].w.map((_, i) => `/design/cars/${CAR}-w${i}.webp?v=2`)];
    const ready = Promise.all([document.fonts.ready, ...files.map((src) => new Promise((ok) => { const img = new Image(); img.onload = img.onerror = ok; img.src = src; }))]);
    Promise.race([ready, new Promise((ok) => setTimeout(ok, 1500))]).then(() => { if (!gone) { fit(); frame = requestAnimationFrame(tick); } });

    addEventListener("resize", resize);
    addEventListener("keydown", key);
    root.addEventListener("click", done);
    return () => {
      gone = true;
      late.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("resize", resize);
      removeEventListener("keydown", key);
      root.removeEventListener("click", done);
      car.remove();
      rest();
      page.classList.remove("gc-intro", "in-tight");
    };
  }, [host]);

  if (!host) return null;
  return createPortal(
    <div className="intro" ref={box} aria-hidden="true">
      <canvas className="in-fx" />
      <div className="in-rig">
        <svg className="in-trailer" />
        <img className="in-wheel" src={WHEEL} alt="" /><img className="in-wheel" src={WHEEL} alt="" />
        <div className="in-car" />
      </div>
      <div className="in-load">
        <div className="in-mark"><LogoArt /></div>
      </div>
      <Man />
      <b className="in-yes">Yes!</b>
    </div>,
    host,
  );
}
