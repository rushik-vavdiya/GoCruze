// What moves in each scene. Every function sets a scene up on real elements and returns { stop, ...actions }.
// stop() removes the cars, listeners and timers it added, so leaving a page leaves nothing running.
import { Car, TILE, calm, carImg, carMid, carReady, clamp, ease, isSeen, moveRoad, onSize, put, run, shift, toward, view, warmCar, whenNear } from "./engine.js";
import { photo as photoUrl, screenSize } from "./photos.js";

const $ = (s, r) => r.querySelector(s);
const $$ = (s, r) => [...r.querySelectorAll(s)];
const later = () => {
  const list = [];
  return { add: (...f) => list.push(...f), stop: () => list.splice(0).forEach((f) => f()) };
};
const layersOf = (root) => $$(".layer", root).map((el) => ({ el, s: +el.dataset.speed }));
// The right edge a parked car lines up with: the 1500px column, or the middle on phones
const parkAt = (car, extra = 0) => {
  const vw = view.w;
  return vw < 820 ? (vw - car.width) / 2 : vw - Math.max(vw * 0.03, (vw - 1500) / 2) - car.width - extra;
};
const driveOff = (cars, dt, push, speed = 0, edge = 80) => cars.filter((c) => {
  c.v += push * dt;
  c.roll((speed + c.v) * dt);
  c.place(c.x + c.v * dt, 0, -1);
  if (c.x > view.w + edge) { c.remove(); return false; }
  return true;
});

/* ---------- Home: the driving stage ---------- */
export function heroScene(hero, onIdle) {
  const bin = later(), stage = $(".stage", hero), headline = $("h1", hero), kmh = $(".speed b", hero), layers = layersOf(hero);
  let alive = true, wanted = null, current, leaving = [], odo = 0, speed = calm ? 0 : 340, pressed = false, touched = false, homeX = 0, lastWd = 0, lastK = -1;

  function size() {
    const vw = view.w, base = vw < 820 ? vw * (vw < 600 ? 0.86 : 0.7) : Math.min(vw * 0.49, hero.offsetHeight * 0.92, 880);
    [current, ...leaving].filter(Boolean).forEach((c) => { c.el.style.setProperty("--w", base * c.c.size + "px"); c.measure(); });
    if (current) { homeX = parkAt(current); if (calm) current.place(homeX); }
  }
  /* a new car waits until its photos are here, so it never drives in half drawn */
  function choose(key) {
    wanted = key;
    if (!current || calm || carReady(key)) { drive(key); return; }
    warmCar(key).then(() => { if (alive && wanted === key) drive(key); });
  }
  function drive(key) {
    if (current?.key === key) return;
    const first = !current;
    if (current) { current.v = 200; leaving.push(current); }
    current = new Car(key, stage, key === "bmw");
    size();
    current.place(calm ? homeX : -current.width - (first ? 60 : 200));
    if (calm) { leaving.forEach((c) => c.remove()); leaving = []; }
  }
  bin.add(run(hero, (dt, t) => {
    if (!current) return;
    const target = pressed ? 1900 : calm ? 0 : 340, before = speed;
    speed += (target - speed) * (1 - Math.exp(-dt * (pressed ? 1.1 : 1.8)));
    const accel = (speed - before) / dt;
    odo += speed * dt;
    layers.forEach((l) => shift(l.el, odo * l.s, TILE));
    moveRoad(hero, odo);
    const push = clamp((speed - 340) / 1560), goal = homeX + push * Math.min(60, view.w * 0.03);
    const gap = goal - current.x, own = gap * (1 - Math.exp(-dt * 2.6));
    current.roll(speed * dt + own);
    const bob = calm ? 0 : Math.sin(t * 9) * (0.5 + push * 1.1) + Math.sin(t * 5.3) * 0.5;
    current.place(current.x + own, bob, clamp(-accel / 1500, -1.1, 1.1) + (gap > 40 ? clamp(gap / 900, 0, 0.8) : 0));
    leaving = driveOff(leaving, dt, 2600, speed);
    /* the headline stretches with speed */
    const small = view.w < 820, wd = Math.round(((small ? 75 : 85) + push * (small ? 10 : 18)) * 2) / 2;
    if (wd !== lastWd) headline.style.setProperty("--wd", (lastWd = wd));
    const k = Math.round((speed / 1900) * 118);
    if (k !== lastK) kmh.textContent = lastK = k;
  }), onSize(size));
  document.fonts?.ready.then(() => alive && size());
  /* the stage changes car by itself until the visitor takes over */
  const timer = calm ? 0 : setInterval(() => {
    if (!touched && !document.hidden && isSeen(hero) && view.y <= view.h * 0.5) onIdle();
  }, 9000);
  bin.add(() => { alive = false; clearInterval(timer); [current, ...leaving].forEach((c) => c?.remove()); });
  return { choose, warm: warmCar, touch: () => { touched = true; }, press: (on) => { pressed = on; touched = touched || on; }, stop: bin.stop };
}

