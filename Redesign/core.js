/* GoCruze shared engine: cars, scenery, header, footer and the wedding convoy. Loaded on every page. */
const GC = (() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
let frame = 1 / 60;
const ease = k => 1 - Math.exp(-frame * k);   // same feel at any frame rate
const rupee = n => '₹' + n.toLocaleString('en-IN');

/* ---------- Cars: side photo, plus wheel centre x/y and size as % of the photo ---------- */
const CARS = {
  mini:  { row: 'mini-cooper-s',        h: 405/1022, w: [[82.192,78.272,15.46],[13.112,78.272,15.46]],   size: 1,    by: '37%' },
  thar:  { row: 'mahindra-thar',        h: 470/947,  w: [[84.055,79.149,18.585],[20.486,78.936,18.585]], size: .94,  by: '46%' },
  bmw:   { row: 'bmw-530i',             h: 344/1045, w: [[84.402,77.326,13.397],[20.574,77.326,13.397]], size: 1.14, by: '49%' },
  swift: { row: 'maruti-suzuki-swift',  h: 395/922,  w: [[81.345,79.494,15.184],[14.425,80.253,15.184]], size: .98,  by: '44%' },
  nexon: { row: 'tata-nexon',           h: 396/876,  w: [[82.192,80.051,15.982],[16.324,80.303,15.982]], size: .98,  by: '42%' },
  eclass:   { row: 'mercedes-benz-e-class', h: 351/1099, w: [[84.986,77.493,12.739],[20.564,76.923,12.739]], size: 1.12, by: '50%' },
  fortuner: { row: 'toyota-fortuner',       h: 438/1075, w: [[80.279,78.995,14.512],[20.093,79.909,14.512]], size: 1.04, by: '42%' },
  scorpio:  { row: 'mahindra-scorpio-n', h: 431/947, w: [[82.577,80.046,16.051],[20.38,78.886,15.839]], size: .98, by: '47%' },
  velar:    { row: 'land-rover-range-rover-velar', h: 382/1009, w: [[83.944,77.225,14.866],[20.02,77.749,14.866]], size: 1.04, by: '42%' }
};
const HERO_CARS = ['mini', 'thar', 'bmw', 'swift', 'nexon'];
for (const k in CARS) CARS[k].info = FLEET.find(f => f[1] === CARS[k].row);

class Car {
  constructor(key, parent, beam) {
    const c = this.c = CARS[key];
    this.key = key; this.dist = 0; this.x = 0;
    this.el = document.createElement('div'); this.el.className = 'car';
    this.el.innerHTML = `<div class="shell"><img src="assets/cars/${key}.webp" alt="" draggable="false">` +
      c.w.map((w, i) => `<img class="wheel" alt="" draggable="false" src="assets/cars/${key}-w${i}.webp" style="left:${w[0]}%;top:${w[1]}%;width:${w[2]}%"><img class="wheel blur" alt="" draggable="false" src="assets/cars/${key}-w${i}b.webp" style="left:${w[0]}%;top:${w[1]}%;width:${w[2]}%">`).join('') +
      (beam ? `<i class="beam" style="--by:${c.by}"></i>` : '') + '</div>';
    parent.append(this.el);
    this.shell = $('.shell', this.el); this.wheels = $$('.wheel:not(.blur)', this.el); this.blurs = $$('.blur', this.el); this.fast = 0;
    this.measure();
  }
  measure() { this.width = this.el.offsetWidth || 500; }
  /* Rolling without slipping: angle = distance / radius. The wheel photo is 90% of the tyre. */
  roll(d) {
    this.dist += d;
    const r = this.width * this.c.w[0][2] / 100 / 2 / .9;
    const a = this.dist / r;
    this.wheels.forEach(w => w.style.transform = `rotate(${a}rad)`);
    /* spokes smear once they turn too far between frames */
    this.fast += (clamp((Math.abs(d / r) - .09) / .16) - this.fast) * .12;
    this.blurs.forEach(w => w.style.opacity = this.fast.toFixed(2));
  }
  place(x, bob = 0, pitch = 0) {
    this.x = x;
    this.el.style.transform = `translate3d(${x}px,0,0)`;
    this.shell.style.transform = `translateY(${bob}px) rotate(${pitch}deg)`;
    /* wheels stay on the road while the body moves */
    [...this.wheels, ...this.blurs].forEach(w => w.style.translate = `-50% calc(-50% - ${bob}px)`);
  }
}

/* ---------- Scenery, drawn once as repeating tiles ---------- */
const TILE = 1599;
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function hills() {
  let d = 'M0 300';
  for (let x = 0; x <= 1600; x += 20) { const t = x / 1600 * Math.PI * 2; d += `L${x} ${(170 - 46 * Math.sin(t * 2) - 26 * Math.sin(t * 3 + 1) - 12 * Math.sin(t * 7)).toFixed(1)}`; }
  return `<path d="${d}L1600 300Z"/>`;
}
function city() {
  const r = rng(77); let d = '', x = 0;
  while (x < 1560) {
    const w = 34 + r() * 60, h = 46 + r() * 110, k = r(), t = 300 - h;
    if (k < .16) d += `M${x} 300V${t + 30}h${w * .15}a${w * .35} ${w * .42} 0 0 1 ${w * .7} 0h${w * .15}V300Z M${x + w / 2 - 1.5} ${t + 10}v-34h3v34Z`;      // dome
    else if (k < .3) d += `M${x} 300V${t}l${w / 2} -26 ${w / 2} 26V300Z`;                                                                             // gable
    else d += `M${x} 300V${t}h${w * .55}v-16h${w * .45}V300Z`;
    x += w + r() * 14;
  }
  /* cable-stayed bridge, after the Mumbai sea link */
  d += 'M860 262h420v7H860ZM1064 262l8-214h4l8 214Z';
  for (let i = 1; i < 9; i++) d += `M1072 ${56 + i * 6}L${1072 - i * 24} 262h2.5L1074 ${56 + i * 6}ZM1074 ${56 + i * 6}L${1074 + i * 24} 262h2.5L1076 ${56 + i * 6}Z`;
  return `<path d="${d}"/>`;
}
function near() {
  const palm = (x, h) => { const y = 300 - h; let d = `M${x - 3} 300Q${x + 5} ${y + h / 2} ${x} ${y}h5Q${x + 11} ${y + h / 2} ${x + 5} 300Z`;
    for (const [a, b] of [[-46, 10], [-38, -16], [-14, -30], [18, -30], [42, -14], [50, 12]]) d += `M${x + 2} ${y + 2}Q${x + a * .55} ${y + b - 14} ${x + a} ${y + b + 14}Q${x + a * .45} ${y + b + 2} ${x + 2} ${y + 6}Z`; return d; };
  const bush = (x, w) => `M${x} 300a${w / 4} ${w / 4} 0 0 1 ${w / 3} -${w / 5}a${w / 4} ${w / 4} 0 0 1 ${w / 2.4} ${w / 14}a${w / 6} ${w / 6} 0 0 1 ${w / 4} ${w / 7.7}Z`;
  const lamp = x => `M${x} 300V120q0-12 12-12h34v5H${x + 14}q-9 0-9 9V300Z`;
  return `<path d="${palm(170, 130)}${palm(222, 96)}${bush(80, 120)}${lamp(430)}${bush(560, 170)}${palm(760, 146)}${lamp(1010)}${bush(1080, 130)}${palm(1240, 112)}${palm(1296, 140)}${bush(1400, 150)}${lamp(1520)}"/>` +
    [430, 1010, 1520].map(x => `<ellipse class="lamp" cx="${x + 40}" cy="115" rx="11" ry="4"/>`).join('');
}
const ART = { far: hills(), city: city(), near: near() };
function paint(el, kind) { el.innerHTML = `<svg viewBox="0 0 1600 300" preserveAspectRatio="none">${ART[kind]}</svg>`.repeat(Math.ceil(Math.max(innerWidth, screen.width) / TILE) + 1); }
$$('.hero .layer').forEach(l => paint(l, l.classList[1]));

const shift = (el, d, size) => { el.style.transform = `translate3d(${-(((d % size) + size) % size)}px,0,0)`; };
const moveRoad = (root, d) => { shift($('.lane', root), d, 1600); const k = $('.kerb', root); if (k) shift(k, d, 80); };

/* ---------- One loop, only for what is on screen ---------- */
const jobs = new Map(), seen = new Set(), sized = [];
const io = new IntersectionObserver(es => es.forEach(e => { e.target.classList.toggle('rest', !e.isIntersecting); e.isIntersecting ? seen.add(e.target) : seen.delete(e.target); }), { rootMargin: '80px' });
const run = (el, job) => { if (job) jobs.set(el, job); io.observe(el); };
const onSize = fn => sized.push(fn);
let last = performance.now();
requestAnimationFrame(function tick(now) {
  const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)), t = now / 1000; last = now; frame = dt;
  for (const el of seen) jobs.get(el)?.(dt, t);
  requestAnimationFrame(tick);
});
addEventListener('resize', () => sized.forEach(f => f()));

