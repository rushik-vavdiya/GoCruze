/* Home page only. Shared parts live in core.js */
(() => {
const { $, $$, calm, clamp, ease, rupee, CARS, Car, paint, shift, moveRoad, TILE, run, seen, onSize, card, slug, dates } = GC;
const HERO_CARS = ['mini', 'thar', 'bmw', 'swift', 'nexon'];
$$('.hero .layer').forEach(l => paint(l, l.classList[1]));

/* ---------- Hero ---------- */
const hero = $('#hero'), stage = $('#stage'), headline = $('#headline'), kmh = $('#kmh'), pedal = $('#pedal');
const layers = $$('.hero .layer').map(el => ({ el, s: +el.dataset.speed }));
let current, leaving = [], odo = 0, speed = calm ? 0 : 340, pressed = false, homeX = 0, lastWd = 0, lastK = -1;

function sizeHero() {
  const vw = innerWidth, room = hero.offsetHeight;
  const base = vw < 820 ? vw * .8 : Math.min(vw * .47, room * .86, 800);
  [current, ...leaving].filter(Boolean).forEach(c => { c.el.style.setProperty('--w', base * c.c.size + 'px'); c.measure(); });
  if (current) { homeX = vw < 820 ? (vw - current.width) / 2 : vw - Math.max(vw * .03, (vw - 1500) / 2) - current.width; if (calm) current.place(homeX); }
}
function choose(key, first) {
  if (current && current.key === key) return;
  if (current) { current.v = 200; leaving.push(current); }
  current = new Car(key, stage, key === 'bmw');
  hero.dataset.scene = key;
  sizeHero();
  current.x = calm ? homeX : -current.width - (first ? 60 : 200);
  current.place(current.x);
  if (calm) { leaving.forEach(c => c.el.remove()); leaving = []; }
  const f = current.c.info;
  $('#now b').textContent = f[2];
  $('#now span').textContent = `${rupee(f[9])} a day, ${f[8]} seats`;
  $('#now').href = `car.html?id=${f[1]}`;
  $$('#keys button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === key));
}
$('#keys').innerHTML = HERO_CARS.map(k => `<button type="button" data-k="${k}" aria-label="${CARS[k].info[2]}"><img src="assets/cars/${k}.webp" alt=""></button>`).join('');
let touched = false;
$('#keys').onclick = e => { const b = e.target.closest('button'); if (b) { touched = true; choose(b.dataset.k); } };

const press = on => { pressed = on; touched = touched || on; pedal.classList.toggle('down', on); };
pedal.addEventListener('pointerdown', e => { pedal.setPointerCapture(e.pointerId); press(true); });
['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach(t => pedal.addEventListener(t, () => press(false)));
pedal.addEventListener('contextmenu', e => e.preventDefault());
pedal.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(true); } });
pedal.addEventListener('keyup', () => press(false));

function driveHero(dt, t) {
  const target = pressed ? 1900 : calm ? 0 : 340, before = speed;
  speed += (target - speed) * (1 - Math.exp(-dt * (pressed ? 1.1 : 1.8)));
  const accel = (speed - before) / dt;
  odo += speed * dt;
  layers.forEach(l => shift(l.el, odo * l.s, TILE));
  moveRoad(hero, odo);
  const push = clamp((speed - 340) / 1560);
  const goal = homeX + push * Math.min(60, innerWidth * .03);
  const gap = goal - current.x;
  const nx = current.x + gap * (1 - Math.exp(-dt * 2.6));
  const own = (nx - current.x);
  current.roll(speed * dt + own);
  const bob = calm ? 0 : Math.sin(t * 9) * (.5 + push * 1.1) + Math.sin(t * 5.3) * .5;
  current.place(nx, bob, clamp(-accel / 1500, -1.1, 1.1) + (gap > 40 ? clamp(gap / 900, 0, .8) : 0));
  leaving = leaving.filter(c => {
    c.v += 2600 * dt; c.roll((speed + c.v) * dt); c.place(c.x + c.v * dt, 0, -1);
    if (c.x > innerWidth + 80) { c.el.remove(); return false; } return true;
  });
  /* the headline stretches with speed */
  const small = innerWidth < 820, wd = Math.round(((small ? 75 : 85) + push * (small ? 10 : 18)) * 2) / 2;
  if (wd !== lastWd) headline.style.setProperty('--wd', lastWd = wd);
  const k = Math.round(speed / 1900 * 118);
  if (k !== lastK) kmh.textContent = lastK = k;
}

/* ---------- Three steps: scroll drives across the page and through three places ---------- */
const trip = $('#trip'), worlds = $$('.worlds i'), steps = $$('#steps li'), fill = $('#routeFill');
const tripCar = new Car('fortuner', $('#tripCar'));
let tp = 0, tripStep = 0;
function driveTrip(t) {
  const r = trip.getBoundingClientRect(), goal = calm ? .5 : clamp(-r.top / (r.height - innerHeight));
  const step = (goal - tp) * (calm ? 1 : ease(7)); tp += step;
  const vw = innerWidth, edge = Math.max(vw * .03, (vw - 1500) / 2), run = vw - edge * 2 - tripCar.width;
  const d = step * (run + 5200);
  moveRoad(trip, tp * 5200); tripCar.roll(d);
  tripCar.place(edge + run * tp, Math.abs(d) > .5 ? Math.sin(t * 11) * .9 : 0, clamp(-d / 60, -.9, .9));
  fill.style.transform = `scaleX(${tp.toFixed(4)})`;
  worlds.forEach((w, i) => {
    w.style.opacity = i ? clamp((tp - (i / 3 - .06)) / .12) : 1;
    w.style.transform = `translate3d(${Math.round(((i + .5) / 3 - tp) * .189 * vw * devicePixelRatio) / devicePixelRatio}px,0,0)`;   // whole pixels keep the photo crisp
  });
  const n = Math.min(2, Math.floor(tp * 3));
  if (n !== tripStep) { steps.forEach((s, i) => s.classList.toggle('on', i === n)); tripStep = n; }
}

/* ---------- Moods: the view through the windscreen ---------- */
/* photo, name, line, horizon %, vanishing point %, the three cars that suit it */
const MOODS = [
  ['road-coast', 'Coastal drives', 'Beaches and sea roads', 56, 75, ['mini-cooper-s', 'mahindra-thar', 'honda-city']],
  ['road-hills', 'Hill escapes', 'Mountain weekends', 46, 65, ['toyota-fortuner', 'mahindra-scorpio-n', 'tata-harrier']],
  ['road-heritage', 'Heritage trails', 'Forts, palaces and old cities', 43, 32, ['toyota-innova-crysta', 'mercedes-benz-e-class', 'hyundai-verna']],
  ['drive-highway', 'Open highways', 'Long, easy road trips', 64, 50, ['bmw-530i', 'hyundai-creta', 'audi-a6']],
  ['road-lake', 'Lake getaways', 'Quiet, scenic stays', 75, 42, ['kia-carens', 'maruti-suzuki-ertiga', 'kia-seltos']]
];
const views = $('#views'), wiper = $('#wiper'), hud = $('#hud'), cab = $('#cab');
let mood = -1, moodPicked = false;
function look(i) {
  if (i === mood) return;
  const [f, name, line, hz, vx, cars] = MOODS[i], v = document.createElement('div'), first = mood < 0; mood = i;
  v.className = 'view'; v.style.setProperty('--hz', hz); v.style.setProperty('--vx', vx);
  v.innerHTML = `<img src="assets/photos/${f}.webp?v=2" alt="">`;
  const show = () => {
    if (mood !== i) return;
    views.append(v);
    if (first || calm) { [...views.children].slice(0, -1).forEach(x => x.remove()); return; }
    v.classList.add('in');
    wiper.classList.remove('go'); void wiper.offsetWidth; wiper.classList.add('go');
    v.addEventListener('animationend', e => { if (e.target === v) { v.classList.remove('in'); while (views.firstChild !== v) views.firstChild.remove(); } });
  };
  const im = $('img', v);
  /* the drive rolls on to the next road by itself until the visitor picks one */
  im.addEventListener('animationend', () => { if (!moodPicked && mood === i) look((i + 1) % MOODS.length); });
  im.decode().then(show, show);
  $('h3', hud).textContent = name; $('p', hud).textContent = line;
  $('#tripCars').innerHTML = cars.map(k => FLEET.find(f => f[1] === k)).map(f => `<li><a href="car.html?id=${f[1]}"><span class="pic"><img src="assets/fleet/${f[1]}.webp" alt="" width="900" height="600"></span><b>${f[2]}</b><small>${rupee(f[9] ?? f[10])} a day, ${f[8]} seats</small></a></li>`).join('');
  $$('#moodkeys button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
$('#moodkeys').innerHTML = MOODS.map(m => `<button type="button"><img src="assets/photos/${m[0]}-s.webp" alt="" loading="lazy">${m[1]}</button>`).join('');
$$('#moodkeys button').forEach((b, i) => b.onclick = () => { moodPicked = true; look(i); });
look(0);
const moods = $('#moods');
let lean = 0, leanTo = 0;
moods.addEventListener('pointermove', e => { leanTo = (e.clientX / innerWidth - .5) * -1; });
function driveCabin(t) {
  lean += (leanTo - lean) * ease(3);
  /* the cabin rides the road; the world outside shifts the other way */
  cab.style.transform = `scale(1.025) translate(${lean * 8}px,${Math.sin(t * 7) * .7 + Math.sin(t * 2.3) * 1.3}px) rotate(${Math.sin(t * 1.1) * .06}deg)`;
  views.style.transform = `translateX(${lean * -26}px) scale(1.04)`;
}

/* ---------- Self drive or driver: turn the wheel ---------- */
const split = $('#split'), range = $('#splitRange'), wheel = $('#wheel');
let sx = 50, sGoal = 50, held = false, greeted = false;
const setSplit = v => {
  sx = v; split.style.setProperty('--x', v + '%'); wheel.style.transform = `rotate(${(v - 50) * 3.4}deg)`;
  $('#capDriver').style.opacity = clamp((v - 22) / 16); $('#capSelf').style.opacity = clamp((78 - v) / 16);
};
const dragTo = e => { const r = split.getBoundingClientRect(); sGoal = clamp((e.clientX - r.left) / r.width * 100, 25, 92); range.value = sGoal; };
split.addEventListener('pointerdown', e => { held = greeted = true; split.setPointerCapture(e.pointerId); dragTo(e); });
split.addEventListener('pointermove', e => held && dragTo(e));
['pointerup', 'pointercancel'].forEach(n => split.addEventListener(n, () => held = false));
range.addEventListener('input', () => { greeted = true; sGoal = +range.value; });
function driveSplit() {
  if (!greeted && !calm) {
    const r = split.getBoundingClientRect();
    if (r.top < innerHeight * .55 && r.bottom > 0) { greeted = true; sGoal = 74; setTimeout(() => { if (!held && sGoal === 74) sGoal = 28; }, 900); setTimeout(() => { if (!held && sGoal === 28) sGoal = 50; }, 1900); }
  }
  if (Math.abs(sGoal - sx) > .05) setSplit(calm ? sGoal : sx + (sGoal - sx) * ease(held ? 24 : 5));
}

/* ---------- One car, two prices ---------- */
const same = $('#same'), sameStage = $('#sameStage'), PAIR = ['fortuner', 'eclass', 'bmw', 'velar'];
let pair = [];
function compare(k) {
  if (pair.at(-1)?.key === k) return;
  const f = CARS[k].info, first = !pair.length;
  const car = new Car(k, sameStage), home = (sameStage.clientWidth - car.width) / 2;
  pair.forEach(p => p.goal = sameStage.clientWidth + 60);
  car.goal = home; car.place(first ? home : -car.width - 40); pair.push(car);
  if (calm) { pair.slice(0, -1).forEach(p => p.el.remove()); pair = [car]; car.place(home); }
  $('#sameName').textContent = f[2]; $('#rateSelf').textContent = rupee(f[9]); $('#rateDriver').textContent = rupee(f[10]);
  $$('#sameKeys button').forEach((b, i) => b.setAttribute('aria-pressed', PAIR[i] === k));
}
$('#sameKeys').innerHTML = PAIR.map(k => `<button type="button" aria-label="${CARS[k].info[2]}"><img src="assets/cars/${k}.webp" alt=""></button>`).join('');
$$('#sameKeys button').forEach((b, i) => b.onclick = () => compare(PAIR[i]));
compare('fortuner');
function driveSame() {
  pair = pair.filter((p, i) => {
    if (i < pair.length - 1 && p.x > p.goal - 30) { p.el.remove(); return false; }
    const step = (p.goal - p.x) * ease(4);
    if (Math.abs(step) > .02) { p.roll(step); p.place(p.x + step, 0, clamp(-step / 26, -.9, .9)); }
    return true;
  });
}

/* ---------- Pickup points: each sign brings in a car from that counter ---------- */
const points = $('#points'), pStage = $('#pointsStage');
const AT = { 'Ahmedabad SG Highway': 'mini', 'Bengaluru Central': 'velar', 'Delhi Connaught Place': 'thar', 'Mota Varachha, Surat': 'eclass', 'Mumbai Andheri': 'swift', 'Pune Hinjewadi': 'bmw', 'Surat': 'fortuner' };
let pCar, pOld = [], pV = 0;
$('#signs').innerHTML = POINTS.map((p, i) => `<button type="button" data-i="${i}">${p[1]}<span>${p[3]} cars</span></button>`).join('');
$$('#signs button').forEach(b => b.onclick = () => arrive(+b.dataset.i));
function arrive(i) {
  const p = POINTS[i], key = AT[p[1]];
  if (pCar && pCar.key === key) return;
  if (pCar) { pCar.v = 250; pOld.push(pCar); }
  pCar = new Car(key, pStage, true); pCar.el.style.width = `calc(var(--w) * ${pCar.c.size})`; pCar.measure();
  pCar.place(calm ? 1e4 : -pCar.width * 1.2); pV = 0;
  if (calm) { pOld.forEach(c => c.el.remove()); pOld = []; }
  const f = pCar.c.info, a = $('#arrive');
  $('b', a).textContent = f[2]; $('span', a).textContent = `Waiting at ${p[1]}, ${rupee(f[9])} a day`; a.href = `car.html?id=${f[1]}`;
  $$('#signs button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
}
function drivePoints(dt) {
  if (!pCar) arrive(3);
  const vw = innerWidth, home = vw < 820 ? (vw - pCar.width) / 2 : vw - Math.max(vw * .03, (vw - 1500) / 2) - pCar.width - 40;
  const gap = home - pCar.x, move = calm ? gap : gap * (1 - Math.exp(-dt * 2.1));
  const brake = clamp(gap / vw, 0, 1);
  pCar.roll(move); pCar.place(pCar.x + move, 0, gap > 2 && gap < 320 ? Math.sin(gap / 320 * Math.PI) * .8 : -brake * .3);
  pOld = pOld.filter(c => { c.v += 2400 * dt; c.roll(c.v * dt); c.place(c.x + c.v * dt, 0, -1); if (c.x > vw + 60) { c.el.remove(); return false; } return true; });
}

/* ---------- Reviews: one photo opens at a time ---------- */
const SAID = [
  ['Booked a Creta for a weekend trip to Coorg. The car was spotless and pickup took five minutes.', 'Aarav Sharma', 'review-creta', 'Hyundai Creta', '50% 62%'],
  ['Clear invoice and quick deposit refund. The Thar was great fun.', 'Vikram Patel', 'review-thar', 'Mahindra Thar', '50% 62%'],
  ['Took the Innova for a family wedding. Clean, comfortable and no hidden charges.', 'Ananya Reddy', 'review-innova', 'Toyota Innova', '50% 62%'],
  ['The driver was on time, polite and knew every shortcut in Pune. Highly recommend.', 'Rohan Mehta', 'be-driven', 'With a driver', '20% 50%'],
  ['Nexon EV was a joy to drive. Charging tips from the team were really helpful.', 'Sneha Iyer', 'review-nexon', 'Tata Nexon', '50% 62%']
];
const shots = $('#shots');
shots.innerHTML = SAID.map(([q, who, f, car, at]) => `<article class="shot" style="--at:${at}"><img src="assets/photos/${f}.webp" alt="" loading="lazy"><figure class="said"><blockquote>${q}</blockquote><figcaption>${who}, ${car}</figcaption></figure><button type="button" aria-label="Review by ${who}, ${car}"><span>${car}</span></button><i class="bar-fill"></i></article>`).join('');
const say = n => $$('.shot', shots).forEach((s, i) => { s.classList.toggle('on', i === n); $('button', s).setAttribute('aria-expanded', i === n); });
$$('.shot', shots).forEach((s, i) => {
  $('button', s).onclick = () => { shots.classList.add('mine'); say(i); };
  $('.bar-fill', s).onanimationend = () => say((i + 1) % SAID.length);
});
say(0);

/* ---------- FAQ: the picture answers ---------- */
const ASK = [
  ['How do I book a car?', 'Create a free account, verify your email, pick your city and dates, choose a car and confirm. You can have the keys in minutes.', 'ask-book', '50% 60%'],
  ['What documents do I need?', 'A valid driving licence and a government ID. You upload them once and we verify them, so later bookings are instant.', 'ask-documents', '50% 40%'],
  ['Can I book a car with a driver?', 'Yes. Choose “With driver” in the search bar. The driver is included for the full booking and a daily allowance applies.', 'be-driven', '20% 40%'],
  ['How does pricing work?', 'Plans are either a daily rate or a per-km rate with a minimum block. The price is shown before you confirm, with no hidden charges.', 'ask-price', '50% 30%'],
  ['Is there a security deposit?', 'Some cars need a refundable deposit. It is shown at checkout and returned after the return inspection, usually within two days.', 'ask-deposit', '50% 40%']
];
const ask = $('#ask'), askStage = $('#askStage'), askPics = $('#askPics'), askCard = $('#askCard');
askStage.insertAdjacentHTML('beforebegin', ASK.map((a, i) => `<button type="button" aria-controls="askCard" style="order:${i * 2}">${a[0]}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-7-7 7 7-7 7"/></svg></button>`).join(''));
const asks = $$('button', ask);
let asked = -1;
function answer(i) {
  if (i === asked) return;
  const first = asked < 0, [q, a, f, at] = ASK[i], im = new Image(); asked = i;
  asks.forEach((b, k) => b.setAttribute('aria-expanded', k === i));
  askStage.style.order = i * 2 + 1;   // on phones the answer opens under its question
  $('h3', askCard).textContent = q; $('p', askCard).textContent = a;
  im.alt = ''; im.style.setProperty('--at', at); im.style.setProperty('--cy', (i + .5) * 20 + '%'); im.src = `assets/photos/${f}.webp`;
  const show = () => { if (asked !== i) return; if (!first) im.className = 'in'; askPics.append(im); if (first || calm) while (askPics.firstChild !== im) askPics.firstChild.remove(); };
  im.onanimationend = e => { if (e.animationName === 'open') while (askPics.firstChild !== im) askPics.firstChild.remove(); };
  im.decode().then(show, show);
  if (!first) { askCard.classList.remove('up'); void askCard.offsetWidth; askCard.classList.add('up'); }
}
asks.forEach((b, i) => b.onclick = () => answer(i));
answer(0);

run(hero, driveHero); run(trip, (dt, t) => driveTrip(t)); run(moods, (dt, t) => { if (!calm) driveCabin(t); }); run(split, driveSplit);
run(points, drivePoints); run(shots); run(same, () => { if (!calm) driveSame(); });
onSize(() => { sizeHero(); [tripCar, pCar, ...pair].forEach(c => c?.measure()); if (pair.length) { const p = pair.at(-1); p.goal = (sameStage.clientWidth - p.width) / 2; if (calm) p.place(p.goal); } });
choose('mini', true);
document.fonts?.ready.then(sizeHero);

/* The stage changes car by itself until the visitor takes over */
if (!calm) setInterval(() => {
  if (touched || document.hidden || !seen.has(hero) || scrollY > innerHeight * .5) return;
  const k = HERO_CARS; choose(k[(k.indexOf(current.key) + 1) % k.length]);
}, 9000);

/* ---------- Booking ---------- */
$('#loc').insertAdjacentHTML('beforeend', POINTS.map(p => `<option value="${slug(p[1])}">${p[1]}</option>`).join(''));
dates($('#from'), $('#to'));
$('#book').onsubmit = e => {
  e.preventDefault();
  location.href = `cars.html?${new URLSearchParams([...new FormData(e.target)].filter(([, v]) => v))}`;
};

/* ---------- Fleet ---------- */
const TYPES = [['', 'All'], ['suv', 'SUV'], ['luxury', 'Luxury'], ['sedan', 'Sedan'], ['hatchback', 'Hatchback'], ['muv', 'MUV'], ['electric', 'Electric'], ['traveller', 'Traveller']];
let type = '', all = false;
function showFleet() {
  const list = FLEET.filter(f => !type || f[4] === type), cut = !type && !all;
  $('#grid').innerHTML = (cut ? list.slice(0, 8) : list).map(f => card(f)).join('');
  $('#more').hidden = !cut;
  $$('#filters button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === type));
}
$('#filters').innerHTML = TYPES.map(([k, n]) => `<button type="button" data-t="${k}">${n}</button>`).join('');
$('#filters').onclick = e => { const b = e.target.closest('button'); if (b) { type = b.dataset.t; showFleet(); } };
$('#more').onclick = () => { all = true; showFleet(); $$('#grid a')[8]?.focus({ preventScroll: true }); };
showFleet();
})();