/* ---------- Home: three steps, driven by the scroll ---------- */
export function tripScene(trip) {
  const bin = later(), worlds = $$(".worlds i", trip), steps = $$("#steps li", trip), fill = $(".route i", trip);
  const car = new Car("fortuner", $(".trip-car", trip), false, trip);
  let tp = 0, on = 0;
  bin.add(run(trip, (dt, t, r) => {
    const goal = calm ? 0.5 : clamp(-r.top / (r.height - view.h));
    const step = toward(goal - tp, calm ? 1 : ease(7), 1e-5);
    tp += step;
    const vw = view.w, edge = Math.max(vw * 0.03, (vw - 1500) / 2), way = vw - edge * 2 - car.width, d = step * (way + 5200);
    moveRoad(trip, tp * 5200);
    car.roll(d);
    car.place(edge + way * tp, Math.abs(d) > 0.5 ? Math.sin(t * 11) * 0.9 : 0, clamp(-d / 60, -0.9, 0.9));
    put(fill, "transform", `scaleX(${tp.toFixed(4)})`);
    worlds.forEach((w, i) => {
      const o = i ? clamp((tp - (i / 3 - 0.06)) / 0.12) : 1;
      put(w, "opacity", o);
      /* a photo that is still fully clear needs no drawing */
      put(w, "visibility", o === 0 ? "hidden" : "");
      if (o === 0) return;
      put(w, "transform", `translate3d(${Math.round(((i + 0.5) / 3 - tp) * 0.189 * vw * devicePixelRatio) / devicePixelRatio}px,0,0)`); // whole pixels keep the photo crisp
    });
    const n = Math.min(2, Math.floor(tp * 3));
    if (n !== on) { steps.forEach((s, i) => s.classList.toggle("on", i === n)); on = n; }
  }, true), onSize(() => car.measure()), () => car.remove());
  return { stop: bin.stop };
}

/* ---------- Home: the view through the windscreen ---------- */
export function cabinScene(root, onIdle) {
  const bin = later(), cab = $(".cab", root), views = $(".views", root), wiper = $(".wiper", root);
  let shown = null, lean = 0, leanTo = 0, auto = true, ready = false, held = null;
  const width = Math.min(screenSize.w, 1500) * (innerWidth <= 820 ? 2.05 : 1) * 1.25 * (devicePixelRatio || 1);
  const url = (photo) => photoUrl(photo, "?v=2", width);
  function look(photo, hz, vx) {
    if (!ready) { held = [photo, hz, vx]; return; }
    if (shown === photo) return;
    const first = shown === null, v = document.createElement("div"), im = new Image();
    shown = photo;
    v.className = "view";
    v.style.setProperty("--hz", hz);
    v.style.setProperty("--vx", vx);
    im.alt = "";
    im.decoding = "async";
    im.src = url(photo);
    v.append(im);
    /* the drive rolls on to the next road by itself until the visitor picks one */
    im.addEventListener("animationend", () => { if (auto && shown === photo) onIdle(); });
    const show = () => {
      if (shown !== photo) return;
      views.append(v);
      if (first || calm) { [...views.children].slice(0, -1).forEach((x) => x.remove()); return; }
      v.classList.add("in");
      wiper.classList.remove("go"); void wiper.offsetWidth; wiper.classList.add("go");
      v.addEventListener("animationend", (e) => { if (e.target === v) { v.classList.remove("in"); while (views.firstChild && views.firstChild !== v) views.firstChild.remove(); } });
    };
    im.decode().then(show, show);
  }
  const move = (e) => { leanTo = (e.clientX / view.w - 0.5) * -1; };
  root.addEventListener("pointermove", move);
  bin.add(whenNear(root, () => { ready = true; if (held) look(...held); held = null; }));
  bin.add(run(root, (dt, t) => {
    if (calm) return;
    lean += toward(leanTo - lean, ease(3), 1e-4);
    /* the cabin rides the road; the world outside shifts the other way */
    put(cab, "transform", `scale(1.025) translate(${lean * 8}px,${Math.sin(t * 7) * 0.7 + Math.sin(t * 2.3) * 1.3}px) rotate(${Math.sin(t * 1.1) * 0.06}deg)`);
    put(views, "transform", `translateX(${lean * -26}px) scale(1.04)`);
  }), () => { root.removeEventListener("pointermove", move); shown = null; views.replaceChildren(); });
  const warm = (photo) => { const im = new Image(); im.decoding = "async"; im.src = url(photo); im.decode().catch(() => {}); };
  return { look, warm, pick: () => { auto = false; }, stop: bin.stop };
}

