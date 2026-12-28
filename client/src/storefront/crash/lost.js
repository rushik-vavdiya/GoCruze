/* The 404 page. The car brings the two fours on its roof rack at full speed, jumps a speed breaker and comes down
   into a cement road divider. It flips, loses its front wheel and lands as a burning wreck. The fours fly into place and the wheel
   becomes the zero. */
import { Car, TILE, calm, clamp, onSize, run, shift } from "../engine.js";
import { MID, REST, STEP, tumble } from "./body.js";
import { createFx } from "./fx.js";

const art = (name) => `/design/crash/${name}.webp?v=6`; // raise v when these pictures change

/* What breaks off, and where it comes to rest. All sizes are in car widths.
   cut: its place in parts.webp, shade: the place of its shadow (only for what stays on the road; the others fly out of the picture). from: where it sits on the car. x: how far right of the parked car's back end, near: how far towards us on the road.
   phone: x and near on small screens, where there is only room for some of them. */
const PARTS = [
  { cut: [0, 0, 440, 135], shade: [444, 0, 492, 187], wide: 0.38, from: [0.76, 0.17], x: 1.19, near: -0.015, up: 2.05, turn: -6.2, flips: 2, phone: [1.02, 0.03] }, // bonnet
  { cut: [0, 191, 420, 151], shade: [424, 191, 472, 203], wide: 0.35, from: [0.97, 0.36], x: 2.24, near: 0.05, up: 1.1, turn: 6.3, flips: 1, hard: true, phone: [1.45, 0.17] }, // bumper
  { cut: [0, 398, 400, 120], shade: [404, 398, 452, 172], wide: 0.29, from: [0.96, 0.24], x: 1.34, near: 0.1, up: 1.5, turn: -6.1, flips: 1, hard: true }, // grille
  { cut: [0, 765, 400, 105], shade: [404, 765, 452, 157], wide: 0.3, from: [0.6, 0.13], x: 0.7, near: 0.1, up: 1.75, turn: -6.2, flips: 1 }, // a piece of the windscreen
  { cut: [860, 398, 311, 174], wide: 0.31, from: [0.84, 0.25], x: 3.7, near: 0, up: 1.7, turn: 7.2, flips: 2 }, // front wing
  { cut: [0, 576, 293, 185], wide: 0.23, from: [0.9, 0.27], x: 3.4, near: 0.1, up: 1.9, turn: 8.4, flips: 1, hard: true }, // radiator
];
// Lumps out of the divider's broken corner. from and x: car widths from the divider's left edge.
const LUMPS = [
  { cut: [297, 576, 190, 89], shade: [491, 576, 242, 141], wide: 0.145, from: [0.06, 0.24], x: -0.06, near: 0.045, up: 1.15, turn: -6.3 },
  { cut: [737, 576, 170, 83], shade: [911, 576, 222, 135], wide: 0.095, from: [0.08, 0.2], x: 0.1, near: 0.095, up: 1.6, turn: 6.3 },
];

// Window glass on the road: x and near as for the parts, wait: seconds until it comes down
const GLASS = [
  { cut: [584, 926, 580, 92], wide: 0.7, x: 0.74, near: 0.1, wait: 0.75 }, // from the windows, beside the wreck
  { cut: [0, 926, 580, 92], wide: 0.6, x: 1.48, near: 0.05, wait: 0.35, phone: [1.22, 0.13] }, // where it hit
  { cut: [584, 926, 580, 92], wide: 0.6, x: 1.98, near: 0.1, wait: 0.5 },
];

const $ = (s, r) => r.querySelector(s);
const $$ = (s, r) => [...r.querySelectorAll(s)];
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);

