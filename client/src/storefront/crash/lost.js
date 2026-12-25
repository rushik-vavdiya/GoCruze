/* The 404 page. The car brings the two fours on its roof rack at full speed, jumps a speed breaker and comes down
   into a cement road divider. It flips, loses its front wheel and lands as a burning wreck. The fours fly into place and the wheel
   becomes the zero. */
import { Car, TILE, calm, carImg, clamp, moveRoad, onSize, run, shift } from "../engine.js";
import { MID, REST, STEP, tumble } from "./body.js";
import { createFx } from "./fx.js";
import { bend, wreckOf } from "./wreck.js";

// A cast cement divider block, seen a little from its end, with the painted warning stripes
const DIVIDER = `<svg viewBox="0 0 100 80">
  <defs><clipPath id="nf-cap"><path d="M30 6H62L66 22H27Z"/></clipPath></defs>
  <path fill="#8f8a83" d="M62 6L84 2L90 18L100 62L100 72L82 80L82 66L66 22Z"/>
  <path fill="#c6c0b6" d="M30 6H62L66 22L82 66V80H2V66L18 56L27 22Z"/>
  <path fill="#dcd7ce" d="M30 6L52 2H84L62 6Z"/>
  <g clip-path="url(#nf-cap)"><path fill="#ffb900" d="M20 0H80V30H20Z"/><path stroke="#1b1c21" stroke-width="7" d="M22 30L44 0M40 30L62 0M58 30L80 0"/></g>
  <path fill="none" stroke="#6f6a63" stroke-width="1.6" d="M18 56H74M2 66H82"/>
  <path class="crack" fill="none" stroke="#3d3a36" stroke-width="2.4" d="M27 30L40 38L35 47L50 55L46 68M40 38L52 34M50 55L63 58"/>
</svg>`;

const $ = (s, r) => r.querySelector(s);
const $$ = (s, r) => [...r.querySelectorAll(s)];
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);