/* ---------- Home: self drive or driver, turn the wheel ---------- */
export function splitScene(split) {
  const bin = later(), range = $("input", split), wheel = $("svg", split), left = $(".cap-l", split), right = $(".cap-r", split);
  let sx = 50, goal = 50, held = false, greeted = false;
  const timers = [];
  let box = null;
  const set = (v) => {
    sx = v;
    split.style.setProperty("--x", v + "%");
    put(wheel, "transform", `rotate(${(v - 50) * 3.4}deg)`);
    put(left, "opacity", clamp((v - 22) / 16));
    put(right, "opacity", clamp((78 - v) / 16));
  };
  const dragTo = (e) => { goal = clamp(((e.clientX - box.left) / box.width) * 100, 25, 92); range.value = goal; };
  const on = (el, type, f) => { el.addEventListener(type, f); bin.add(() => el.removeEventListener(type, f)); };
  on(split, "pointerdown", (e) => { held = greeted = true; box = split.getBoundingClientRect(); split.setPointerCapture(e.pointerId); dragTo(e); });
  on(split, "pointermove", (e) => held && dragTo(e));
  ["pointerup", "pointercancel"].forEach((n) => on(split, n, () => { held = false; }));
  on(range, "input", () => { greeted = true; goal = +range.value; });
  bin.add(run(split, (dt, t, r) => {
    if (!greeted && !calm) {
      if (r.top < view.h * 0.55 && r.bottom > 0) {
        greeted = true;
        goal = 74;
        timers.push(setTimeout(() => { if (!held && goal === 74) goal = 28; }, 900), setTimeout(() => { if (!held && goal === 28) goal = 50; }, 1900));
      }
    }
    if (Math.abs(goal - sx) > 0.05) set(calm ? goal : sx + (goal - sx) * ease(held ? 24 : 5));
  }, true), () => timers.forEach(clearTimeout));
  return { stop: bin.stop };
}

/* ---------- Home: one car, two prices ---------- */
export function compareScene(stage) {
  const bin = later();
  let pair = [], ready = false, held = null;
  const mid = (c) => (stage.clientWidth - c.width) / 2;
  function show(key) {
    if (!ready) { held = key; return; }
    if (pair.at(-1)?.key === key) return;
    const first = !pair.length, car = new Car(key, stage);
    pair.forEach((p) => { p.goal = stage.clientWidth + 60; });
    car.goal = mid(car);
    car.place(first ? car.goal : -car.width - 40);
    pair.push(car);
    if (calm) { pair.slice(0, -1).forEach((p) => p.remove()); pair = [car]; car.place(car.goal); }
  }
  bin.add(whenNear(stage, () => { ready = true; if (held) show(held); held = null; }));
  bin.add(run(stage, () => {
    if (calm) return;
    pair = pair.filter((p, i) => {
      if (i < pair.length - 1 && p.x > p.goal - 30) { p.remove(); return false; }
      const step = (p.goal - p.x) * ease(4);
      if (Math.abs(step) > 0.02) { p.roll(step); p.place(p.x + step, 0, clamp(-step / 26, -0.9, 0.9)); }
      return true;
    });
  }), onSize(() => {
    pair.forEach((p) => p.measure());
    const p = pair.at(-1);
    if (p) { p.goal = mid(p); if (calm) p.place(p.goal); }
  }), () => pair.forEach((p) => p.remove()));
  return { show, stop: bin.stop };
}