export function lostScene(el) {
  const sign = $(".nf-sign", el), zero = $(".nf-zero", el), tyre = $(".nf-tyre", zero), fours = $$(".nf-four", el), stage = $(".nf-stage", el);
  const layers = $$(".layer", el).map((n) => ({ el: n, s: +n.dataset.speed }));
  const scene = $(".scene", el), lane = $(".lane", el), kerb = $(".kerb", el);
  const BUMP = 0.95, REAR = 0.3, JUMP = 0.62; // front wheels meet the speed breaker, back wheels follow, time in the air
  const HIT = BUMP + REAR + JUMP + 0.07; // the nose hits the divider just after the jump comes down
  const FLY = [1.2, 1.5], WHEEL = 1.75, SLOW = 0.16; // seconds the fours and the wheel fly; slow motion after the crash
  const CRUSH = 0.075, SHOVE = 0.055; // the nose folds up against the cement for a moment before the car is thrown back
  const ROOF = [0.2, 0.45], SMALL = 0.4, RACK = 0.034, ROLL = 560, NOSE = [0.88, 0.36]; // fours on the roof; road speed; where the car strikes
  // Where it burns, on the picture of the wreck (parts of its width and height)
  const ENGINE = [[0.709, 0.4], [0.768, 0.427], [0.82, 0.44], [0.873, 0.5]], LEAK = [0.84, 0.81];
  const TALL = 0.4937; // height of the car photo, as a part of its width
  const car = new Car("thar", stage, true), flight = tumble(), end = flight.end;
  car.el.style.width = `calc(var(--w) * ${car.c.size})`;
  const add = (parent, tag, className, html = "") => {
    const n = document.createElement(tag);
    n.className = className;
    n.innerHTML = html;
    parent.append(n);
    return n;
  };
  const picture = (parent, className, name) => Object.assign(add(parent, "img", className), { alt: "", src: art(name) });
  add(car.shell, "i", "nf-hazard");
  const rack = add(car.shell, "div", "nf-rack", `<svg viewBox="0 0 100 49.4"><path class="rack" d="M6 -1.9H55M6 -.1H55"/><path class="post" d="M9 1.6V-3M22 1V-3M36 1V-3M52 1.6V-3"/><path class="strap"/><path class="strap"/><path class="belt"/><circle class="lamp" cx="55.5" cy="-3" r="1.2"/></svg>`);
  const wreck = picture(car.shell, "nf-wreck", "wreck"), sheet = new Image();
  sheet.src = art("parts");
  const hump = document.createElement("i");
  hump.className = "nf-hump";
  car.el.before(hump);
  const block = document.createElement("i"), cement = add(block, "span", "nf-cement"); // before the car, which runs into the end that faces it
  block.className = "nf-block";
  picture(cement, "whole", "divider");
  picture(cement, "broken", "divider-hit");
  car.el.before(block);
  const canvas = add(el, "canvas", "nf-fx");
  canvas.setAttribute("aria-hidden", "true");
  const fx = createFx(canvas), straps = $$(".strap", rack), belt = $(".belt", rack);
  const ride = [0, 1].map(() => ({ y: 0, v: 0 })); // how far each four has hopped off the rack
  car.shell.style.transformOrigin = `${MID[0] * 100}% ${(MID[1] / TALL) * 100}%`;
  const beam = $(".beam", car.shell), shaken = [scene, sign, stage, canvas];

  /* Where things stand on the page. Read once and again when the size changes, so frames never wait for layout. */
  const box = {};
  const measure = () => {
    car.measure();
    box.vw = innerWidth;
    box.carTop = car.el.offsetTop;
    box.floor = box.carTop + car.el.offsetHeight;
    box.signX = sign.offsetLeft;
    box.signY = sign.offsetTop;
    box.size = zero.offsetHeight;
    box.zeroX = zero.offsetLeft;
    box.zeroY = zero.offsetTop;
    box.fours = fours.map((f) => ({ mid: f.offsetLeft + f.offsetWidth / 2, h: f.offsetHeight }));
    box.home = box.vw < 820 ? box.vw * 0.08 : Math.max(box.vw * 0.03, (box.vw - 1500) / 2);
    // Where the car must be at the kick, so that the flight ends near home
    box.crash = clamp(box.home - end.x * car.width, box.home + box.vw * 0.1, Math.max(box.home + box.vw * 0.1, box.vw * (box.vw < 820 ? 0.62 : 0.56) - car.width / 2));
  };
  measure();
  let resized = measure;
  const watcher = new ResizeObserver(() => resized());
  [el, car.el, sign].forEach((n) => watcher.observe(n));

  let time = 0, odo = 0, crashed = false, landed = 0, y = 0, vy = 0, angle = 0, spin = 0, bumped = 0, hitAt = 0, skid = 0, bumpX = 0, blockX = 0;
  let turn = 0, up = 0, cos = 1, sin = 0, launch = [], wheelFrom = null, wheelDown = 0;

  // Writes a style only when it has changed
  const last = new Map();
  const set = (n, key, value) => {
    let seen = last.get(n);
    if (!seen) last.set(n, (seen = {}));
    if (seen[key] === value) return;
    seen[key] = value;
    if (key === "--high") n.style.setProperty(key, value); else n.style[key] = value;
  };

  const home = () => box.home;
  const crashAt = () => box.crash;
  const blockFace = () => crashAt() + car.width * 0.95; // where the nose meets the cement
  const placeBlock = (x) => set(block, "transform", `translate3d(${x}px,0,0)`);
  const floor = () => box.floor;
  const hop = (k) => { vy = -box.size * k; };
  const flash = () => {
    if (!el.classList.contains("lit")) { el.classList.add("lit"); return; }
    beam.getAnimations().forEach((a) => { a.currentTime = 0; a.play(); }); // restarts the flash
  };
  // lean in degrees, lift in car widths (up)
  const carAt = (x, lean, lift) => {
    turn = lean;
    up = lift;
    const a = (lean * Math.PI) / 180;
    cos = Math.cos(a);
    sin = Math.sin(a);
    car.x = x;
    set(car.el, "transform", `translate3d(${x}px,0,0)`);
    set(car.shell, "transform", `translateY(${-lift * car.width}px) rotate(${lean}deg)`);
    set(car.el, "--high", clamp(lift * 2.2, 0, 0.75).toFixed(3));
  };
  // A point of the car photo, on the page
  const spot = (px, py) => {
    const dx = px - MID[0], dy = py - MID[1];
    return [car.x + (MID[0] + dx * cos - dy * sin) * car.width, box.carTop + (MID[1] + dx * sin + dy * cos - up) * car.width];
  };
  const onWreck = ([x, y]) => spot(x, y * TALL);
  const burning = () => ({ bay: ENGINE.map(onWreck), drip: onWreck(LEAK), floor: floor(), w: car.width });
  // Before the flip the wheels hold the car up, so it pivots on whichever end is low
  const liftFor = (lean, air) => {
    const a = (lean * Math.PI) / 180, s = Math.sin(a), c = (0.389 - MID[1]) * Math.cos(a);
    const low = MID[1] + Math.max((0.203 - MID[0]) * s, (0.835 - MID[0]) * s) + c + 0.1;
    return low - 0.489 + air;
  };
  // The camera jumps in on the point of impact
  const punch = (x, py) => {
    const at = shaken.map((n) => `${x - n.offsetLeft}px ${py - n.offsetTop}px`);
    shaken.forEach((n, i) => n.animate(
      [{ scale: 1 }, { scale: 1.11, offset: 0.16 }, { scale: 1.08, offset: 0.55 }, { scale: 1 }].map((f) => ({ ...f, transformOrigin: at[i] })), { duration: 1100, easing: "ease-out" }));
  };
  const shake = (k) => {
    const wide = clamp(box.vw / 1100, 0.35, 1); // smaller screens shake less
    shaken.forEach((n, i) => n.animate(
      [[0, 0], [-14, 9], [13, -10], [-10, 7], [8, -5], [-4, 2], [0, 0]].map(([a, b]) => ({ transform: `translate(${a * k * wide}px,${b * k * wide}px)${i ? "" : ` scale(${1 + 0.035 * k})`}` })), { duration: 380 + 160 * k }));
  };
  const pose = (n, x, py, lean, sx, sy = sx) => set(n, "transform", `translate3d(${x}px,${py}px,0) rotate(${lean}deg) scale(${sx},${sy})`);

  // Where a four stands on the rack, measured from its place in the sign. It leans and jumps with the car.
  const onRoof = (f, i) => {
    const { mid, h } = box.fours[i];
    const [x, py] = spot(ROOF[i], 0.012 - RACK - ride[i].y - (h * SMALL) / 2 / car.width);
    return { x: x - box.signX - mid, y: py - box.signY - h / 2 };
  };
  // The straps run from the rack over each four, and stretch when it hops
  let tied = "";
  const tie = () => {
    const tall = (box.fours[0].h * SMALL * 100) / car.width, wide = tall * 0.707, foot = 1.2 - RACK * 100;
    const now = `${tall} ${ride[0].y} ${ride[1].y}`;
    if (now === tied) return;
    tied = now;
    const mid = ride.map((q, i) => [ROOF[i] * 100, foot - q.y * 100]);
    mid.forEach(([x, py], i) => straps[i].setAttribute("d", `M${x - wide * 0.62} ${foot + 1.5}L${x - wide * 0.02} ${py - tall}H${x + wide * 0.3}L${x + wide * 0.62} ${foot + 1.5}`));
    belt.setAttribute("d", `M6 ${foot + 1.5}L${mid[0][0] - wide * 0.5} ${mid[0][1] - tall * 0.28}L${mid[0][0] + wide * 0.44} ${mid[0][1] - tall * 0.28}L${mid[1][0] - wide * 0.5} ${mid[1][1] - tall * 0.28}L${mid[1][0] + wide * 0.44} ${mid[1][1] - tall * 0.28}L55 ${foot + 1.5}`);
  };
  const breakCar = () => {
    crashed = true;
    el.classList.add("crashed");
    block.classList.add("hit");
    wreck.decode().then(() => el.classList.add("wrecked"), () => {}); // on a slow line the whole car stays until its wreck is here
  };
  /* Throws the parts over the road, or lays them down where they end up */
  const scatter = (settled) => {
    const w = car.width, ground = floor(), phone = box.vw < 820, left = blockFace() - ROLL / 8;
    const road = (near) => ground + Math.min(near * w, 50); // the page ends just below
    PARTS.forEach((p) => {
      const [x, near] = phone ? p.phone || [] : [p.x, p.near], to = [home() + x * w, road(near)];
      if (x === undefined || (p.shade ? to[0] + (p.wide * w) / 2 > box.vw : settled)) return;
      fx.part({ ...p, wide: p.wide * w, w, from: spot(...p.from), to }, settled);
    });
    GLASS.forEach((p) => {
      const [x, near] = phone ? p.phone || [] : [p.x, p.near];
      if (x !== undefined) fx.litter({ ...p, wide: p.wide * w, w, x: home() + x * w, y: road(near) }, settled);
    });
    LUMPS.slice(0, phone ? 1 : 2).forEach((p) => {
      fx.part({ ...p, wide: p.wide * w, w, from: [blockFace() + p.from[0] * w, ground - p.from[1] * w], to: [left + p.x * w, road(p.near + (phone ? 0.1 : 0))] }, settled);
    });
  };

  const tidy = () => {
    watcher.disconnect();
    car.remove();
    hump.remove();
    block.remove();
    canvas.remove();
    el.classList.remove("lit", "crashed", "wrecked");
    [zero, tyre, ...fours].forEach((n) => { n.style.transform = ""; });
    zero.style.visibility = "";
  };

  if (calm) {
    breakCar();
    const rest = () => { measure(); carAt(home(), (end.a * 180) / Math.PI + 360, -end.y - REST); };
    const stand = () => {
      rest();
      placeBlock(blockFace() - ROLL / 8);
      fx.size();
      fx.noParts();
      scatter(true);
      fx.draw();
    };
    stand();
    fx.load(sheet).then(() => fx.draw(), () => {});
    resized = stand;
    const off = onSize(stand);
    return { kick() {}, stop: () => { off(); tidy(); } };
  }

  const start = -car.width - 60;
  const carX = (at) => { // quick at first, so the whole car is in view when it jumps
    const k = clamp(at / HIT);
    return start + (crashAt() - start) * (k + 0.19 * Math.sin(Math.PI * k));
  };
  carAt(start, 0, 0);
  placeBlock(blockFace() + ROLL * HIT);
  bumpX = carX(BUMP) + car.width * 0.86 + ROLL * BUMP; // it reaches the front wheel at BUMP seconds
  tie();
  fours.forEach((f, i) => { const p = onRoof(f, i); pose(f, p.x, p.y, 0, SMALL); });
  set(zero, "visibility", "hidden"); // the zero is the car's own wheel, so it is not there yet
  fx.load(sheet).catch(() => {});
  [wreck, ...$$("img", block)].forEach((n) => n.decode().catch(() => {})); // ready before they are needed

  /* Full speed: the nose is kicked up by the speed breaker, the whole car jumps and lands without slowing */
  function drive(dt, t) {
    const q = time - BUMP, air = q - REAR, down = air - JUMP;
    let lean = Math.sin(t * 19) * 0.3, high = 0;
    if (q >= 0 && q < REAR) lean = -11 * Math.sin((Math.PI / 2) * clamp(q / 0.16));
    else if (air >= 0 && down < 0) {
      const g = air / JUMP;
      lean = -11 + 17 * smooth(g);
      high = 0.92 * g * (1 - g);
    } else if (down >= 0) lean = 6 * Math.exp(-down * 7) * Math.cos(down * 17);
    const x = carX(time);
    car.roll(x - car.x + ROLL * dt);
    car.spin();
    carAt(x, lean, liftFor(lean, high));

    if (bumped === 0 && q >= 0) { bumped = 1; fx.dust(spot(0.85, 0.4)[0], floor(), car.width, 9); shake(0.3); ride.forEach((o, i) => { o.v = 0.45 + i * 0.15; }); }
    if (bumped === 1 && air >= 0) { bumped = 2; fx.dust(spot(0.2, 0.4)[0], floor(), car.width, 10); ride.forEach((o, i) => { o.v = 1.05 - i * 0.12; }); }
    if (bumped === 2 && down >= 0) {
      bumped = 3;
      shake(0.8);
      fx.skid(spot(0.2, 0.4)[0] + car.width * 0.1, floor() - 4, car.width * 0.8, Math.max(3, car.width * 0.012));
      [0.2, 0.83].forEach((px) => { const [sx] = spot(px, 0.4); fx.dust(sx, floor(), car.width, 8); fx.sparks(sx, floor(), car.width, 9, floor()); });
      ride.forEach((o, i) => { o.v = 0.6 + i * 0.15; });
    }
    if (down > 0 && time > skid) { skid = time + 0.06; fx.dust(spot(0.2, 0.4)[0], floor(), car.width, 1, 0.6); }
    ride.forEach((o) => {
      o.v -= 4.6 * dt;
      o.y += o.v * dt;
      if (o.y < 0) { o.y = 0; o.v = o.v < -0.35 ? -o.v * 0.35 : 0; }
    });
    tie();
  }

  function crash() {
    const w = car.width, x = crashAt();
    launch = fours.map((f, i) => ({ ...onRoof(f, i), turn }));
    carAt(x, turn, up);
    blockX = blockFace();
    const nose = spot(...NOSE), wheel = spot(0.835, 0.389);
    breakCar();
    wheelFrom = { x: wheel[0], y: wheel[1], size: w * 0.19 };
    flash();
    shake(1.8);
    const ground = floor();
    fx.boom(...onWreck(ENGINE[2]), w);
    fx.powder(blockX + 0.05 * w, ground - 0.16 * w, w, 22);
    fx.dust(blockX + 0.05 * w, ground, w, 18, 1.4);
    fx.glass(...spot(0.6, 0.12), w, 60, ground, 0.35);
    fx.glass(...spot(0.46, 0.12), w, 34, ground, -0.2);
    fx.sparks(...spot(0.94, 0.33), w, 46, ground);
    fx.burn(burning);
    scatter(false);
    // the block is heavy: it is only pushed back a little, rocks, and drops again
    cement.animate([{ transform: "none" }, { transform: "translate(6%,0) rotate(5deg)", offset: 0.3, easing: "ease-in" }, { transform: "translate(7%,0) rotate(0)", offset: 0.62 }, { transform: "translate(7%,0) rotate(.9deg)", offset: 0.78 }, { transform: "translate(7%,0)" }], { duration: 950, easing: "ease-out" });
    punch(...nose);
  }

  // The car hits the road again
  const slam = (hit) => {
    const [x, py] = spot(hit.px, hit.py), w = car.width, ground = floor(), k = hit.power;
    shake(k);
    fx.sparks(x, Math.min(py, ground), w, Math.round(26 * k), ground);
    fx.dust(x, ground, w, Math.round(12 * k), 1 + k * 0.6);
    if (hitAt === 0) { // where it first comes down: scorched tar, a leak and a skid
      fx.stain("scorch", x, ground - 2, w * 0.6);
      fx.stain("oil", x + w * 0.3, ground + w * 0.012, w * 0.34);
      fx.skid(x + w * 0.25, ground - 6, w * 0.7, Math.max(4, w * 0.018));
    }
  };

  const stopRun = run(el, (dt, t) => {
    if (crashed && time - HIT < SLOW) dt *= 0.25; // the moment of impact, slowed down
    time += dt;
    const size = box.size, after = time - HIT;
    if (!crashed && after >= 0) crash();

    const v = crashed ? ROLL * Math.exp(-after * 8) : ROLL;
    if (v > 1) {
      odo += v * dt;
      layers.forEach((l) => shift(l.el, odo * l.s, TILE));
      shift(lane, odo, 1600);
      if (kerb) shift(kerb, odo, 80);
      bumpX -= v * dt; fx.scroll(v * dt); if (crashed) blockX -= v * dt;
    }
    set(hump, "transform", `translate3d(${bumpX}px,0,0) translateX(-50%)`);
    if (!crashed) blockX = blockFace() + ROLL * Math.max(0, HIT - time); // it stands on the road, so it comes at road speed
    placeBlock(blockX);

    if (!crashed) drive(dt, t);
    else {
      const thrown = after - CRUSH, n = clamp(Math.round(thrown / STEP), 0, flight.frames.length - 1), f = flight.frames[n];
      if (thrown < 0) { // the nose folds up and the back end rises
        const k = after / CRUSH, lean = launch[0].turn * (1 - k) + 3.5 * Math.sin(Math.PI * k);
        carAt(crashAt() + SHOVE * car.width * Math.sin((Math.PI / 2) * k), lean, liftFor(lean, 0));
      } else {
        /* slide the path so that it ends exactly at home */
        const fix = (home() - (crashAt() + end.x * car.width)) * smooth(clamp(thrown / 2.6)) + SHOVE * car.width * (1 - smooth(clamp(thrown / 0.9)));
        carAt(crashAt() + f.x * car.width + fix, (f.a * 180) / Math.PI, -f.y - REST);
      }
      while (hitAt < flight.hits.length && thrown >= flight.hits[hitAt].t) slam(flight.hits[hitAt++]);
    }

    fx.update(dt, crashed ? -v : 0); // the road's speed is the wind
    fx.draw();

    /* the fours: on the roof, then tumbling through the air, then a squash as they land */
    fours.forEach((f, i) => {
      if (!crashed) {
        const p = onRoof(f, i);
        pose(f, p.x, p.y, turn + (i ? 1 : -1) * ride[i].y * 70, SMALL);
        return;
      }
      const g = clamp(after / FLY[i]), p = launch[i], h = box.fours[i].h;
      if (g < 1) {
        const s = SMALL + (1 - SMALL) * g;
        pose(f, p.x * (1 - g), p.y * (1 - g) ** 2 - h * (i ? 1.5 : 1.15) * 4 * g * (1 - g) * 0.55, p.turn * (1 - g) + 360 * (i + 1) * g, s);
        return;
      }
      if (landed === i) { landed++; fx.dust(box.signX + box.fours[i].mid, box.signY + h, h, 10); shake(0.35); }
      /* it bounces once more, tilting, before it stands still */
      const since = after - FLY[i], b = clamp((since - 0.08) / 0.4), late = since - 0.48;
      const q = since < 0.08 ? 0.18 : late > 0 && late < 1.2 ? 0.12 * Math.exp(-late * 6) * Math.cos(late * 18) : 0;
      pose(f, 0, (q * h) / 2 - 0.6 * h * b * (1 - b), (i ? 1 : -1) * 26 * b * (1 - b), 1 + q * 0.6, 1 - q);
    });

    /* the zero: the car's torn-off front wheel flies over, grows, bounces and stands between the fours */
    if (!crashed) return;
    if (vy || y) {
      vy += size * 7 * dt;
      y += vy * dt;
      if (y >= 0) { y = 0; vy = vy > size ? vy * -0.35 : 0; }
    }
    spin *= Math.exp(-dt * 0.9);
    if (spin < 0.001) spin = 0; // too slow to see
    angle += spin * dt;
    const sx = box.signX + box.zeroX + size / 2, sy = box.signY + box.zeroY + size / 2;
    const g = clamp(after / WHEEL), s = lerp(wheelFrom.size / size, 1, smooth(clamp(g * 1.15)));
    let dx = (wheelFrom.x - sx) * (1 - g), dy = (wheelFrom.y - sy) * (1 - g) - size * 1.25 * 4 * g * (1 - g) * 0.7;
    if (g === 1) {
      const since = after - WHEEL, first = 0.5, second = 0.3; // two smaller bounces
      dy = since < first ? -size * 0.3 * 4 * (since / first) * (1 - since / first) : since < first + second ? -size * 0.09 * 4 * ((since - first) / second) * (1 - (since - first) / second) : 0;
      dx = since * 7 >= Math.PI * 4 ? 0 : Math.sin(since * 7) * size * 0.035 * Math.exp(-since * 1.5);
      const down = since < first ? 1 : since < first + second ? 2 : 3;
      if (wheelDown < down) { wheelDown = down; fx.dust(sx, sy + size / 2, size, 14 - down * 3); shake(0.55 / down); }
    }
    set(zero, "visibility", "visible");
    set(zero, "transform", `translate3d(${dx}px,${dy + y}px,0) scale(${s})`);
    set(tyre, "transform", `rotate(${-(1 - g) * 900 + (g === 1 ? (dx / (size / 2)) * 57.3 : 0) + (angle * 180) / Math.PI}deg)`);
  });
  const stopSize = onSize(() => {
    measure();
    fx.size();
    hump.style.visibility = "hidden";
    if (!crashed) return;
    blockX = blockFace() - ROLL / 8;
    fx.noParts();
    scatter(true);
  });

  return {
    kick() {
      if (!wheelDown) return;
      spin = Math.min(spin + 11, 30);
      if (!y) hop(2.1);
      const size = box.size;
      fx.dust(box.signX + box.zeroX + size / 2, box.signY + box.zeroY + size, size, 10);
      flash();
    },
    stop() {
      stopRun();
      stopSize();
      tidy();
    },
  };
}