export function lostScene(el) {
  const sign = $(".nf-sign", el), zero = $(".nf-zero", el), tyre = $("svg", zero), fours = $$(".nf-four", el), stage = $(".nf-stage", el);
  const layers = $$(".layer", el).map((n) => ({ el: n, s: +n.dataset.speed }));
  const BUMP = 0.95, REAR = 0.3, JUMP = 0.62; // front wheels meet the speed breaker, back wheels follow, time in the air
  const HIT = BUMP + REAR + JUMP + 0.07; // the nose hits the divider just after the jump comes down
  const FLY = [1.2, 1.5], WHEEL = 1.75, SLOW = 0.16; // seconds the fours and the wheel fly; slow motion after the crash
  const ROOF = [0.2, 0.45], SMALL = 0.4, RACK = 0.034, ROLL = 560, NOSE = [0.88, 0.36]; // fours on the roof; road speed; where the car strikes
  // Where it burns, on the flat photo (parts of its width and height), then bent like the wreck is
  const ENGINE = [[0.66, 0.39], [0.73, 0.4], [0.8, 0.415], [0.87, 0.445]], LEAK = [0.79, 0.74];
  const TALL = 0.4937; // height of the car photo, as a part of its width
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
  const block = add(stage, "i", "nf-block", DIVIDER); // after the car, so the nose goes in behind it
  const canvas = add(el, "canvas", "nf-fx");
  canvas.setAttribute("aria-hidden", "true");
  const fx = createFx(canvas), straps = $$(".strap", rack), belt = $(".belt", rack);
  const ride = [0, 1].map(() => ({ y: 0, v: 0 })); // how far each four has hopped off the rack
  car.shell.style.transformOrigin = `${MID[0] * 100}% ${(MID[1] / TALL) * 100}%`;
  car.measure();

  let time = 0, odo = 0, crashed = false, landed = 0, y = 0, vy = 0, angle = 0, spin = 0, bumped = 0, hitAt = 0, skid = 0, bumpX = 0, blockX = 0;
  let turn = 0, up = 0, launch = [], wheelFrom = null, wheelDown = 0;

  const small = () => innerWidth < 820;
  const home = () => (small() ? innerWidth * 0.08 : Math.max(innerWidth * 0.03, (innerWidth - 1500) / 2));
  // Where the car must be at the kick, so that the flight ends near home
  const crashAt = () => clamp(home() - end.x * car.width, home() + innerWidth * 0.1, Math.max(home() + innerWidth * 0.1, innerWidth * (small() ? 0.62 : 0.56) - car.width / 2));
  const blockFace = () => crashAt() + car.width * 0.95; // where the nose meets the cement
  const placeBlock = (x) => { block.style.transform = `translate3d(${x}px,0,0)`; };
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
  const onWreck = ([u, v]) => {
    const [x, y] = bend(u, v);
    return spot(x, y * TALL);
  };
  const burning = () => ({ bay: ENGINE.map(onWreck), drip: onWreck(LEAK), floor: floor(), w: car.width });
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
    block.remove();
    canvas.remove();
    el.classList.remove("lit", "crashed");
    [zero, tyre, ...fours].forEach((n) => { n.style.transform = ""; });
    zero.style.visibility = "";
  };

  if (calm) {
    breakCar();
    const rest = () => { car.measure(); carAt(home(), (end.a * 180) / Math.PI + 360, -end.y - REST); };
    const stand = () => { rest(); block.classList.add("hit"); placeBlock(blockFace() - ROLL / 8); };
    stand();
    const off = onSize(stand);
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

  function crash() {
    const w = car.width, x = crashAt();
    launch = fours.map((f, i) => ({ ...onRoof(f, i), turn }));
    carAt(x, turn, up);
    blockX = blockFace();
    block.classList.add("hit");
    const nose = spot(...NOSE), wheel = spot(0.835, 0.389);
    breakCar();
    wheelFrom = { x: wheel[0], y: wheel[1], size: w * 0.19 };
    flash();
    shake(1.8);
    const ground = floor();
    fx.boom(...onWreck(ENGINE[1]), w);
    fx.metal(blockX, ground - 0.12 * w, w, 22, ground); // lumps of cement
    fx.dust(blockX + 0.05 * w, ground, w, 18, 1.4);
    fx.glass(...spot(0.53, 0.19), w, 90, ground, -0.5);
    fx.glass(...spot(0.215, 0.16), w, 28, ground, -0.3);
    fx.sparks(...spot(0.9, 0.33), w, 46, ground);
    fx.metal(...spot(0.86, 0.28), w, 20, ground);
    fx.burn(burning);
    fx.part(photo, BONNET, ...spot(0.79, 0.17), w, ground, 0.55, -2.1, 9);
    fx.part(photo, BUMPER, ...spot(0.95, 0.32), w, ground + 0.03 * w, 1.05, -0.9, -11);
    fx.part(photo, MIRROR, ...spot(0.575, 0.28), w, ground + 0.05 * w, -0.9, -1.2, 14);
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
    if (k > 0.6) { fx.glass(x, ground - 0.1 * w, w, 8, ground); fx.metal(x, ground - 0.05 * w, w, 5, ground); }
  };

  const stopRun = run(el, (dt, t) => {
    if (crashed && time - HIT < SLOW) dt *= 0.25; // the moment of impact, slowed down
    time += dt;
    const size = zero.offsetHeight, after = time - HIT;
    if (!crashed && after >= 0) crash();

    const v = crashed ? ROLL * Math.exp(-after * 8) : ROLL;
    if (v > 1) { odo += v * dt; layers.forEach((l) => shift(l.el, odo * l.s, TILE)); moveRoad(el, odo); bumpX -= v * dt; fx.scroll(v * dt); if (crashed) blockX -= v * dt; }
    hump.style.transform = `translate3d(${bumpX}px,0,0) translateX(-50%)`;
    if (!crashed) blockX = blockFace() + ROLL * Math.max(0, HIT - time); // it stands on the road, so it comes at road speed
    placeBlock(blockX);

    if (!crashed) drive(dt, t);
    else {
      const n = Math.min(flight.frames.length - 1, Math.round(after / STEP)), f = flight.frames[n];
      /* slide the path so that it ends exactly at home */
      const fix = (home() - (crashAt() + end.x * car.width)) * smooth(clamp(after / 2.6));
      carAt(crashAt() + f.x * car.width + fix, (f.a * 180) / Math.PI, -f.y - REST);
      while (hitAt < flight.hits.length && after >= flight.hits[hitAt].t) slam(flight.hits[hitAt++]);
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
  const stopSize = onSize(() => { car.measure(); fx.size(); hump.style.visibility = "hidden"; block.style.visibility = "hidden"; });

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