/* ---------- Home: each pickup point brings in a car ---------- */
export function pointsScene(root) {
  const bin = later(), stage = $(".points-stage", root);
  let want = null, car = null, old = [];
  function arrive(key) {
    if (car?.key === key) return;
    if (car) { car.v = 250; old.push(car); }
    car = new Car(key, stage, true);
    car.el.style.width = `calc(var(--w) * ${car.c.size})`;
    car.measure();
    car.place(calm ? 1e4 : -car.width * 1.2);
    if (calm) { old.forEach((c) => c.remove()); old = []; }
  }
  bin.add(run(root, (dt) => {
    if (want && want !== car?.key) arrive(want);
    if (!car) return;
    const vw = view.w, gap = parkAt(car, vw < 820 ? 0 : 40) - car.x, move = calm ? gap : toward(gap, 1 - Math.exp(-dt * 2.1));
    car.roll(move);
    car.place(car.x + move, 0, gap > 2 && gap < 320 ? Math.sin((gap / 320) * Math.PI) * 0.8 : -clamp(gap / vw, 0, 1) * 0.3);
    old = driveOff(old, dt, 2400, 0, 60);
  }), onSize(() => car?.measure()), () => [car, ...old].forEach((c) => c?.remove()));
  bin.add(whenNear(root, () => { if (want) warmCar(want); }));
  return { arrive: (key) => { want = key; if (root.classList.contains("soon")) warmCar(key); }, stop: bin.stop };
}

/* ---------- The wedding convoy pulls up ---------- */
export function convoyScene(stage) {
  const bin = later(), street = $(".parade-line", stage), palace = $(".palace", stage), GAP = 34;
  let want = null, now = "", line = [], gone = [], pause = 0, pan = 0, spare = [];
  /* cars that left the street are kept and used again, which is quicker than building new ones */
  const park = (c) => { c.remove(); spare.push(c); };
  const take = (k) => {
    const i = spare.findIndex((c) => c.key === k);
    if (i >= 0) {
      const [c] = spare.splice(i, 1);
      c.away = false; c.fast = 0; c.dist = 0; c.angle = 0; c.wait = 0;
      put(c.stop, "opacity", "");
      street.append(c.el);
      c.measure();
      return c;
    }
    const c = new Car(k, street);
    c.el.style.setProperty("--k", c.c.long);
    c.el.style.setProperty("--by", c.c.by);
    c.measure();
    for (const n of ["head-glow", "brake"]) { const l = document.createElement("i"); l.className = n; c.shell.append(l); c.stop = l; }
    return c;
  };
  /* cars wholly outside the street are not drawn */
  const draw = (c, x, bob, pitch) => {
    const out = x + c.width * 1.1 < 0 || x - c.width * 0.1 > view.w;
    put(c.el, "visibility", out ? "hidden" : "");
    if (out) { c.x = x; c.bob = bob || 0; return; }
    c.place(x, bob, pitch);
  };
  function lineUp(lag) {
    let x = view.w - Math.max(24, view.w * 0.035);
    line.forEach((c, i) => { x -= c.width; c.goal = x; if (lag) c.wait = i * lag; x -= GAP; });
  }
  function summon(keys) {
    now = keys.join();
    line.forEach((c, n) => { c.goal = view.w + 900; c.wait = n * 0.06; });
    gone.push(...line);
    /* cars still waiting out of sight simply leave; the visible ones drive off first */
    gone = gone.filter((c) => { c.away = true; if (c.x + c.width > 0) return true; park(c); return false; });
    const tail = Math.min(0, ...gone.map((c) => c.x));
    line = keys.map((k) => { const c = take(k); c.v = 0; return c; });
    lineUp(0.13);
    let x = tail - 80;
    line.forEach((c) => { x -= c.width; c.wait += calm ? 0 : 0.55; draw(c, calm ? c.goal : x); x -= GAP; });
    if (calm) { gone.forEach(park); gone = []; }
    pause = 5.5;
  }
  bin.add(run(stage, (dt, t) => {
    if (want && want.join() !== now) summon(want);
    if (calm || !line.length) return;
    /* when the convoy is longer than the street, it moves up one car at a time */
    if ((pause -= dt) < 0) {
      pause = 4.2;
      if (line.at(-1).goal < 0) {
        const lead = line.shift();
        lead.goal = view.w + 260; lead.wait = 0;
        gone.push(lead);
        lineUp(0.13);
        line.forEach((c) => { c.wait += 0.15; });
      }
    }
    const drive = (c) => {
      if (c.wait > 0) { c.wait -= dt; return; }
      const acc = clamp((c.goal - c.x) * 5 - c.v * 4.3, -1500, 900);
      c.v += acc * dt;
      const step = c.v * dt;
      if (Math.abs(step) < 0.01 && Math.abs(c.goal - c.x) < 0.5) { put(c.stop, "opacity", 0.55); return; }
      c.roll(step);
      draw(c, c.x + step, Math.sin(t * 11 + c.width) * Math.min(1, c.v / 300), clamp(-acc / 900, -0.9, 0.9));
      put(c.stop, "opacity", acc < -40 ? 1 : 0);
    };
    line.forEach(drive);
    gone.forEach(drive);
    gone = gone.filter((c) => {
      if (c.x < view.w + 20) return true;
      if (c.away) park(c);
      else {
        const end = line.at(-1);
        c.v = 0;
        draw(c, Math.min(end.x, end.goal, 0) - c.width - GAP);
        line.push(c);
        c.goal = end.goal - c.width - GAP;
      }
      return false;
    });
    /* the palace shifts a little as the convoy moves, like a camera following it */
    pan += (clamp(-line[0].v / 40, -30, 0) - pan) * ease(1.6);
    if (Math.abs(pan) < 0.4) pan = 0;
    put(palace, "transform", pan ? `translateX(${pan.toFixed(2)}px)` : "none"); // rests on whole pixels, so the photo stays crisp
  }), onSize(() => {
    [...line, ...gone].forEach((c) => c.measure());
    if (line.length) { lineUp(0); if (calm) line.forEach((c) => draw(c, c.goal)); else [...line, ...gone].forEach((c) => draw(c, c.x)); }
  }), whenNear(stage, () => want?.forEach(warmCar)), () => { [...line, ...gone].forEach((c) => c.remove()); spare = []; });
  return { summon: (keys) => { want = keys; if (stage.classList.contains("soon")) keys.forEach(warmCar); }, stop: bin.stop };
}