/* ---------- Wedding convoy: packages and prices worked out as on the live site ---------- */
const HIRE = { fortuner: 12000, scorpio: 8000, thar: 7000, eclass: 22000, bmw: 20000, velar: 35000 }, FLOWERS = 3500;
const LONG = { fortuner: .98, scorpio: .95, thar: .84, eclass: 1, bmw: 1, velar: .98 };
const F = 'fortuner', C = 'scorpio', H = 'thar', E = 'eclass';
const PACKS = [
  ['Shahi Sawari', 'Small and elegant', 0, [C, F, C], ['Groom’s car decorated with flowers', 'Uniformed drivers', 'Pilot car not included']],
  ['Royal Baraat', 'Most booked', 8, [H, H, C, F, C, C, F, C], ['All 8 cars decorated with flowers', 'Pilot car for the convoy', 'Thars lead the entry']],
  ['Maharaja Entry', 'Luxury cars', 8, [E, F, 'velar', 'bmw', E, F], ['Range Rover Velar for the groom', 'Premium flower decoration', 'Pilot car for the convoy']],
  ['Grand Royal', 'The full procession', 10, [H, H, C, F, E, C, F, C, H, C, F, E, C, F, C, H], ['All 16 cars decorated with flowers', 'Pilot and rear-guard cars', 'A coordinator on the day']]
];
const packPrice = p => Math.round((Math.round(p[3].reduce((s, k) => s + HIRE[k], 0) * (100 - p[2]) / 100) + FLOWERS * p[3].length) / 500) * 500;

