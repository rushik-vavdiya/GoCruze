// The moving parts of the storefront: cars that roll, scenery that scrolls, and one shared animation loop.
// Everything here works on plain DOM elements. The React components in scenes.jsx start and stop it.

export const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let frame = 1 / 60;
export const ease = (k) => 1 - Math.exp(-frame * k); // same feel at any frame rate

/* ---------- Cars: side photo, plus wheel centre x/y and size as % of the photo ----------
   row: the car's name in the address style, used to find it in the real car list.
   long: length compared with the others in the wedding convoy. */
export const CARS = {
  mini: { row: "mini-cooper-s", name: "Mini Cooper S", w: [[82.112, 78.079, 15.445], [13.099, 78.079, 15.445]], size: 1, by: "37%", long: 0.8 },
  thar: { row: "mahindra-thar", name: "Mahindra Thar", w: [[83.508, 78.981, 18.487], [20.273, 78.768, 18.487]], size: 0.94, by: "46%", long: 0.84 },
  bmw: { row: "bmw-530i", name: "BMW 530i", w: [[83.871, 77.035, 13.283], [20.588, 77.035, 13.283]], size: 1.14, by: "49%", long: 1 },
  swift: { row: "maruti-suzuki-swift", name: "Maruti Suzuki Swift", w: [[81.325, 79.241, 15.2], [14.332, 80, 15.2]], size: 0.98, by: "44%", long: 0.8 },
  nexon: { row: "tata-nexon", name: "Tata Nexon", w: [[82.078, 79.798, 15.982], [16.21, 80.05, 15.982]], size: 0.98, by: "42%", long: 0.84 },
  eclass: { row: "mercedes-benz-e-class", name: "Mercedes-Benz E-Class", w: [[84.972, 77.684, 12.751], [20.492, 77.119, 12.751]], size: 1.12, by: "50%", long: 1 },
  fortuner: { row: "toyota-fortuner", name: "Toyota Fortuner", w: [[80.261, 79.232, 14.526], [20.019, 80.136, 14.526]], size: 1.04, by: "42%", long: 0.98 },
  scorpio: { row: "mahindra-scorpio-n", name: "Mahindra Scorpio-N", w: [[82.577, 80.186, 16.051], [20.38, 79.021, 15.839]], size: 0.98, by: "47%", long: 0.95 },
  velar: { row: "land-rover-range-rover-velar", name: "Range Rover Velar", w: [[84.111, 77.546, 14.896], [20.06, 78.068, 14.896]], size: 1.04, by: "42%", long: 0.98 },
  carens: { row: "kia-carens", name: "Kia Carens", w: [[82.826, 81.4, 13.817], [19.066, 80.615, 14.412]], size: 1, by: "48%", long: 0.94 },
  ertiga: { row: "maruti-suzuki-ertiga", name: "Maruti Suzuki Ertiga", w: [[83.414, 81.495, 13.038], [17.691, 81.292, 13.186]], size: 1, by: "49%", long: 0.92 },
  verna: { row: "hyundai-verna", name: "Hyundai Verna", w: [[82.119, 77.918, 13.752], [19.937, 78.581, 13.329]], size: 1.04, by: "48%", long: 0.94 },
  a6: { row: "audi-a6", name: "Audi A6", w: [[82.257, 77.081, 13.202], [19.544, 76.165, 13.742]], size: 1.12, by: "47%", long: 1 },
  zs: { row: "mg-zs-ev", name: "MG ZS EV", w: [[80.535, 79.786, 14.571], [17.604, 79.786, 14.571]], size: 0.98, by: "47%", long: 0.9 },
  altroz: { row: "tata-altroz", name: "Tata Altroz", w: [[81.123, 78.188, 15.571], [13.988, 80.268, 14.054]], size: 0.96, by: "52%", long: 0.82 },
  i20: { row: "hyundai-i20", name: "Hyundai i20", w: [[81.799, 79.692, 15.081], [13.537, 80.067, 14.797]], size: 0.96, by: "48%", long: 0.82 },
  harrier: { row: "tata-harrier", name: "Tata Harrier", w: [[82.045, 78.816, 15.481], [18.298, 78.843, 15.46]], size: 1, by: "46%", long: 0.95 },
  seltos: { row: "kia-seltos", name: "Kia Seltos", w: [[82.325, 80.439, 14.772], [17.521, 79.72, 15.327]], size: 0.98, by: "48%", long: 0.9 },
  city: { row: "honda-city", name: "Honda City", w: [[81.15, 79.459, 12.975], [19.623, 79.459, 12.975]], size: 1.06, by: "50%", long: 0.94 },
  dzire: { row: "maruti-suzuki-dzire", name: "Maruti Suzuki Dzire", w: [[81.979, 79.71, 14.514], [17.359, 79.902, 14.374]], size: 1, by: "48%", long: 0.86 },
  crysta: { row: "toyota-innova-crysta", name: "Toyota Innova Crysta", w: [[80.833, 80.579, 13.664], [20.383, 81.459, 13.028]], size: 1.02, by: "47%", long: 0.98 },
  creta: { row: "hyundai-creta", name: "Hyundai Creta", w: [[81.599, 80.189, 14.923], [17.6, 79.719, 15.284]], size: 0.98, by: "48%", long: 0.9 },
  bus: { row: "tata-mini-bus-26-seater", name: "Tata Mini Bus 26-seater", w: [[81.91, 85.605, 10.477], [30.081, 85.419, 10.617]], size: 1.12, by: "64%", long: 1.3 },
  t17: { row: "force-traveller-17-seater", name: "Force Traveller 17-seater", w: [[87.896, 85.452, 12.124], [23.039, 85.61, 11.988]], size: 0.98, by: "55%", long: 1.14 },
  t12: { row: "force-traveller-12-seater", name: "Force Traveller 12-seater", w: [[82.24, 85.747, 12.212], [20.519, 85.286, 12.62]], size: 0.94, by: "58%", long: 1.08 },
};
export const carImg = (key) => `/design/cars/${key}.webp?v=20`; // raise v when the photos change, so browsers fetch the new ones