/* ---------- Night drive: the headlights write the line ---------- */
export function nightScene(night) {
  const bin = later(), lit = $(".lit", night), car = new Car("bmw", $(".night-car", night), true, night);
  let x = null;
  bin.add(run(night, (dt, t, r) => {
    const W = car.width, p = calm ? 1 : clamp((view.h * 0.75 - r.top) / (view.h * 0.8));
    const goal = -W * 1.1 + p * (view.w * 0.5 + W * 0.6);
    if (x === null) x = goal;
    const step = toward(goal - x, calm ? 1 : ease(6));
    x += step;
    car.roll(step);
    car.place(x, 0, clamp(-step / 30, -0.8, 0.8));
    moveRoad(night, 0);
    put(lit, "clipPath", `inset(-10% ${Math.max(0, view.w - (calm ? view.w : x + W * 1.62))}px -10% 0)`);
  }, true), onSize(() => car.measure()), () => car.remove());
  return { stop: bin.stop };
}

/* ---------- Footer: traffic passes along the road ---------- */
export function footScene(foot) {
  const bin = later(), road = $(".foot-road", foot);
  let traffic = [], turn = 0;
  bin.add(whenNear(foot, () => {
    /* drawn 232 to 370px wide (see .foot-road .car), so the 700px photo is enough unless the screen is very sharp */
    const mid = clamp(view.w * 0.22, 232, 370) * (devicePixelRatio || 1) <= 700;
    traffic = ["mini", "thar", "bmw", "swift", "nexon"].map((k) => new Car(k, road, false, null, mid ? carMid(k) : carImg(k)));
    traffic.forEach((c) => c.width); // measured together, before any of them is moved
    traffic.forEach((c, i) => c.place(calm && !i ? view.w * 0.56 : -c.width * 1.3));
  }));
  bin.add(run(foot, (dt, t) => {
    if (calm || !traffic.length) return;
    const c = traffic[turn], go = view.w * 0.2 * dt;
    c.roll(go);
    c.place(c.x + go, Math.sin(t * 9) * 0.5);
    if (c.x > view.w + 40) { c.place(-c.width * 1.3); turn = (turn + 1) % traffic.length; }
  }), onSize(() => traffic.forEach((c) => c.measure())), () => traffic.forEach((c) => c.remove()));
  return { stop: bin.stop };
}