let summon;
if ($('#conStage')) {
const conStage = $('#conStage'), paradeLine = $('#paradeLine'), palace = $('#palace'), roster = $('#roster');
let pack = -1, line = [], gone = [], pause = 0, pan = 0, costShown = 0;
const GAP = 34;
const TITLE = { fortuner: 'Toyota Fortuner', scorpio: 'Mahindra Scorpio-N', thar: 'Mahindra Thar', eclass: 'Mercedes-Benz E-Class', bmw: 'BMW 530i', velar: 'Range Rover Velar' };
$('#packRow').innerHTML = PACKS.map(p => `<button type="button">${p[0]}<span>${p[3].length} cars, ${rupee(packPrice(p))}</span></button>`).join('');
$$('#packRow button').forEach((b, i) => b.onclick = () => {
  summon(i);
  /* if the road has scrolled away, bring it back so the arrival is seen */
  const low = conStage.getBoundingClientRect().bottom;
  if (low < innerHeight * .4) scrollBy({ top: low - innerHeight * .72, behavior: calm ? 'auto' : 'smooth' });
});
/* the panel: name, price that counts to its new value, and how many of each car */
function describe(p) {
  $('#packName').textContent = p[0]; $('#packLine').textContent = `${p[1]}, ${p[3].length} cars`;
  $('#packPerks').innerHTML = p[4].map(t => `<li${/not included/.test(t) ? ' class="no"' : ''}>${t}</li>`).join('');
  const count = {}; p[3].forEach(k => count[k] = (count[k] || 0) + 1);
  roster.innerHTML = Object.entries(count).sort((a, b) => HIRE[b[0]] - HIRE[a[0]]).map(([k, n], i) => `<li style="--i:${i}"><b>${n}×</b><img src="assets/cars/${k}.webp" alt=""><span>${TITLE[k]}</span></li>`).join('');
  const to = packPrice(p), from = costShown || to, t0 = performance.now(), out = $('#packPrice'); costShown = to;
  const count2 = now => {
    if (costShown !== to) return;
    const k = calm ? 1 : clamp((now - t0) / 700), e = 1 - (1 - k) ** 3;
    out.textContent = rupee(k < 1 ? Math.round((from + (to - from) * e) / 100) * 100 : to);
    if (k < 1) requestAnimationFrame(count2);
  };
  count2(t0);
}
function lineUp(lag) {
  let x = innerWidth - Math.max(24, innerWidth * .035);
  line.forEach((c, i) => { x -= c.width; c.goal = x; if (lag) c.wait = i * lag; x -= GAP; });
}
summon = i => {
  if (i === pack) return;
  pack = i; const p = PACKS[i];
  conStage.dispatchEvent(new CustomEvent('pack', { detail: i }));
  $$('#packRow button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  describe(p);
  line.forEach((c, n) => { c.goal = innerWidth + 900; c.wait = n * .06; }); gone.push(...line);
  /* cars still waiting out of sight simply leave; the visible ones drive off first */
  gone = gone.filter(c => { c.away = true; if (c.x + c.width > 0) return true; c.el.remove(); return false; });
  const tail = Math.min(0, ...gone.map(c => c.x));
  line = p[3].map(k => {
    const c = new Car(k, paradeLine);
    c.el.style.setProperty('--k', LONG[k]); c.el.style.setProperty('--by', CARS[k].by); c.measure();
    c.shell.insertAdjacentHTML('beforeend', '<i class="head-glow"></i><i class="brake"></i>'); c.stop = $('.brake', c.el);
    c.v = 0; return c;
  });
  lineUp(.13);
  let x = tail - 80; line.forEach(c => { x -= c.width; c.wait += calm ? 0 : .55; c.place(calm ? c.goal : x); x -= GAP; });
  if (calm) { gone.forEach(c => c.el.remove()); gone = []; }
  pause = 5.5;
};
function driveParade(dt, t) {
  if (pack < 0) summon(startPack);
  if (calm) return;
  /* when the convoy is longer than the street, it moves up one car at a time */
  if ((pause -= dt) < 0) {
    pause = 4.2;
    if (line.at(-1).goal < 0) { const lead = line.shift(); lead.goal = innerWidth + 260; lead.wait = 0; lead.back = true; gone.push(lead); lineUp(.13); line.forEach(c => c.wait += .15); }
  }
  for (const c of [...line, ...gone]) {
    if (c.wait > 0) { c.wait -= dt; continue; }
    const acc = clamp((c.goal - c.x) * 5 - c.v * 4.3, -1500, 900); c.v += acc * dt;
    const step = c.v * dt; if (Math.abs(step) < .01 && Math.abs(c.goal - c.x) < .5) { c.stop.style.opacity = .55; continue; }
    c.roll(step); c.place(c.x + step, Math.sin(t * 11 + c.width) * Math.min(1, c.v / 300), clamp(-acc / 900, -.9, .9)); c.stop.style.opacity = acc < -40 ? 1 : 0;
  }
  gone = gone.filter(c => {
    if (c.x < innerWidth + 20) return true;
    if (c.away) c.el.remove();
    else { const last = line.at(-1); c.v = 0; c.place(Math.min(last.x, last.goal, 0) - c.width - GAP); line.push(c); c.goal = last.goal - c.width - GAP; }
    return false;
  });
  /* the palace shifts a little as the convoy moves, like a camera following it */
  const lead = line[0]; pan += (clamp(-lead.v / 40, -30, 0) - pan) * ease(1.6); if (Math.abs(pan) < .4) pan = 0; palace.style.transform = pan ? `translateX(${pan.toFixed(2)}px)` : "none";   // rests on whole pixels, so the photo stays crisp
}
  const want = new URLSearchParams(location.search).get('package') || 'royal-baraat';
  const startPack = Math.max(0, PACKS.findIndex(p => p[0].toLowerCase().replace(/ /g, '-') === want));
  run(conStage, driveParade);
  onSize(() => { [...line, ...gone].forEach(c => c.measure()); if (line.length) { lineUp(0); if (calm) line.forEach(c => c.place(c.goal)); } });
}

/* ---------- Night drive: the headlights write the line ---------- */
if ($('#night')) {
const night = $('#night'), lit = $('#lit');
const nightCar = new Car('bmw', $('#nightCar'), true);
let nx = null;
function driveNight() {
  const r = night.getBoundingClientRect(), W = nightCar.width;
  const p = calm ? 1 : clamp((innerHeight * .75 - r.top) / (innerHeight * .8));
  const goal = -W * 1.1 + p * (innerWidth * .5 + W * .6);
  if (nx === null) nx = goal;
  const step = (goal - nx) * (calm ? 1 : ease(6)); nx += step;
  nightCar.roll(step); nightCar.place(nx, 0, clamp(-step / 30, -.8, .8));
  moveRoad(night, 0);
  const edge = calm ? innerWidth : nx + W * 1.62;
  lit.style.clipPath = `inset(-10% ${Math.max(0, innerWidth - edge)}px -10% 0)`;
}
  run(night, driveNight); onSize(() => nightCar.measure());
}

/* ---------- Footer: the wheel rolls into the wordmark, traffic passes in front ---------- */
const foot = $('#foot'), markWheel = $('#markWheel');
/* the wheel in the footer wordmark rolls into place */
let mk = 1;
function rollMark() {
  const r = foot.getBoundingClientRect(), left = clamp((r.bottom - innerHeight) / (r.height * .8));
  mk += (left - mk) * ease(4.5);
  const d = mk * innerWidth * .9;
  markWheel.style.transform = `translateX(${-d}px) rotate(${-d / (markWheel.clientWidth / 2)}rad)`;
}
/* traffic in front of the wordmark, one car at a time */
const footRoad = $('#footRoad'), traffic = ['mini', 'thar', 'bmw', 'swift', 'nexon'].map(k => new Car(k, footRoad));
let turn = 0;
traffic.forEach((c, i) => { c.place(calm && !i ? innerWidth * .56 : -c.width * 1.3); });
function driveFoot(dt, t) {
  const c = traffic[turn], d = innerWidth * .2 * dt;
  c.roll(d); c.place(c.x + d, Math.sin(t * 9) * .5);
  if (c.x > innerWidth + 40) { c.place(-c.width * 1.3); turn = (turn + 1) % traffic.length; }
}
run(foot, (dt, t) => { if (!calm) { rollMark(); driveFoot(dt, t); } });
onSize(() => traffic.forEach(c => c.measure()));
$('#yr').textContent = new Date().getFullYear();

const top = $('.top');
/* ---------- Header ---------- */
const burger = $('.burger'), nav = $('#nav'), menuBtn = $('.menu-btn'), carMenu = $('#carMenu'), hasMenu = $('.has-menu');
const setNav = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); };
const setMenu = o => { carMenu.classList.toggle('open', o); menuBtn.setAttribute('aria-expanded', o); };
burger.onclick = () => setNav(!nav.classList.contains('open'));
menuBtn.onclick = () => setMenu(!carMenu.classList.contains('open'));
addEventListener('keydown', e => { if (e.key === 'Escape') { if (carMenu.classList.contains('open')) { setMenu(false); menuBtn.focus(); } setNav(false); } });
document.addEventListener('pointerdown', e => { if (!hasMenu.contains(e.target)) setMenu(false); if (!top.contains(e.target)) setNav(false); });
/* tuck away on the way down, return on the way up */
let lastY = scrollY;
addEventListener('scroll', () => {
  const y = scrollY; if (Math.abs(y - lastY) < 8) return;
  const away = y > lastY && y > 400 && !nav.classList.contains('open') && !top.contains(document.activeElement);
  top.classList.toggle('away', away); if (away) setMenu(false); lastY = y;
}, { passive: true });
top.addEventListener('focusin', () => top.classList.remove('away'));