const make = (tag, className, parent, attrs = {}) => {
  const el = document.createElement(tag);
  el.className = className;
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  parent.append(el);
  return el;
};

export class Car {
  constructor(key, parent, beam) {
    const c = (this.c = CARS[key]);
    this.key = key;
    this.dist = 0;
    this.x = 0;
    this.fast = 0;
    this.wheels = [];
    this.blurs = [];
    this.el = make("div", "car", parent);
    this.shell = make("div", "shell", this.el);
    const img = (className, src, style) => make("img", className, this.shell, { alt: "", draggable: "false", src, ...(style && { style }) });
    img("", carImg(key));
    c.w.forEach((w, i) => {
      const at = `left:${w[0]}%;top:${w[1]}%;width:${w[2]}%`;
      this.wheels.push(img("wheel", `/design/cars/${key}-w${i}.webp?v=2`, at));
      this.blurs.push(img("wheel wheel-spin", `/design/cars/${key}-w${i}b.webp`, at));
    });
    if (beam) make("i", "beam", this.shell, { style: `--by:${c.by}` });
    this.measure();
  }
  remove() { this.el.remove(); }
  measure() { this.width = this.el.offsetWidth || 500; }
  /* Rolling without slipping: angle = distance / radius. The wheel photo is 90% of the tyre. */
  roll(d) {
    this.dist += d;
    const r = (this.width * this.c.w[0][2]) / 100 / 2 / 0.9;
    const a = this.dist / r;
    this.wheels.forEach((w) => (w.style.transform = `rotate(${a}rad)`));
    /* spokes smear once they turn too far between frames */
    this.fast += (clamp((Math.abs(d / r) - 0.09) / 0.16) - this.fast) * 0.12;
    this.blurs.forEach((w) => (w.style.opacity = this.fast.toFixed(2)));
  }
  place(x, bob = 0, pitch = 0) {
    this.x = x;
    this.el.style.transform = `translate3d(${x}px,0,0)`;
    this.shell.style.transform = `translateY(${bob}px) rotate(${pitch}deg)`;
    /* wheels stay on the road while the body moves */
    [...this.wheels, ...this.blurs].forEach((w) => (w.style.translate = `-50% calc(-50% - ${bob}px)`));
  }
}