/* ---------- Page heroes: a car drives in; on photo scenes it parks and rolls on as you scroll ---------- */
export function pageHeroScene(el, beam) {
  const bin = later(), stage = $(".stage", el), layers = layersOf(el), drawn = !!layers.length;
  let car = null, old = [], odo = 0;
  const home = () => parkAt(car);
  function set(key) {
    if (car?.key === key) return;
    if (car) { car.v = 260; old.push(car); }
    car = new Car(key, stage, beam);
    car.el.style.width = `calc(var(--w) * ${car.c.size})`;
    car.measure();
    car.place(calm ? home() : -car.width - 60);
    if (calm) { old.forEach((c) => c.remove()); old = []; }
  }
  bin.add(run(el, (dt, t) => {
    if (calm || !car) return;
    const v = drawn ? 340 : 0;
    odo += v * dt;
    layers.forEach((l) => shift(l.el, odo * l.s, TILE));
    if (drawn) moveRoad(el, odo);
    const goal = home() + (drawn ? 0 : Math.max(0, view.y) * 0.55), step = toward(goal - car.x, ease(drawn ? 2.4 : 2.1));
    car.roll(step + v * dt);
    car.place(car.x + step, drawn ? Math.sin(t * 9) * 0.6 + Math.sin(t * 5.3) * 0.5 : 0, clamp(step / 14, -0.7, 0.7));
    old = driveOff(old, dt, 2600, v);
  }), onSize(() => { car?.measure(); if (calm && car) car.place(home()); }), () => [car, ...old].forEach((c) => c?.remove()));
  return { set, stop: bin.stop };
}

/* ---------- Sign in: the car moves further along the road with every field filled in correctly ---------- */
export function authScene(scene, key) {
  const bin = later(), layers = layersOf(scene), c = new Car(key, $(".stage", scene), key === "bmw");
  let goal = 0.06, x = null, leaving = false, odo = 0, room = 0;
  c.el.style.width = `calc(var(--w) * ${c.c.size})`;
  c.measure();
  const watch = new ResizeObserver(() => { room = 0; });
  watch.observe(scene);
  bin.add(() => watch.disconnect());
  bin.add(run(scene, (dt, t) => {
    room ||= scene.clientWidth;
    const g = leaving ? room + 80 : room * 0.04 + goal * (room * 0.92 - c.width);
    if (x === null) x = calm ? g : -c.width;
    const s = (g - x) * (calm ? 1 : ease(leaving ? 3.4 : 2.4)), v = calm ? 0 : 260 * dt;
    x += s;
    odo += v;
    if (!calm) { layers.forEach((l) => shift(l.el, odo * l.s, TILE)); moveRoad(scene, odo); }
    c.roll(s + v);
    c.place(x, calm ? 0 : Math.sin(t * 9) * 0.6, clamp(-s / 14, -0.9, 0.9));
  }), onSize(() => { c.measure(); room = 0; }), () => c.remove());
  return { progress: (p) => { goal = 0.06 + 0.94 * p; }, leave: () => { leaving = true; }, stop: bin.stop };
}

/* ---------- A stretch of road with a car that scroll drives across ---------- */
export function stripScene(el, key) {
  const bin = later(), c = new Car(key, el, false, el);
  let x = null;
  bin.add(run(el, (dt, t, r) => {
    const p = clamp((view.h - r.top) / (view.h + r.height));
    const goal = calm ? (view.w - c.width) / 2 : -c.width + p * (view.w + c.width);
    if (x === null) x = goal;
    const s = toward(goal - x, calm ? 1 : ease(6));
    x += s;
    c.roll(s);
    c.place(x, 0, clamp(-s / 30, -0.8, 0.8));
  }, true), onSize(() => c.measure()), () => c.remove());
  return { stop: bin.stop };
}