/* ---------- Page heroes: a car drives in; on photo scenes it parks and rolls on as you scroll ---------- */
const heroes = $$('.ph:not(.solo)').map(el => {
  $$('.layer', el).forEach(l => paint(l, l.classList[1]));
  const stage = $('.stage', el), layers = $$('.layer', el).map(l => ({ el: l, s: +l.dataset.speed })), drawn = !!layers.length;
  const h = { el, car: null, old: [], odo: 0 };
  const home = () => { const vw = innerWidth; return vw < 820 ? (vw - h.car.width) / 2 : vw - Math.max(vw * .03, (vw - 1500) / 2) - h.car.width; };
  h.set = key => {
    if (!CARS[key] || h.car?.key === key) return;
    if (h.car) { h.car.v = 260; h.old.push(h.car); }
    h.car = new Car(key, stage, el.dataset.scene === 'bmw' || 'beam' in el.dataset);
    h.car.el.style.width = `calc(var(--w) * ${h.car.c.size})`; h.car.measure();
    h.car.place(calm ? home() : -h.car.width - 60);
    if (calm) { h.old.forEach(c => c.el.remove()); h.old = []; }
  };
  h.set(el.dataset.car);
  run(el, (dt, t) => {
    if (calm) return;
    const v = drawn ? 340 : 0; h.odo += v * dt;
    layers.forEach(l => shift(l.el, h.odo * l.s, TILE)); if (drawn) moveRoad(el, h.odo);
    const goal = home() + (drawn ? 0 : Math.max(0, scrollY) * .55), step = (goal - h.car.x) * ease(drawn ? 2.4 : 2.1);
    h.car.roll(step + v * dt);
    h.car.place(h.car.x + step, drawn ? Math.sin(t * 9) * .6 + Math.sin(t * 5.3) * .5 : 0, clamp(step / 14, -.7, .7));
    h.old = h.old.filter(c => { c.v += 2600 * dt; c.roll((v + c.v) * dt); c.place(c.x + c.v * dt, 0, -1); if (c.x > innerWidth + 80) { c.el.remove(); return false; } return true; });
  });
  onSize(() => { h.car.measure(); if (calm) h.car.place(home()); });
  return h;
});

