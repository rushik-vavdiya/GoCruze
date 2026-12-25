/* The 404 page. The car brings the two fours on its roof rack at full speed, jumps a speed breaker,
   and a stunt hero swings in on a grapple line and kicks through the window. The car flips, loses its
   front wheel and lands as a burning wreck. The fours fly into place and the wheel becomes the zero. */
import { Car, TILE, calm, carImg, clamp, moveRoad, onSize, run, shift } from "../engine.js";
import { MID, REST, STEP, tumble } from "./body.js";
import { createFx } from "./fx.js";
import { HAND, HERO_SVG } from "./hero.js";
import { wreckOf } from "./wreck.js";

const $ = (s, r) => r.querySelector(s);
const $$ = (s, r) => [...r.querySelectorAll(s)];
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);

export function lostScene(el) {
  const sign = $(".nf-sign", el), zero = $(".nf-zero", el), tyre = $("svg", zero), fours = $$(".nf-four", el), stage = $(".nf-stage", el);
  const layers = $$(".layer", el).map((n) => ({ el: n, s: +n.dataset.speed }));
  const BUMP = 0.95, REAR = 0.3, JUMP = 0.62; // front wheels meet the speed breaker, back wheels follow, time in the air
  const SHOT = 1.62, CATCH = 1.86, HIT = 2.45; // the line is fired, it catches the roof, the kick lands
  const FLY = [1.2, 1.5], WHEEL = 1.75, SLOW = 0.16; // seconds the fours and the wheel fly; slow motion after the kick
  const ROOF = [0.2, 0.45], SMALL = 0.4, RACK = 0.034, ROLL = 560, KICK = [0.53, 0.19]; // fours on the roof; road speed; the window that is kicked
  const car = new Car("thar", stage, true), flight = tumble(), end = flight.end;
  car.el.style.width = `calc(var(--w) * ${car.c.size})`;
  const photo = new Image(); // parts that tear off are cut out of it
  photo.src = carImg("thar");
  const BONNET = [[0.64, 0.315], [0.78, 0.33], [0.9, 0.375], [0.936, 0.43], [0.92, 0.455], [0.76, 0.41], [0.64, 0.4]];
  const BUMPER = [[0.9, 0.6], [0.985, 0.56], [1, 0.73], [0.95, 0.75]];
  const MIRROR = [[0.552, 0.23], [0.592, 0.22], [0.605, 0.34], [0.556, 0.345]];

  const add = (parent, tag, className, html = "") => {
    const n = document.createElement(tag);
    n.className = className;
    n.innerHTML = html;
    parent.append(n);
    return n;
  };
  const wreck = wreckOf("thar"), hazard = add(car.shell, "i", "nf-hazard");
  wreck.className = "nf-wreck";
  const rack = add(car.shell, "div", "nf-rack", `<svg viewBox="0 0 100 49.4"><path class="rack" d="M6 -1.9H55M6 -.1H55"/><path class="post" d="M9 1.6V-3M22 1V-3M36 1V-3M52 1.6V-3"/><path class="strap"/><path class="strap"/><path class="belt"/><circle class="lamp" cx="55.5" cy="-3" r="1.2"/></svg>`);
  car.shell.prepend(wreck);
  const hump = document.createElement("i");
  hump.className = "nf-hump";
  car.el.before(hump);
  const canvas = add(el, "canvas", "nf-fx"), hero = add(el, "div", "nf-hero", HERO_SVG);
  canvas.setAttribute("aria-hidden", "true");
  hero.setAttribute("aria-hidden", "true");
  const fx = createFx(canvas), straps = $$(".strap", rack), belt = $(".belt", rack);
  const ride = [0, 1].map(() => ({ y: 0, v: 0 })); // how far each four has hopped off the rack
  car.shell.style.transformOrigin = `${MID[0] * 100}% ${(MID[1] / 0.4937) * 100}%`;
  car.measure();

  let time = 0, odo = 0, crashed = false, landed = 0, y = 0, vy = 0, angle = 0, spin = 0, bumped = 0, hitAt = 0, skid = 0, bumpX = 0;
  let turn = 0, up = 0, launch = [], wheelFrom = null, wheelDown = 0;

  const small = () => innerWidth < 820;
  const home = () => (small() ? innerWidth * 0.08 : Math.max(innerWidth * 0.03, (innerWidth - 1500) / 2));
  // Where the car must be at the kick, so that the flight ends near home
  const crashAt = () => clamp(home() - end.x * car.width, home() + innerWidth * 0.1, Math.max(home() + innerWidth * 0.1, innerWidth * (small() ? 0.62 : 0.56) - car.width / 2));
  const middle = (n) => n.offsetLeft + n.offsetWidth / 2;
  const floor = () => car.el.offsetTop + car.el.offsetHeight;
  const hop = (k) => { vy = -zero.offsetHeight * k; };
  const flash = () => {
    el.classList.remove("lit");
    void el.offsetWidth; // restarts the flash
    el.classList.add("lit");
  };
  // lean in degrees, lift in car widths (up)
  const carAt = (x, lean, lift) => {
    turn = lean;
    up = lift;
    car.x = x;
    car.el.style.transform = `translate3d(${x}px,0,0)`;
    car.shell.style.transform = `translateY(${-lift * car.width}px) rotate(${lean}deg)`;
    car.el.style.setProperty("--high", clamp(lift * 2.2, 0, 0.75).toFixed(3));
  };
  // A point of the car photo, on the page
  const spot = (px, py) => {
    const a = (turn * Math.PI) / 180, dx = px - MID[0], dy = py - MID[1];
    return [car.x + (MID[0] + dx * Math.cos(a) - dy * Math.sin(a)) * car.width, car.el.offsetTop + (MID[1] + dx * Math.sin(a) + dy * Math.cos(a) - up) * car.width];
  };
  // Before the flip the wheels hold the car up, so it pivots on whichever end is low
  const liftFor = (lean, air) => {
    const a = (lean * Math.PI) / 180;
    const low = Math.max(...[0.203, 0.835].map((px) => MID[1] + (px - MID[0]) * Math.sin(a) + (0.389 - MID[1]) * Math.cos(a) + 0.1));
    return low - 0.489 + air;
  };
  // The camera jumps in on the point of impact
  const punch = (x, py) => [$(".scene", el), sign, stage, canvas].forEach((n) => n.animate(
    [{ scale: 1 }, { scale: 1.11, offset: 0.16 }, { scale: 1.08, offset: 0.55 }, { scale: 1 }].map((f) => ({ ...f, transformOrigin: `${x - n.offsetLeft}px ${py - n.offsetTop}px` })), { duration: 1100, easing: "ease-out" }));
  const shake = (k) => {
    const wide = clamp(innerWidth / 1100, 0.35, 1); // smaller screens shake less
    [$(".scene", el), sign, stage, canvas].forEach((n, i) => n.animate(
      [[0, 0], [-14, 9], [13, -10], [-10, 7], [8, -5], [-4, 2], [0, 0]].map(([a, b]) => ({ transform: `translate(${a * k * wide}px,${b * k * wide}px)${i ? "" : ` scale(${1 + 0.035 * k})`}` })), { duration: 380 + 160 * k }));
  };
  const pose = (n, x, py, lean, sx, sy = sx) => { n.style.transform = `translate3d(${x}px,${py}px,0) rotate(${lean}deg) scale(${sx},${sy})`; };

  // Where a four stands on the rack, measured from its place in the sign. It leans and jumps with the car.
  const onRoof = (f, i) => {
    const [x, py] = spot(ROOF[i], 0.012 - RACK - ride[i].y - (f.offsetHeight * SMALL) / 2 / car.width);
    return { x: x - sign.offsetLeft - middle(f), y: py - sign.offsetTop - f.offsetHeight / 2 };
  };
  // The straps run from the rack over each four, and stretch when it hops
  const tie = () => {
    const tall = (fours[0].offsetHeight * SMALL * 100) / car.width, wide = tall * 0.707, foot = 1.2 - RACK * 100;
    const mid = ride.map((q, i) => [ROOF[i] * 100, foot - q.y * 100]);
    mid.forEach(([x, py], i) => straps[i].setAttribute("d", `M${x - wide * 0.62} ${foot + 1.5}L${x - wide * 0.02} ${py - tall}H${x + wide * 0.3}L${x + wide * 0.62} ${foot + 1.5}`));
    belt.setAttribute("d", `M6 ${foot + 1.5}L${mid[0][0] - wide * 0.5} ${mid[0][1] - tall * 0.28}L${mid[0][0] + wide * 0.44} ${mid[0][1] - tall * 0.28}L${mid[1][0] - wide * 0.5} ${mid[1][1] - tall * 0.28}L${mid[1][0] + wide * 0.44} ${mid[1][1] - tall * 0.28}L55 ${foot + 1.5}`);
  };
  const breakCar = () => { crashed = true; el.classList.add("crashed"); };

  const tidy = () => {
    car.remove();
    hump.remove();
    canvas.remove();
    hero.remove();
    el.classList.remove("lit", "crashed");
    [zero, tyre, ...fours].forEach((n) => { n.style.transform = ""; });
    zero.style.visibility = "";
  };

  if (calm) {
    breakCar();
    const rest = () => { car.measure(); carAt(home(), (end.a * 180) / Math.PI + 360, -end.y - REST); };
    rest();
    const off = onSize(rest);
    return { kick() {}, stop: () => { off(); tidy(); } };
  }

  const start = -car.width - 60;
  const carX = (at) => { // quick at first, so the whole car is in view when it jumps
    const k = clamp(at / HIT);
    return start + (crashAt() - start) * (k + 0.19 * Math.sin(Math.PI * k));
  };
  carAt(start, 0, 0);
  bumpX = carX(BUMP) + car.width * 0.86 + ROLL * BUMP; // it reaches the front wheel at BUMP seconds
  tie();
  fours.forEach((f, i) => { const p = onRoof(f, i); pose(f, p.x, p.y, 0, SMALL); });
  zero.style.visibility = "hidden"; // the zero is the car's own wheel, so it is not there yet
  hero.style.visibility = "hidden";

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

  /* The hero and the line. The line is fired at the roof, then he pulls himself in along it, faster and faster. */
  function swing() {
    if (time < SHOT) return;
    const w = car.width, after = time - HIT;
    if (after > 0.9) { hero.style.visibility = "hidden"; return; }
    const wide = w * 0.68, k = wide / 220, anchor = [innerWidth * (small() ? 0.98 : 0.9), -20];
    const [kx, ky] = crashed ? wheelFrom.kick : spot(...KICK);
    const from = [innerWidth * (small() ? 0.9 : 0.93), Math.max(70, ky - w * 1.15)];
    let px, py, lean;
    // His front boot is 100 drawing units ahead of his middle
    if (after < 0) {
      const g = clamp((time - CATCH) / (HIT - CATCH)) ** 1.8;
      px = lerp(from[0] + (1 - clamp((time - SHOT) / (CATCH - SHOT))) * wide, kx + 92 * k, g);
      py = lerp(from[1], ky - 36 * k, g) + Math.sin(Math.PI * g) * w * 0.12;
      lean = lerp(-8, -Math.atan2(ky - from[1], from[0] - kx) * (180 / Math.PI), clamp(g * 3));
    } else { // kicks off and swings back up, turning over
      const g = clamp(after / 0.85);
      px = kx + 92 * k + g * w * 0.55;
      py = ky - 36 * k - w * (1.9 * g - 0.55 * g * g);
      lean = -20 + 330 * smooth(g);
    }
    hero.style.visibility = "visible";
    hero.style.width = `${wide}px`;
    hero.style.transform = `translate3d(${px}px,${py}px,0) translate(-50%,-50%) rotate(${lean}deg)`;

    /* the line: to the car until the kick, then up to where he swings from */
    const a = (lean * Math.PI) / 180, hx = px + (HAND[0] * Math.cos(a) - HAND[1] * Math.sin(a)) * k, hy = py + (HAND[0] * Math.sin(a) + HAND[1] * Math.cos(a)) * k;
    const out = after < 0 ? clamp((time - SHOT) / (CATCH - SHOT)) : 1;
    const to = after < 0 ? [lerp(hx, kx, out), lerp(hy, ky, out)] : anchor;
    const g = canvas.getContext("2d"), sag = (1 - clamp((time - CATCH) / 0.2)) * w * 0.07;
    g.save();
    g.lineCap = "round";
    for (const [color, thick] of [["#16171b", 4.5], ["#e9edf2", 1.8]]) {
      g.strokeStyle = color;
      g.lineWidth = thick;
      g.beginPath();
      g.moveTo(hx, hy);
      g.quadraticCurveTo((hx + to[0]) / 2, (hy + to[1]) / 2 + sag, to[0], to[1]);
      g.stroke();
    }
    g.fillStyle = "#16171b";
    g.beginPath();
    g.arc(to[0], to[1], 6, 0, 7);
    g.fill();
    g.restore();
  }

  function crash() {
    const w = car.width, x = crashAt();
    launch = fours.map((f, i) => ({ ...onRoof(f, i), turn }));
    carAt(x, turn, up);
    const kick = spot(...KICK), wheel = spot(0.835, 0.389);
    breakCar();
    wheelFrom = { x: wheel[0], y: wheel[1], size: w * 0.19, kick };
    flash();
    shake(1.8);
    const ground = floor();
    fx.boom(kick[0], kick[1], w);
    fx.glass(kick[0], kick[1], w, 90, ground, -0.5);
    fx.glass(...spot(0.215, 0.16), w, 28, ground, -0.3);
    fx.sparks(...spot(0.9, 0.33), w, 46, ground);
    fx.metal(...spot(0.86, 0.28), w, 20, ground);
    fx.burn(() => [...spot(0.74, 0.34), car.width]);
    fx.part(photo, BONNET, ...spot(0.79, 0.37), w, ground, 0.55, -2.1, 9);
    fx.part(photo, BUMPER, ...spot(0.95, 0.66), w, ground + 0.03 * w, 1.05, -0.9, -11);
    fx.part(photo, MIRROR, ...spot(0.575, 0.28), w, ground + 0.05 * w, -0.9, -1.2, 14);
    punch(...kick);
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
    if (k > 0.6) { fx.glass(x, ground - 0.1 * w, w, 8, ground); fx.metal(x, ground - 0.05 * w, w, 5, ground); }
  };

  const stopRun = run(el, (dt, t) => {
    if (crashed && time - HIT < SLOW) dt *= 0.25; // the moment of the kick, slowed down
    time += dt;
    const size = zero.offsetHeight, after = time - HIT;
    if (!crashed && after >= 0) crash();

    const v = crashed ? ROLL * Math.exp(-after * 8) : ROLL;
    if (v > 1) { odo += v * dt; layers.forEach((l) => shift(l.el, odo * l.s, TILE)); moveRoad(el, odo); bumpX -= v * dt; fx.scroll(v * dt); }
    hump.style.transform = `translate3d(${bumpX}px,0,0) translateX(-50%)`;

    if (!crashed) drive(dt, t);
    else {
      const n = Math.min(flight.frames.length - 1, Math.round(after / STEP)), f = flight.frames[n];
      /* slide the path so that it ends exactly at home */
      const fix = (home() - (crashAt() + end.x * car.width)) * smooth(clamp(after / 2.6));
      carAt(crashAt() + f.x * car.width + fix, (f.a * 180) / Math.PI, -f.y - REST);
      while (hitAt < flight.hits.length && after >= flight.hits[hitAt].t) slam(flight.hits[hitAt++]);
    }

    fx.update(dt);
    fx.draw();
    swing();

    /* the fours: on the roof, then tumbling through the air, then a squash as they land */
    fours.forEach((f, i) => {
      if (!crashed) {
        const p = onRoof(f, i);
        pose(f, p.x, p.y, turn + (i ? 1 : -1) * ride[i].y * 70, SMALL);
        return;
      }
      const g = clamp(after / FLY[i]), p = launch[i], h = f.offsetHeight;
      if (g < 1) {
        const s = SMALL + (1 - SMALL) * g;
        pose(f, p.x * (1 - g), p.y * (1 - g) ** 2 - h * (i ? 1.5 : 1.15) * 4 * g * (1 - g) * 0.55, p.turn * (1 - g) + 360 * (i + 1) * g, s);
        return;
      }
      if (landed === i) { landed++; fx.dust(sign.offsetLeft + middle(f), sign.offsetTop + h, h, 10); shake(0.35); }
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
    angle += spin * dt;
    const slot = [sign.offsetLeft + zero.offsetLeft + size / 2, sign.offsetTop + zero.offsetTop + size / 2];
    const g = clamp(after / WHEEL), s = lerp(wheelFrom.size / size, 1, smooth(clamp(g * 1.15)));
    let dx = (wheelFrom.x - slot[0]) * (1 - g), dy = (wheelFrom.y - slot[1]) * (1 - g) - size * 1.25 * 4 * g * (1 - g) * 0.7;
    if (g === 1) {
      const since = after - WHEEL, first = 0.5, second = 0.3; // two smaller bounces
      dy = since < first ? -size * 0.3 * 4 * (since / first) * (1 - since / first) : since < first + second ? -size * 0.09 * 4 * ((since - first) / second) * (1 - (since - first) / second) : 0;
      dx = Math.sin(Math.min(since * 7, Math.PI * 4)) * size * 0.035 * Math.exp(-since * 1.5);
      const down = since < first ? 1 : since < first + second ? 2 : 3;
      if (wheelDown < down) { wheelDown = down; fx.dust(slot[0], slot[1] + size / 2, size, 14 - down * 3); shake(0.55 / down); }
    }
    zero.style.visibility = "visible";
    zero.style.transform = `translate3d(${dx}px,${dy + y}px,0) scale(${s})`;
    tyre.style.transform = `rotate(${-(1 - g) * 900 + (g === 1 ? (dx / (size / 2)) * 57.3 : 0) + (angle * 180) / Math.PI}deg)`;
  });
  const stopSize = onSize(() => { car.measure(); fx.size(); hump.style.visibility = "hidden"; });

  return {
    kick() {
      if (!wheelDown) return;
      spin = Math.min(spin + 11, 30);
      if (!y) hop(2.1);
      const size = zero.offsetHeight;
      fx.dust(sign.offsetLeft + zero.offsetLeft + size / 2, sign.offsetTop + zero.offsetTop + size, size, 10);
      flash();
    },
    stop() {
      stopRun();
      stopSize();
      tidy();
    },
  };
}