/* ---------- Dust under the rotor: puffs are pushed out along the ground, curl up, grow and thin out.
   Half of them are drawn behind the helicopter and half in front. ---------- */
function dust(root) {
  const R = 0.5, layers = $$("canvas.dust", root).map((c) => ({ c, g: c.getContext("2d") })), bits = [];
  let w = 0, h = 0, due = 0, grit = 0, wet = false;
  const puffs = [[232, 204, 160], [206, 172, 126], [178, 146, 106]].flatMap((rgb) => [0, 1].map(() => {
    const s = document.createElement("canvas");
    s.width = s.height = 128;
    const g = s.getContext("2d");
    for (let i = 0; i < 34; i++) {
      const a = Math.random() * 6.28, d = Math.random() ** 0.6 * 44, r = 6 + Math.random() * 14, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d;
      const f = g.createRadialGradient(x, y, 0, x, y, r);
      f.addColorStop(0, `rgba(${rgb},.3)`);
      f.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = f;
      g.fillRect(0, 0, 128, 128);
    }
    return s;
  }));
  const size = () => {
    const nw = root.clientWidth, nh = root.offsetHeight;
    if (nw === w && nh === h) return;
    w = nw; h = nh;
    layers.forEach((l) => { l.c.width = w * R; l.c.height = h * R; });
  };
  const blow = (dt, x, ground, wide, power) => {
    due += power * dt * 50;
    grit += power * dt * 60;
    while (due > 1) {
      due--;
      const side = Math.random() < 0.5 ? -1 : 1, front = Math.random() < 0.5, v = 0.55 + Math.random() * 0.9;
      bits.push({ x: x + side * Math.random() * wide * 0.3, y: ground + (front ? 1 : -1) * Math.random() * wide * 0.035, vx: side * v * wide * 0.75, vy: -Math.random() * wide * 0.05, s: wide * (0.09 + Math.random() * 0.09), grow: wide * (0.12 + Math.random() * 0.17), a: (0.34 + Math.random() * 0.3) * (0.45 + power * 0.55), t: 0, life: 1.5 + Math.random() * 1.7, r: Math.random() * 6.28, vr: side * (0.3 + Math.random() * 0.9), p: puffs[(Math.random() * puffs.length) | 0], front });
    }
    while (grit > 1) {
      grit--;
      const side = Math.random() < 0.5 ? -1 : 1;
      bits.push({ x: x + side * Math.random() * wide * 0.3, y: ground + Math.random() * 6, vx: side * wide * (0.9 + Math.random() * 1.2), vy: -wide * Math.random() * 0.32, t: 0, life: 0.35 + Math.random() * 0.6, a: 0.7, grit: 1 + Math.random() * 1.8, front: Math.random() < 0.6 });
    }
    if (!bits.length && !wet) return;
    wet = bits.length > 0;
    layers.forEach((l) => { l.g.setTransform(1, 0, 0, 1, 0, 0); l.g.clearRect(0, 0, l.c.width, l.c.height); });
    for (let i = bits.length; i--;) {
      const b = bits[i];
      b.t += dt;
      const k = b.t / b.life;
      if (k >= 1) { bits.splice(i, 1); continue; }
      const g = layers[b.front ? 1 : 0].g;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.grit) {
        b.vy += wide * 0.7 * dt;
        g.setTransform(R, 0, 0, R, 0, 0);
        g.globalAlpha = b.a * (1 - k);
        g.fillStyle = "#8d6d45";
        g.fillRect(b.x, Math.min(b.y, ground + 14), b.grit * 2.4, b.grit);
        continue;
      }
      /* the wash dies away from the rotor, then warm air lifts what is left */
      const drag = Math.exp(-dt * 1.5);
      b.vx *= drag;
      b.vy = b.vy * drag - wide * 0.036 * dt * (1 + k * 2);
      b.s += b.grow * dt * (1 - k * 0.5);
      b.r += b.vr * dt;
      g.globalAlpha = b.a * Math.min(1, k * 7) * (1 - k) ** 1.4;
      const c = Math.cos(b.r) * R, n = Math.sin(b.r) * R;
      g.setTransform(c, n, -n * 0.7, c * 0.7, b.x * R, (b.y - b.s * 0.22) * R);
      g.drawImage(b.p, -b.s, -b.s, b.s * 2, b.s * 2);
    }
  };
  return { blow, size };
}