/* ---------- Scenery, drawn once as repeating tiles ---------- */
export const TILE = 1599;
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function hills() {
  let d = "M0 300";
  for (let x = 0; x <= 1600; x += 20) {
    const t = (x / 1600) * Math.PI * 2;
    d += `L${x} ${(170 - 46 * Math.sin(t * 2) - 26 * Math.sin(t * 3 + 1) - 12 * Math.sin(t * 7)).toFixed(1)}`;
  }
  return `${d}L1600 300Z`;
}
function city() {
  const r = rng(77);
  let d = "", x = 0;
  while (x < 1560) {
    const w = 34 + r() * 60, h = 46 + r() * 110, k = r(), t = 300 - h;
    if (k < 0.16) d += `M${x} 300V${t + 30}h${w * 0.15}a${w * 0.35} ${w * 0.42} 0 0 1 ${w * 0.7} 0h${w * 0.15}V300Z M${x + w / 2 - 1.5} ${t + 10}v-34h3v34Z`; // dome
    else if (k < 0.3) d += `M${x} 300V${t}l${w / 2} -26 ${w / 2} 26V300Z`; // gable
    else d += `M${x} 300V${t}h${w * 0.55}v-16h${w * 0.45}V300Z`;
    x += w + r() * 14;
  }
  /* cable-stayed bridge, after the Mumbai sea link */
  d += "M860 262h420v7H860ZM1064 262l8-214h4l8 214Z";
  for (let i = 1; i < 9; i++) d += `M1072 ${56 + i * 6}L${1072 - i * 24} 262h2.5L1074 ${56 + i * 6}ZM1074 ${56 + i * 6}L${1074 + i * 24} 262h2.5L1076 ${56 + i * 6}Z`;
  return d;
}
function near() {
  const palm = (x, h) => {
    const y = 300 - h;
    let d = `M${x - 3} 300Q${x + 5} ${y + h / 2} ${x} ${y}h5Q${x + 11} ${y + h / 2} ${x + 5} 300Z`;
    for (const [a, b] of [[-46, 10], [-38, -16], [-14, -30], [18, -30], [42, -14], [50, 12]]) d += `M${x + 2} ${y + 2}Q${x + a * 0.55} ${y + b - 14} ${x + a} ${y + b + 14}Q${x + a * 0.45} ${y + b + 2} ${x + 2} ${y + 6}Z`;
    return d;
  };
  const bush = (x, w) => `M${x} 300a${w / 4} ${w / 4} 0 0 1 ${w / 3} -${w / 5}a${w / 4} ${w / 4} 0 0 1 ${w / 2.4} ${w / 14}a${w / 6} ${w / 6} 0 0 1 ${w / 4} ${w / 7.7}Z`;
  const lamp = (x) => `M${x} 300V120q0-12 12-12h34v5H${x + 14}q-9 0-9 9V300Z`;
  return `${palm(170, 130)}${palm(222, 96)}${bush(80, 120)}${lamp(430)}${bush(560, 170)}${palm(760, 146)}${lamp(1010)}${bush(1080, 130)}${palm(1240, 112)}${palm(1296, 140)}${bush(1400, 150)}${lamp(1520)}`;
}
export const ART = { far: hills(), city: city(), near: near() };
export const LAMPS = [430, 1010, 1520];
export const tiles = () => Math.ceil(Math.max(window.innerWidth, window.screen.width) / TILE) + 1;

export const shift = (el, d, size) => { el.style.transform = `translate3d(${-(((d % size) + size) % size)}px,0,0)`; };
export const moveRoad = (root, d) => {
  shift(root.querySelector(".lane"), d, 1600);
  const k = root.querySelector(".kerb");
  if (k) shift(k, d, 80);
};

/* ---------- One loop, only for what is on screen ---------- */
const jobs = new Map(), seen = new Set(), sized = new Set();
let ticking = 0, last = 0;
function tick(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)), t = now / 1000;
  last = now;
  frame = dt;
  for (const el of [...seen]) jobs.get(el)?.(dt, t);
  ticking = jobs.size ? requestAnimationFrame(tick) : 0;
}
const io = new IntersectionObserver((list) => list.forEach((e) => {
  if (!jobs.has(e.target)) return;
  e.target.classList.toggle("rest", !e.isIntersecting);
  if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target);
}), { rootMargin: "80px" });

export const isSeen = (el) => seen.has(el);
// How many scenes are running. Used to check that leaving a page stops its scenes.
export const running = () => jobs.size;

// run(el, job): calls job(dt, t) on every frame while el is on screen. Returns a function that stops it.
export function run(el, job = () => {}) {
  jobs.set(el, job);
  io.observe(el);
  if (!ticking) { last = performance.now(); ticking = requestAnimationFrame(tick); }
  return () => { jobs.delete(el); seen.delete(el); io.unobserve(el); el.classList.remove("rest"); };
}
window.addEventListener("resize", () => sized.forEach((f) => f()));
export function onSize(fn) {
  sized.add(fn);
  return () => sized.delete(fn);
}