/* ---------- Small things pages share ---------- */
const cap = s => s === 'cng' ? 'CNG' : s[0].toUpperCase() + s.slice(1);
const slug = s => s.toLowerCase().replace(/[^a-z]+/g, '-');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = iso(new Date());
const day = s => new Date(s + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
function dates(from, to) {
  from.min = to.min = today;
  from.addEventListener('change', () => { to.min = from.value || today; if (to.value && to.value < to.min) to.value = to.min; });
}
const card = (f, q = '', by = '') => {
  const drv = by === 'driver' || !f[9];
  return `<a class="item" href="car.html?id=${f[1]}${q}"><div class="ph-pic"><img src="assets/fleet/${f[1]}.webp" alt="${f[2]}" width="900" height="600" loading="lazy"></div>
    <h3>${f[2]}</h3><p>${f[5]}</p><p>${f[8]} seats, ${cap(f[6])}, ${cap(f[7])}</p>
    <p class="price"><b>${rupee(drv ? f[10] : f[9])}</b> a day${drv ? ' with driver' : ''}</p></a>`;
};

/* the signed-in state in the header */
if (Store.get('user')) $$('[data-auth]').forEach(a => { a.textContent = 'My trips'; a.href = 'bookings.html'; });

return { $, $$, calm, clamp, ease, rupee, CARS, Car, paint, shift, moveRoad, TILE, run, seen, onSize, card, cap, slug, esc, iso, today, day, dates, heroes, PACKS, HIRE, packPrice, summon };
})();