/* ---------- The helicopter lands, takes off or flies past ---------- */
/* each flight is a list of [x as a share of the screen, height as a share of the stage, seconds to stay] */
const FLIGHTS = [[[0.5, 0, 1e9]], [[0.5, 0, 4], [1.5, 0.62, 0], [-0.6, 0.5, 0]], [[1.6, 0.5, 0], [-0.7, 0.42, 0]]];
export function heliScene(sky) {
  const bin = later(), heli = $(".heli", sky), tilt = $(".heli-tilt", sky), rotor = $(".rotor", sky), tail = $(".tail", sky), shade = $(".heli-shade", sky);
  const air = calm ? null : dust(sky);
  let plan = null, x = 0, y = 0, top = 300, floor = 0, vx = 0, vy = 0, lean = 0, W = 500, spin = 1, turn = 0, step = 0, clock = 0;
  const size = () => {
    const low = parseFloat(getComputedStyle(heli).bottom);
    W = heli.offsetWidth;
    const copy = $(".sky-copy", sky); // fly below the title, never across it
    top = Math.max(60, sky.offsetHeight - heli.offsetHeight * 1.12 - low - (copy ? copy.offsetTop + copy.offsetHeight : 0));
    floor = sky.offsetHeight - low - 6;
    air?.size();
  };
  /* skids over the H, with the tail kept on the screen */
  const home = () => Math.max(view.w / 2 - W * 0.6, Math.min(8, view.w / 2 - W / 2));
  const draw = () => {
    put(heli, "transform", `translate3d(${x}px,${-y}px,0)`);
    put(tilt, "transform", `rotate(${lean}deg)`);
    const h = clamp(y / 420);
    put(shade, "transform", `translateX(${x}px) scale(${1 - h * 0.45})`);
    put(shade, "opacity", 0.85 - h * 0.7);
  };
  function fly(i) {
    const next = FLIGHTS[i % FLIGHTS.length];
    if (next === plan) return;
    const first = !plan;
    plan = next;
    step = 0;
    clock = 0;
    if (first) { size(); x = -W * 1.2; y = top; }
    if (calm) { x = home(); y = 0; }
    draw();
  }
  bin.add(run(sky, (dt, t) => {
    if (calm || !plan) return;
    const s = plan[step], gx = s[1] ? s[0] * view.w - W / 2 : home(), gy = s[1] * 1.6 * top, stay = s[2], far = Math.abs(gx - x);
    /* come in level, then sink onto the pad */
    const hold = s[1] === 0 ? clamp((far - 40) / (view.w * 0.5)) * top : gy, cruise = stay ? 1e4 : view.w * 0.34;
    vx += (clamp((gx - x) * 0.9, -cruise, cruise) - vx) * ease(1.6);
    x += vx * dt;
    vy += (clamp((hold - y) * 1.1, -150, 170) - vy) * ease(2);
    y = Math.max(0, y + vy * dt);
    const down = y < 1.5 && far < 6;
    spin += ((down ? 0.55 : 1) - spin) * ease(0.8);
    lean += ((down ? 0 : clamp((vx / view.w) * 14, -5, 9) - vy * 0.012) - lean) * ease(2.4);
    if (stay ? down && (clock += dt) > stay : far < view.w * 0.03) {
      clock = 0;
      step = (step + 1) % plan.length;
      if (gx > view.w) { x = -W * 1.25; vx = view.w * 0.2; }
    }
    turn += dt * 15 * spin;
    rotor.style.transform = `rotateX(84.5deg) rotate(${-turn}rad)`;
    tail.style.transform = `scaleX(.45) rotate(${turn * 1.7}rad)`;
    /* strongest just before the wheels touch, then it settles */
    air.blow(dt, x + W * 0.6, floor, W, down ? clamp(1 - clock / 1.6) * 0.8 : clamp(1.05 - y / (top * 0.8)) ** 1.5);
    const y0 = y;
    if (!down) y += Math.sin(t * 2.1) * 2.4;
    draw();
    y = y0;
  }), onSize(() => { size(); if (calm && plan) { x = home(); draw(); } }));
  size();
  return { fly, stop: bin.stop };
}
