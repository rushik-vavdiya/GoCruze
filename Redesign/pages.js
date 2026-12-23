/* Inner pages. Each page names itself in <body data-page="…"> and only that part runs. */
(() => {
const { $, $$, calm, clamp, ease, rupee, CARS, Car, paint, shift, moveRoad, TILE, run, onSize, card, cap, slug, esc, today, day, dates, heroes, PACKS, packPrice, summon } = GC;
document.documentElement.classList.add('js');
const query = new URLSearchParams(location.search), page = document.body.dataset.page;
const bySlug = k => FLEET.find(f => f[1] === k);
const cutout = k => Object.keys(CARS).find(c => CARS[c].row === k);
const KINDS = [['suv', 'SUV', 'fortuner'], ['luxury', 'Luxury', 'velar'], ['sedan', 'Sedan'], ['hatchback', 'Hatchback', 'swift'], ['muv', 'MUV'], ['electric', 'Electric'], ['traveller', 'Traveller']];
const TEL = '+91 80000 00000';
const note = text => LIVE ? '' : `<p class="demo">Preview: ${text}</p>`;
const ARROW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'm15 4-8 8 8 8' : 'm9 4 8 8-8 8'}"/></svg>`;

/* ---------- Forms: one set of checks ---------- */
const OK = {
  name: v => v.trim().length < 2 ? 'Enter your name' : '',
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Enter a valid email',
  phone: v => /^\+?[1-9]\d{9,14}$/.test(v.replace(/[\s()-]/g, '')) ? '' : 'Enter a valid phone number, for example +91 98765 43210',
  password: v => v.length < 8 ? 'Password must be at least 8 characters' : !/[A-Za-z]/.test(v) ? 'Password must contain a letter' : !/\d/.test(v) ? 'Password must contain a number' : '',
  need: text => v => String(v).trim().length < 2 ? text : '',
  future: text => v => !v ? text : v < today ? 'Date cannot be in the past' : ''
};
const val = el => el.type === 'checkbox' ? el.checked : el.value;
function complain(el, text) {
  let box = el.parentElement; while (!$('.err', box)) box = box.parentElement;
  const out = $('.err', box);
  out.id ||= 'e' + Math.random().toString(36).slice(2, 8);
  out.textContent = text; el.setAttribute('aria-invalid', !!text); el.setAttribute('aria-describedby', out.id);
}
/* rules: { fieldName: value => message or '' } */
function check(form, rules) {
  let first = null;
  for (const k in rules) {
    const el = form.elements[k], text = rules[k](val(el)); complain(el, text);
    if (text) first ||= el;
  }
  first?.focus(); return !first;
}
document.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') complain(e.target, ''); });
async function busy(btn, job) {
  const t = btn.textContent; btn.disabled = true; btn.textContent = 'Please wait…';
  try { return await job(); }
  catch (e) { const p = document.createElement('p'); p.className = 'err'; p.setAttribute('role', 'alert'); p.textContent = `That didn’t go through. Try again, or call us on ${TEL}.`; btn.after(p); setTimeout(() => p.remove(), 8000); }
  finally { btn.disabled = false; btn.textContent = t; }
}
function finish(el, html) { el.innerHTML = `<div class="done" tabindex="-1">${html}</div>`; const d = $('.done', el); d.focus({ preventScroll: true }); if (d.getBoundingClientRect().top < 90 || d.getBoundingClientRect().top > innerHeight * .7) scrollTo({ top: d.getBoundingClientRect().top + scrollY - 160, behavior: calm ? 'auto' : 'smooth' }); }
/* people who are signed in don't type their details twice */
function prefill(form) { const u = Store.get('user'); if (u) for (const k of ['name', 'email', 'phone']) if (form.elements[k] && !form.elements[k].value) form.elements[k].value = u[k] || ''; }
function filePick(input, done) {
  input.addEventListener('change', () => {
    const f = input.files[0]; if (!f) return;
    const bad = !['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(f.type) ? 'File must be JPG, PNG, WEBP or PDF' : f.size > 5242880 ? 'File must be under 5 MB' : '';
    done(bad ? null : f, bad);
  });
}
const safeNext = () => { const n = query.get('next') || ''; return /^[a-z-]+\.html(\?[\w=&%-]*)?$/.test(n) ? n : 'bookings.html'; };

/* ---------- Saved cars ---------- */
const saved = () => Store.get('saved', []);
const heart = k => `<button type="button" class="heart" data-save="${k}" aria-pressed="${saved().includes(k)}" aria-label="Save ${esc(bySlug(k)[2])}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.3 3.5 9.2A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.4c0 6.100-8.500 11.300-8.500 11.300Z"/></svg></button>`;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-save]'); if (!b) return;
  const k = b.dataset.save, on = b.getAttribute('aria-pressed') !== 'true';
  Store.set('saved', on ? [...saved(), k] : saved().filter(x => x !== k)); b.setAttribute('aria-pressed', on);
  if (page === 'saved') PAGES.saved();
});
const tile = (f, q, by) => `<div class="card">${card(f, q, by)}${heart(f[1])}</div>`;

/* ---------- Bookings ---------- */
const bookings = () => Store.get('bookings', []);
const nights = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5) + 1;
function price(plan, days, km = 0) {
  const [kind, rate, min, allow] = plan;
  const ride = kind === 'daily' ? rate * days : Math.max(min || rate, Math.round(km * rate));
  return { ride, allow: allow * days, total: ride + allow * days };
}
const planText = p => `${rupee(p[1])} ${p[0] === 'daily' ? 'a day' : 'per km'}`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* Dust under the rotor: puffs are pushed out along the ground, curl up, grow and thin out.
   Half of them are drawn behind the helicopter and half in front. */
function dust(root) {
  const R = .5, layers = $$('canvas.dust', root).map(c => ({ c, g: c.getContext('2d') })), bits = []; let w = 0, h = 0, due = 0, grit = 0, wet = false;
  const puffs = [[232, 204, 160], [206, 172, 126], [178, 146, 106]].flatMap(rgb => [0, 1].map(() => {
    const s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d');
    for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28, d = Math.random() ** .6 * 44, r = 6 + Math.random() * 14, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${rgb},.3)`); f.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = f; g.fillRect(0, 0, 128, 128); }
    return s;
  }));
  const size = () => { w = root.clientWidth; h = root.offsetHeight; layers.forEach(l => { l.c.width = w * R; l.c.height = h * R; }); };
  size(); onSize(size);
  return (dt, x, ground, wide, power) => {
    due += power * dt * 50; grit += power * dt * 60;
    while (due > 1) { due--;
      const side = Math.random() < .5 ? -1 : 1, front = Math.random() < .5, v = .55 + Math.random() * .9;
      bits.push({ x: x + side * Math.random() * wide * .3, y: ground + (front ? 1 : -1) * Math.random() * wide * .035, vx: side * v * wide * .75, vy: -Math.random() * wide * .05, s: wide * (.09 + Math.random() * .09), grow: wide * (.12 + Math.random() * .17), a: (.34 + Math.random() * .3) * (.45 + power * .55), t: 0, life: 1.5 + Math.random() * 1.7, r: Math.random() * 6.28, vr: side * (.3 + Math.random() * .9), p: puffs[Math.random() * puffs.length | 0], front }); }
    while (grit > 1) { grit--; const side = Math.random() < .5 ? -1 : 1; bits.push({ x: x + side * Math.random() * wide * .3, y: ground + Math.random() * 6, vx: side * wide * (.9 + Math.random() * 1.2), vy: -wide * Math.random() * .32, t: 0, life: .35 + Math.random() * .6, a: .7, grit: 1 + Math.random() * 1.8, front: Math.random() < .6 }); }
    if (!bits.length && !wet) return;
    wet = bits.length > 0; layers.forEach(l => { l.g.setTransform(1, 0, 0, 1, 0, 0); l.g.clearRect(0, 0, l.c.width, l.c.height); });
    for (let i = bits.length; i--;) {
      const b = bits[i]; b.t += dt; const k = b.t / b.life; if (k >= 1) { bits.splice(i, 1); continue; }
      const g = layers[b.front ? 1 : 0].g; b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.grit) { b.vy += wide * .7 * dt; g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = b.a * (1 - k); g.fillStyle = '#8d6d45'; g.fillRect(b.x, Math.min(b.y, ground + 14), b.grit * 2.4, b.grit); continue; }
      /* the wash dies away from the rotor, then warm air lifts what is left */
      const drag = Math.exp(-dt * 1.5); b.vx *= drag; b.vy = b.vy * drag - wide * .036 * dt * (1 + k * 2); b.s += b.grow * dt * (1 - k * .5); b.r += b.vr * dt;
      g.globalAlpha = b.a * Math.min(1, k * 7) * (1 - k) ** 1.4; const c = Math.cos(b.r) * R, n = Math.sin(b.r) * R;
      g.setTransform(c, n, -n * .7, c * .7, b.x * R, (b.y - b.s * .22) * R); g.drawImage(b.p, -b.s, -b.s, b.s * 2, b.s * 2);
    }
  };
}

/* a stretch of road with a car that scroll drives across */
function strip(el, key) {
  el.innerHTML = '<div class="road"><div class="lane"></div></div>'; const c = new Car(key, el); let x = null;
  run(el, () => {
    const r = el.getBoundingClientRect(), p = clamp((innerHeight - r.top) / (innerHeight + r.height)), goal = calm ? (innerWidth - c.width) / 2 : -c.width + p * (innerWidth + c.width);
    if (x === null) x = goal; const s = (goal - x) * (calm ? 1 : ease(6)); x += s; c.roll(s); c.place(x, 0, clamp(-s / 30, -.8, .8));
  });
  onSize(() => c.measure());
}

const PAGES = {
  /* ==================== All cars ==================== */
  cars() {
    const form = $('#sift'), out = $('#grid'), sort = $('#sort'), KEYS = ['category', 'location', 'fuel', 'transmission', 'seats', 'drive', 'search'];
    const opt = (el, list) => el.insertAdjacentHTML('beforeend', list.map(([v, n]) => `<option value="${v}">${n}</option>`).join(''));
    opt(form.location, POINTS.map(p => [slug(p[1]), p[1]]));
    const s = Object.fromEntries(KEYS.map(k => [k, query.get(k) || '']));
    if (!KINDS.some(k => k[0] === s.category)) s.category = '';
    const kinds = $('#kinds'); kinds.innerHTML = [['', 'All cars'], ...KINDS].map(([k, n]) => `<button type="button" data-k="${k}">${n}</button>`).join('');
    const from = query.get('from') || '', to = query.get('to') || '';
    const LABEL = { category: v => KINDS.find(k => k[0] === v)[1], location: v => POINTS.find(p => slug(p[1]) === v)?.[1] || v, fuel: cap, transmission: cap, seats: v => `${v} or more seats`, drive: v => v === 'driver' ? 'With driver' : 'Self drive', search: v => `“${v}”` };
    function show(first) {
      const words = s.search.toLowerCase().trim();
      const list = FLEET.filter(f => (!s.category || f[4] === s.category) && (!s.location || slug(f[5]) === s.location) && (!s.fuel || f[6] === s.fuel) && (!s.transmission || f[7] === s.transmission) &&
        (!s.seats || f[8] >= +s.seats) && (!s.drive || (s.drive === 'driver' ? f[10] : f[9])) &&
        (!words || `${f[2]} ${f[4]} ${f[5]} ${POINTS.find(p => p[1] === f[5])[2]}`.toLowerCase().includes(words)));
      const cost = f => (s.drive === 'driver' ? f[10] : f[9]) || f[10];
      if (sort.value === 'price-low') list.sort((a, b) => cost(a) - cost(b));
      if (sort.value === 'price-high') list.sort((a, b) => cost(b) - cost(a));
      if (sort.value === 'name') list.sort((a, b) => a[2].localeCompare(b[2]));
      const q = new URLSearchParams(); for (const [k, v] of [['drive', s.drive], ['from', from], ['to', to]]) if (v) q.set(k, v);
      out.innerHTML = list.map(f => tile(f, q.size ? '&' + q : '', s.drive)).join('') || `<div class="none"><h2>No cars match these filters</h2><p>Remove a filter, or call us on ${TEL} and we’ll find one for you.</p><button type="button" class="btn big" id="wipe">Clear all filters</button></div>`;
      $('#count').textContent = `${plural(list.length, 'car')} ready for you`;
      const on = KEYS.filter(k => s[k]);
      $('#chips').innerHTML = on.map(k => `<button type="button" data-k="${k}" aria-label="Remove filter ${esc(LABEL[k](s[k]))}">${esc(LABEL[k](s[k]))}</button>`).join('');
      for (const k of ['location', 'fuel', 'transmission', 'seats']) form[k].value = s[k];
      $$('#kinds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === s.category));
      $$('.f-drive button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === s.drive));
      $('#dates').innerHTML = from ? `For ${day(from)}${to ? ` to ${day(to)}` : ''}` : '';
      if ($('#find').value !== s.search) $('#find').value = s.search;
      if (!first) { const u = new URLSearchParams(on.map(k => [k, s[k]])); if (from) u.set('from', from); if (to) u.set('to', to); history.replaceState(null, '', u.size ? '?' + u : location.pathname); }
      const key = KINDS.find(k => k[0] === s.category)?.[2]; if (key) heroes[0].set(key);
    }
    const set = (k, v) => { s[k] = v; show(); };
    form.onchange = e => set(e.target.name, e.target.value);
    form.onsubmit = e => e.preventDefault();
    $$('.f-drive button').forEach(b => b.onclick = () => set('drive', b.dataset.v));
    kinds.onclick = e => { const b = e.target.closest('button'); if (b) set('category', b.dataset.k); };
    $('#chips').onclick = e => { const b = e.target.closest('button'); if (b) set(b.dataset.k, ''); };
    out.onclick = e => { if (e.target.id === 'wipe') { KEYS.forEach(k => s[k] = ''); show(); } };
    let wait; $('#find').oninput = e => { clearTimeout(wait); wait = setTimeout(() => set('search', e.target.value), 200); };
    $('.search').onsubmit = e => { e.preventDefault(); $('#list').scrollIntoView(); };
    sort.onchange = () => show();
    if (innerWidth > 1240) $('.sift').open = true;
    show(true);
  },

  /* ==================== One car ==================== */
  car() {
    const f = bySlug(query.get('id')) || FLEET.find(x => x[0] === query.get('id')), box = $('#car');
    if (!f) { box.innerHTML = '<div class="none"><h1>Car not found</h1><p>This car may have been removed, or the link is incorrect.</p><a class="btn big" href="cars.html">See all cars</a></div>'; $('#strip').hidden = true; return; }
    const d = DETAILS[f[1]], p = POINTS.find(x => x[1] === f[5]), [lng, lat] = p[4];
    const pic = (i, w) => `https://res.cloudinary.com/daitaksve/image/upload/f_auto,q_auto:good,c_limit,w_${w}/${d.pics[i]}`;
    document.title = `${f[2]} on rent in ${p[2]} | GoCruze`;
    $('#crumb').textContent = f[2];
    $('#gal').innerHTML = `<div class="gal-main"><img class="shot1" src="${pic(0, 1600)}" alt="${f[2]}, photo 1" fetchpriority="high"><button type="button" class="zoom" aria-label="Open photo full screen"></button>
      <button type="button" class="arrow l" aria-label="Previous photo">${ARROW(-1)}</button><button type="button" class="arrow r" aria-label="Next photo">${ARROW(1)}</button><span class="count"></span></div>
      <div class="thumbs">${d.pics.map((_, i) => `<button type="button" aria-label="Show photo ${i + 1}"><img src="${pic(i, 320)}" alt="" loading="lazy"></button>`).join('')}</div>`;
    $('#info').innerHTML = `<div class="car-head"><div><h1>${f[2]}</h1><p>${KINDS.find(k => k[0] === f[4])[1]}, ${f[3]}. Pick up at ${f[5]}.</p></div><div class="row"><span class="plate" title="Number plate">${d.reg}</span><span style="position:relative;width:46px">${heart(f[1])}</span></div></div>
      <dl class="spec"><div><dt>Seats</dt><dd>${f[8]}</dd></div><div><dt>Fuel</dt><dd>${cap(f[6])}</dd></div><div><dt>Gearbox</dt><dd>${cap(f[7])}</dd></div><div><dt>Colour</dt><dd>${d.colour}</dd></div></dl>
      <div class="car-text"><h2>About this car</h2><p>${d.about}</p><h2>What is included</h2><ul class="ticks">${d.has.map(x => `<li>${x}</li>`).join('')}</ul>
      <h2>Pickup location</h2><div class="banner"><div><h3>${p[1]}</h3><p>${p[2]}, India. Open daily, 7 am to 10 pm.</p></div><a class="btn big line" target="_blank" rel="noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}">Get directions</a></div></div>`;

    /* gallery: arrows, thumbs, swipe, keys, full screen */
    let at = 0; const main = $('.gal-main'), view = $('#view');
    const mark = () => { $('.count').textContent = `${at + 1} / ${d.pics.length}`; $$('.thumbs button').forEach((b, i) => b.setAttribute('aria-current', i === at)); };
    function go(i, dir = i > at ? 1 : -1) {
      i = (i + d.pics.length) % d.pics.length; if (i === at) return; at = i; mark();
      if (view.open) $('img', view).src = pic(at, 2000);
      const im = new Image(); im.className = `shot1 ${dir > 0 ? 'next' : 'prev'}`; im.alt = `${f[2]}, photo ${i + 1}`; im.src = pic(i, 1600);
      const put = () => { if (at !== i) return; $('.zoom', main).before(im); const old = $$('.shot1', main).slice(0, -1); if (calm) old.forEach(o => o.remove()); else im.onanimationend = () => old.forEach(o => o.remove()); };
      im.decode().then(put, put);
    }
    mark();
    $('.arrow.l').onclick = () => go(at - 1, -1); $('.arrow.r').onclick = () => go(at + 1, 1);
    $$('.thumbs button').forEach((b, i) => b.onclick = () => go(i));
    let sx = 0, swiped = false; main.addEventListener('touchstart', e => { sx = e.touches[0].clientX; swiped = false; }, { passive: true });
    main.addEventListener('touchend', e => { const g = e.changedTouches[0].clientX - sx; if (Math.abs(g) > 40) { swiped = true; go(at + (g < 0 ? 1 : -1), g < 0 ? 1 : -1); } });
    $('.zoom').onclick = () => { if (swiped) { swiped = false; return; } $('img', view).src = pic(at, 2000); view.showModal(); };
    $('.shut', view).onclick = () => view.close(); $('.arrow.l', view).onclick = () => go(at - 1, -1); $('.arrow.r', view).onclick = () => go(at + 1, 1);
    view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(at - 1, -1); if (e.key === 'ArrowRight') go(at + 1, 1); });

    /* booking */
    const form = $('#buy'), ways = Object.keys(d.plans), user = Store.get('user');
    let by = ways.includes(query.get('drive')) ? query.get('drive') : ways[0], plan = 0;
    if (ways.length > 1) { $('#mode').innerHTML = ways.map(w => `<label><input type="radio" name="by" value="${w}"${w === by ? ' checked' : ''}><span>${w === 'self' ? 'Self drive' : 'With driver'}</span></label>`).join(''); } else $('#mode').outerHTML = `<p class="hint">${by === 'driver' ? 'This car always comes with a driver.' : 'This car is for self drive.'}</p>`;
    dates(form.from, form.to); const okDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && v >= today;
    if (okDate(query.get('from'))) { form.from.value = query.get('from'); form.to.min = form.from.value; if (query.get('to') >= form.from.value) form.to.value = query.get('to'); }
    for (let h = 7; h <= 22; h++) for (const m of ['00', '30']) if (h < 22 || m === '00') form.time.add(new Option(`${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`, `${String(h).padStart(2, '0')}:${m}`, false, h === 10 && m === '00'));
    const clash = () => form.from.value && form.to.value && bookings().some(b => b.car === f[1] && b.status === 'confirmed' && b.from <= form.to.value && b.to >= form.from.value);
    const papers = () => { const x = Store.get('docs', {}); return !!(x.licence && x.idProof); };
    function plans() {
      plan = 0; $('#plans').innerHTML = d.plans[by].map((x, i) => `<label><input type="radio" name="plan" value="${i}"${i ? '' : ' checked'}><b>${rupee(x[1])}</b>${x[0] === 'daily' ? 'a day' : `per km, from ${rupee(x[2])}`}</label>`).join('');
      $('#address').hidden = by !== 'driver'; total();
    }
    function total() {
      const x = d.plans[by][plan], ok = form.from.value && form.to.value, n = ok ? nights(form.from.value, form.to.value) : 0, km = Math.max(0, +form.km.value || 0), c = price(x, n, km);
      $('#kmBox').hidden = x[0] !== 'perKm';
      $('#sum').innerHTML = !ok ? '' : (x[0] === 'daily' ? `<div><dt>${rupee(x[1])} × ${plural(n, 'day')}</dt><dd>${rupee(c.ride)}</dd></div>` : `${km ? `<div><dt>${km} km × ${rupee(x[1])}</dt><dd>${rupee(km * x[1])}</dd></div>` : ''}<div><dt>Minimum charge</dt><dd>${rupee(x[2] || x[1])}</dd></div>`) +
        (c.allow ? `<div><dt>Driver allowance × ${plural(n, 'day')}</dt><dd>${rupee(c.allow)}</dd></div>` : '') + `<div class="tot"><dt>${x[0] === 'daily' ? 'Total' : 'Estimate'}</dt><dd>${rupee(c.total)}</dd></div>` + (x[0] === 'perKm' ? '<p class="hint">The final bill depends on the kilometres driven.</p>' : '');
      $('#clash').textContent = clash() ? 'You already have this car booked on some of these days.' : '';
      $('#papers').hidden = !(user && by === 'self' && !papers());
      $('#barPrice').innerHTML = `<b>${rupee(x[1])}</b> ${x[0] === 'daily' ? 'a day' : 'per km'}`;
    }
    form.addEventListener('change', e => { if (e.target.name === 'by') { by = e.target.value; plans(); } else { if (e.target.name === 'plan') plan = +e.target.value; total(); } });
    form.km.oninput = total; plans();
    $('#go').textContent = user ? 'Book now' : 'Sign in to book';
    form.onsubmit = async e => {
      e.preventDefault();
      const q = new URLSearchParams({ id: f[1], drive: by, from: form.from.value, to: form.to.value });
      if (!check(form, { from: v => v ? '' : 'Choose a pickup date', to: v => v ? '' : 'Choose a return date', ...(by === 'driver' ? { address: OK.need('Enter where the driver should pick you up') } : {}) }) || clash()) return;
      if (!user) { location.href = `login.html?next=${encodeURIComponent('car.html?' + q)}`; return; }
      if (by === 'self' && !papers()) { $('#papers').hidden = false; $('#papers a').focus(); return; }
      const x = d.plans[by][plan], n = nights(form.from.value, form.to.value), km = Math.max(0, +form.km.value || 0);
      const b = { id: Date.now().toString(36).slice(-6).toUpperCase(), car: f[1], from: form.from.value, to: form.to.value, days: n, by, plan: x, km, time: form.time.value, address: by === 'driver' ? form.address.value : '', note: form.note.value, total: price(x, n, km).total, status: 'confirmed', made: today };
      if (await busy($('#go'), () => send('booking', b))) { Store.set('bookings', [b, ...bookings()]); location.href = `booking-success.html?id=${b.id}`; }
    };
    /* phone bar hides while the form itself is on screen */
    new IntersectionObserver(([x]) => $('#phoneBuy').classList.toggle('hide', x.isIntersecting)).observe(form);
    const key = cutout(f[1]); if (key) strip($('#strip'), key); else $('#strip').hidden = true;
    const like = FLEET.filter(x => x !== f && x[4] === f[4]), rest = FLEET.filter(x => x[4] !== f[4] && Math.abs((x[9] || x[10]) - (f[9] || f[10])) < 3000);
    $('#similar').innerHTML = [...like, ...rest, ...FLEET.filter(x => x !== f)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 4).map(x => tile(x)).join('');
  },

  /* ==================== Locations ==================== */
  locations() {
    const hour = +new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }), open = hour >= 7 && hour < 22;
    $('#open').textContent = open ? 'Open now, until 10 pm' : 'Closed now, opens at 7 am';
    const STATE = { Ahmedabad: 'Gujarat', Surat: 'Gujarat', Bengaluru: 'Karnataka', 'New Delhi': 'Delhi', Mumbai: 'Maharashtra', Pune: 'Maharashtra' };
    const states = [...new Set(POINTS.map(p => STATE[p[2]]))]; let state = '', words = '', on = POINTS[0];
    const route = p => `https://www.google.com/maps/dir/?api=1&destination=${p[4][1]},${p[4][0]}`;
    $('#states').innerHTML = ['', ...states].map(s => `<button type="button" data-s="${s}">${s || 'All states'}</button>`).join('');
    let shown = null;
    function show() {
      const list = POINTS.filter(p => (!state || STATE[p[2]] === state) && (!words || `${p[1]} ${p[2]} ${STATE[p[2]]}`.toLowerCase().includes(words)));
      if (!list.includes(on)) on = list[0];
      $('#places').innerHTML = list.map(p => `<li class="place${p === on ? ' on' : ''}"><button type="button" data-i="${POINTS.indexOf(p)}" aria-pressed="${p === on}"><h3>${p[1]}</h3><p>${p[2]}, ${STATE[p[2]]}. ${plural(p[3], 'car')} ready.</p></button><div class="row"><a class="btn" href="cars.html?location=${slug(p[1])}">View cars</a><a class="btn line" target="_blank" rel="noreferrer" href="${route(p)}">Directions</a></div></li>`).join('') || '<li class="none"><h3>No locations found</h3><p>Try a different search or choose another state.</p></li>';
      $$('#states button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === state));
      $('.map').hidden = !on;
      if (on && on !== shown) { shown = on; $('#frame').src = `https://maps.google.com/maps?q=${on[4][1]},${on[4][0]}&z=14&output=embed`; $('#frame').title = `Map of ${on[1]}`; $('#tag h3').textContent = on[1]; $('#tag p').textContent = `${on[2]}, ${STATE[on[2]]}`; $('#tag a').href = route(on); }
    }
    $('#states').onclick = e => { const b = e.target.closest('button'); if (b) { state = b.dataset.s; show(); } };
    $('#places').onclick = e => { const b = e.target.closest('button'); if (b) { on = POINTS[b.dataset.i]; show(); $(`#places [data-i="${b.dataset.i}"]`).focus({ preventScroll: true }); if (innerWidth <= 820) $('.map').scrollIntoView(); } };
    $('#find').oninput = e => { words = e.target.value.toLowerCase().trim(); show(); };
    $('.search').onsubmit = e => { e.preventDefault(); $('#points').scrollIntoView(); };
    show();
  },

  /* ==================== Wedding convoy ==================== */
  convoy() {
    const form = $('#order'), stage = $('#conStage'); let pick = 1;
    $('#packs').innerHTML = PACKS.map((p, i) => `<label><input type="radio" name="pack" value="${i}"><b>${p[0]}</b>${p[3].length} cars<br>${rupee(packPrice(p))} a day</label>`).join('');
    form.date.min = today;
    function sum() {
      const p = PACKS[pick], n = clamp(Math.round(+form.days.value) || 1, 1, 5), total = packPrice(p) * n;
      $('#sideName').textContent = p[0]; $('#sideLine').textContent = `${p[3].length} cars, ${plural(n, 'day')}`; $('#sidePrice').textContent = rupee(total);
      $('#sideSum').innerHTML = `<div><dt>Advance (30%)</dt><dd>${rupee(Math.round(total * .3))}</dd></div><div><dt>Date</dt><dd>${form.date.value ? day(form.date.value) : 'Not chosen'}</dd></div><div><dt>Pickup</dt><dd>${esc(form.pickup.value) || 'Not added'}</dd></div>`;
    }
    stage.addEventListener('pack', e => { pick = e.detail; form.pack.value = pick; sum(); });
    form.addEventListener('input', e => { if (e.target.name === 'pack') summon(+e.target.value); sum(); });
    form.pack.value = pick; prefill(form); sum();
    form.onsubmit = async e => {
      e.preventDefault();
      if (!check(form, { days: v => +v >= 1 && +v <= 5 ? '' : 'Between 1 and 5 days', name: OK.name, phone: OK.phone, email: OK.email, date: OK.future('Choose the wedding date'), city: OK.need('Enter the city'), pickup: OK.need('Enter the pickup point'), agree: v => v ? '' : 'Please accept the conditions' })) return;
      if (await busy($('[type=submit]', form), () => send('convoy', Object.fromEntries(new FormData(form))))) finish($('#orderBox'), `<h2>${LIVE ? 'Booking request sent' : 'Your request is ready'}</h2><p class="lead">We confirm the cars and send a final quote by email. For urgent dates call ${TEL}.</p>${note('this form is not connected yet, so nothing was sent to GoCruze.')}<a class="btn big" href="index.html">Back to home</a>`);
    };
  },

  /* ==================== Helicopter ==================== */
  helicopter() {
    const FLY = [
      ['Wedding Entry', '10 to 15 min', 150000, 'Takeoff from a nearby helipad, landing at the venue lawn.', ['One-way flight, up to 3 passengers', 'Ground crew and safety briefing', 'A photographer can fly along (counts as a passenger)', 'Red-carpet landing coordination'], 'heli-lawn', '62% 60%'],
      ['Entry + Vidaai', '2 flights, same day', 275000, 'Grand arrival for the groom or bride, and a send-off after the ceremony.', ['Two one-way flights, up to 3 passengers each', 'Helicopter waits at the venue between flights', 'Ground crew and safety briefing', 'Flower-petal shower pass, if the operator and venue approve'], 'heli-ready', '40% 70%'],
      ['Scenic Round Trip', '30 min', 320000, 'A scenic loop around the city or coast for the couple and family.', ['Round trip, up to 4 passengers', 'Ground crew and safety briefing', 'Pre-wedding photo flight option'], 'heli-cabin', '60% 50%']
    ];
    const form = $('#order'), sky = $('#sky'), heli = $('#heli'), tilt = $('.heli-tilt', heli), rotor = $('.rotor', heli), tail = $('.tail', heli), blow = calm ? null : dust(sky), shade = $('#shade');
    let pick = -1, x = 0, y = 0, top = 300, floor = 0, vx = 0, vy = 0, lean = 0, W = 500, spin = 1, turn = 0, step = 0, clock = 0, plan = [];
    const size = () => { W = heli.offsetWidth; top = Math.max(60, sky.offsetHeight - heli.offsetHeight * 1.12 - parseFloat(getComputedStyle(heli).bottom)); floor = sky.offsetHeight - parseFloat(getComputedStyle(heli).bottom) - 6; };
    /* each plan is a list of [x as a share of the screen, height as a share of the stage, seconds to stay] */
    const PLAN = [[[.5, 0, 1e9]], [[.5, 0, 4], [1.5, .62, 0], [-.6, .5, 0]], [[1.6, .5, 0], [-.7, .42, 0]]];
    /* skids over the H, with the tail kept on the screen */
    const home = () => Math.max(innerWidth / 2 - W * .6, Math.min(8, innerWidth / 2 - W / 2));
    const spot = () => { const s = plan[step]; return [s[1] ? s[0] * innerWidth - W / 2 : home(), s[1] * 1.6 * top, s[2]]; };
    function choose(i) {
      if (i === pick) return; const first = pick < 0; pick = i; const f = FLY[i];
      $$('#flyTabs button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
      $('#flyName').textContent = f[0]; $('#flyLine').textContent = `${f[3]} ${f[1]}.`; $('#flyPrice').textContent = rupee(f[2]); $('#flyHas').innerHTML = f[4].map(t => `<li>${t}</li>`).join('');
      const im = new Image(); im.alt = ''; im.src = `assets/photos/${f[5]}.webp`; im.style.objectPosition = f[6]; const box = $('#flyPic'); box.append(im); if (box.children.length > 1) setTimeout(() => { while (box.firstChild !== im && im.isConnected) box.firstChild.remove(); }, 750);
      plan = PLAN[i]; step = 0; clock = 0; form.pack.value = i;
      if (first) { x = -W * 1.2; y = top; } if (calm) { x = home(); y = 0; draw(); }
      sum();
    }
    const draw = () => { heli.style.transform = `translate3d(${x}px,${-y}px,0)`; tilt.style.transform = `rotate(${lean}deg)`; const h = clamp(y / 420); shade.style.transform = `translateX(${x}px) scale(${1 - h * .45})`; shade.style.opacity = .85 - h * .7; };
    $('#flyTabs').innerHTML = FLY.map(f => `<button type="button">${f[0]}<span>${f[1]}, ${rupee(f[2])}</span></button>`).join('');
    $$('#flyTabs button').forEach((b, i) => b.onclick = () => choose(i));
    $('#packs').innerHTML = FLY.map((f, i) => `<label><input type="radio" name="pack" value="${i}"><b>${f[0]}</b>${f[1]}<br>${rupee(f[2])}</label>`).join('');
    run(sky, (dt, t) => {
      if (calm) return;
      const [gx, gy, stay] = spot(), far = Math.abs(gx - x), landing = plan[step][1] === 0;
      /* come in level, then sink onto the pad */
      const hold = landing ? clamp((far - 40) / (innerWidth * .5)) * top : gy;
      const cruise = plan[step][2] ? 1e4 : innerWidth * .34;
      vx += (clamp((gx - x) * .9, -cruise, cruise) - vx) * ease(1.6); x += vx * dt;
      vy += (clamp((hold - y) * 1.1, -150, 170) - vy) * ease(2); y = Math.max(0, y + vy * dt);
      const down = y < 1.5 && far < 6; spin += ((down ? .55 : 1) - spin) * ease(.8);
      lean += ((down ? 0 : clamp(vx / innerWidth * 14, -5, 9) - vy * .012) - lean) * ease(2.4);
      if (stay ? down && (clock += dt) > stay : far < innerWidth * .03) { clock = 0; step = (step + 1) % plan.length; if (gx > innerWidth) { x = -W * 1.25; vx = innerWidth * .2; } }
      turn += dt * 15 * spin; rotor.style.transform = `rotateX(84.5deg) rotate(${-turn}rad)`; tail.style.transform = `scaleX(.45) rotate(${turn * 1.7}rad)`;
      /* strongest just before the wheels touch, then it settles */
      blow(dt, x + W * .6, floor, W, down ? clamp(1 - clock / 1.6) * .8 : clamp(1.05 - y / (top * .8)) ** 1.5);
      const y0 = y; if (!down) y += Math.sin(t * 2.1) * 2.4; draw(); y = y0;
    });
    onSize(size); size();
    form.date.min = today;
    function sum() {
      const f = FLY[pick]; $('#sideName').textContent = f[0]; $('#sideLine').textContent = f[1]; $('#sidePrice').textContent = rupee(f[2]);
      $('#sideSum').innerHTML = `<div><dt>Advance (50%)</dt><dd>${rupee(f[2] / 2)}</dd></div><div><dt>Date</dt><dd>${form.date.value ? day(form.date.value) : 'Not chosen'}</dd></div><div><dt>Venue</dt><dd>${esc(form.venue.value) || 'Not added'}</dd></div><div><dt>Passengers</dt><dd>${esc(form.people.value)}</dd></div>`;
    }
    form.addEventListener('input', e => { if (e.target.name === 'pack') choose(+e.target.value); sum(); });
    choose(0); prefill(form); sum();
    form.onsubmit = async e => {
      e.preventDefault();
      const seats = pick === 2 ? 4 : 3;
      if (!check(form, { people: v => Number.isInteger(+v) && +v >= 1 && +v <= seats ? '' : `This flight takes 1 to ${seats} passengers`, name: OK.name, phone: OK.phone, email: OK.email, date: OK.future('Choose the wedding date'), city: OK.need('Enter the city'), venue: OK.need('Enter the venue name'), agree: v => v ? '' : 'Please accept the conditions' })) return;
      if (await busy($('[type=submit]', form), () => send('helicopter', Object.fromEntries(new FormData(form))))) finish($('#orderBox'), `<h2>${LIVE ? 'Booking request sent' : 'Your request is ready'}</h2><p class="lead">We check the landing site and send a quote to your email. For urgent dates call ${TEL}.</p>${note('this form is not connected yet, so nothing was sent to GoCruze.')}<a class="btn big" href="index.html">Back to home</a>`);
    };
  },

  /* ==================== Drive with us ==================== */
  drive() {
    const form = $('#apply'); let file = null;
    form.base.insertAdjacentHTML('beforeend', POINTS.map(p => `<option>${p[1]}</option>`).join('')); form.expiry.min = today;
    filePick(form.licence, (f, bad) => { file = f; complain(form.licence, bad); $('.drop b').textContent = f ? f.name : 'Choose a photo or PDF'; $('.drop').classList.toggle('has', !!f); });
    const sent = () => finish($('#applyBox'), `<h2>Application under review</h2><p class="lead">We check your licence, usually within 2 days. You can start taking trips once it is verified.</p>${note('this form is not connected yet, so your details and licence were not sent.')}<a class="btn big" href="index.html">Back to home</a>`);
    form.onsubmit = async e => {
      e.preventDefault();
      const ok = check(form, { number: v => v.trim().length < 5 ? 'Enter your licence number' : '', expiry: v => !v ? 'Enter the expiry date' : v < today ? 'Your licence has expired' : '', years: v => v === '' || (+v >= 0 && +v <= 60) ? '' : 'Between 0 and 60 years', base: v => v ? '' : 'Choose a location' });
      if (!file) { complain(form.licence, 'Upload your licence'); if (ok) form.licence.focus(); return; }
      if (ok && await busy($('[type=submit]', form), () => send('driver', new FormData(form)))) sent();
    };
  },

  /* ==================== About ==================== */
  about() {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .35 });
    $$('.vows li').forEach(l => io.observe(l));
    const nums = $('.numbers'), up = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; up.disconnect(); if (calm) return; const t0 = performance.now();
      (function f(now) { const k = clamp((now - t0) / 1100), q = 1 - (1 - k) ** 3; $$('dd', nums).forEach(d => d.textContent = (+d.dataset.n * q).toFixed(d.dataset.n.includes('.') ? 1 : 0)); if (k < 1) requestAnimationFrame(f); })(t0);
    }, { threshold: .4 }); up.observe(nums);
  },

  /* ==================== Contact ==================== */
  contact() {
    const form = $('#write'); prefill(form); let topic = 'Booking';
    const mark = () => $$('#topics button').forEach(b => b.setAttribute('aria-pressed', b.textContent === topic));
    $('#topics').onclick = e => { if (e.target.closest('button')) { topic = e.target.textContent; mark(); } }; mark();
    form.onsubmit = async e => {
      e.preventDefault();
      if (!check(form, { name: OK.name, email: OK.email, phone: v => v ? OK.phone(v) : '', message: v => v.trim().length < 10 ? 'Write at least 10 characters' : '' })) return;
      if (await busy($('[type=submit]', form), () => send('contact', { topic, ...Object.fromEntries(new FormData(form)) }))) finish($('#writeBox'), `<h2>${LIVE ? 'Message sent' : 'Your message is ready'}</h2><p class="lead">Our team replies by email, usually within 24 hours.</p>${note('this form is not connected yet, so nothing was sent to GoCruze.')}<a class="btn big" href="contact.html">Write another message</a>`);
    };
  },

  /* ==================== FAQ ==================== */
  faq() {
    const QA = [
      ['Booking', 'ask-book', [['How do I book a car?', 'Create a free account, verify your email, pick your city and dates, choose a car and confirm. You can have the keys in minutes.'], ['What documents do I need?', 'A valid driving licence and a government ID. You upload them once and we verify them, so later bookings are instant.'], ['Can I book a car with a driver?', 'Yes. Choose “With driver” in the search bar. The driver is included for the full booking and a daily allowance applies.']]],
      ['Pricing and payment', 'ask-price', [['How does pricing work?', 'Plans are either a daily rate or a per-km rate with a minimum block. The price is shown before you confirm, with no hidden charges.'], ['Is there a security deposit?', 'Some cars need a refundable deposit. It is shown at checkout and returned after the return inspection, usually within two days.'], ['Is insurance included?', 'Yes. Comprehensive cover is included in every rental price.']]],
      ['On the trip', 'drive-self', [['What if I need to cancel?', 'You can cancel free of charge before the cancellation window shown on your booking. After that a small fee may apply.'], ['What happens if the car breaks down?', 'Call our 24/7 support line. We will arrange roadside help or a replacement car as fast as we can.'], ['Can I return the car to another location?', 'Return to a different pickup point is possible on selected cars. Ask support before you book.']]],
      ['Driving with us', 'be-driven', [['How do I become a driver?', 'Open the “Drive with us” page, submit your licence details and a photo or PDF of your licence. We verify it, usually within two days.'], ['How long does verification take?', 'Usually up to two working days. You can see the status on the same page at any time.']]]
    ];
    let group = '', words = '', shownPic = '';
    const picture = f => { if (f === shownPic) return; shownPic = f; const im = new Image(), box = $('#qaPic'); im.alt = ''; im.src = `assets/photos/${f}.webp`; if (box.children.length) im.className = 'in'; box.append(im); setTimeout(() => { while (box.children.length > 1) box.firstChild.remove(); }, 750); };
    $('#groups').innerHTML = ['', ...QA.map(g => g[0])].map(g => `<button type="button" data-g="${g}">${g || 'All topics'}</button>`).join('');
    function show() {
      const list = QA.filter(g => !group || g[0] === group).map(g => [g[0], g[1], g[2].filter(q => !words || q.join(' ').toLowerCase().includes(words))]).filter(g => g[2].length);
      $('#qa').innerHTML = list.map((g, i) => `<section data-pic="${g[1]}"><h2>${g[0]}</h2>${g[2].map((q, k) => `<details class="fold" name="faq"${i + k ? '' : ' open'}><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('')}</section>`).join('') || `<div class="none"><h2>No matching questions</h2><p>Try different words, or ask our team directly on ${TEL}.</p></div>`;
      $$('#groups button').forEach(b => b.setAttribute('aria-pressed', b.dataset.g === group));
      $$('#qa details').forEach(d => d.addEventListener('toggle', () => { if (d.open) picture(d.parentNode.dataset.pic); }));
      if (list[0]) picture(list[0][1]);
    }
    $('#groups').onclick = e => { const b = e.target.closest('button'); if (b) { group = b.dataset.g; show(); } };
    $('#find').oninput = e => { words = e.target.value.toLowerCase().trim(); show(); };
    $('.search').onsubmit = e => { e.preventDefault(); $('#answers').scrollIntoView(); };
    show();
  },

  /* ==================== Sign in, sign up, reset, verify ==================== */
  auth() {
    /* the car on the left moves further along the road with every field that is filled in correctly */
    const scene = $('.auth .ph'), stage = $('.stage', scene), c = new Car(scene.dataset.drives, stage, scene.dataset.scene === 'bmw'); let goal = .06, x = null, leaving = false, odo = 0;
    const layers = $$('.layer', scene); layers.forEach(l => paint(l, l.classList[1])); c.el.style.width = `calc(var(--w) * ${c.c.size})`; c.measure();
    run(scene, (dt, t) => {
      const room = scene.clientWidth, g = leaving ? room + 80 : room * .04 + goal * (room * .92 - c.width);
      if (x === null) x = calm ? g : -c.width; const s = (g - x) * (calm ? 1 : ease(leaving ? 3.4 : 2.4)), v = calm ? 0 : 260 * dt; x += s; odo += v;
      if (!calm) { layers.forEach(l => shift(l, odo * l.dataset.speed, TILE)); moveRoad(scene, odo); }
      c.roll(s + v); c.place(x, calm ? 0 : Math.sin(t * 9) * .6, clamp(-s / 14, -.9, .9));
    });
    onSize(() => c.measure());
    const leave = async to => { leaving = true; await new Promise(r => setTimeout(r, calm ? 0 : 750)); location.href = to; };
    $$('[data-eye]').forEach(b => b.onclick = () => { const i = b.closest('.field').querySelector('input'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; });
    const next = query.get('next'); if (next) $$('a[data-keep]').forEach(a => a.href += `?next=${encodeURIComponent(next)}`);
    const hold = (form, rules) => { const f = () => { const k = Object.keys(rules); goal = .06 + .94 * k.filter(n => form.elements[n].value !== '' && !rules[n](val(form.elements[n]))).length / k.length; }; form.addEventListener('input', f); f(); };
    const meter = i => { const out = $('.meter', i.closest('.field')); i.addEventListener('input', () => { const v = i.value, n = (v.length >= 8) + (/[A-Z]/.test(v) && /[a-z]/.test(v)) + /\d/.test(v) + (/[^A-Za-z0-9]/.test(v) || v.length >= 12); out.style.setProperty('--c', ['#c3261a', '#c3261a', '#e09a00', '#1b8a5a', '#0b6b43'][n]); $$('i', out).forEach((b, k) => b.classList.toggle('on', !!v && k < n)); }); };
    const digits = box => { const all = $$('input', box);
      box.addEventListener('input', e => { const i = all.indexOf(e.target), d = e.target.value.replace(/\D/g, ''); e.target.value = d.slice(-1); if (d.length > 1) [...d].slice(0, 6 - i).forEach((ch, k) => all[i + k].value = ch); if (d) all[Math.min(5, i + d.length)].focus(); });
      box.addEventListener('keydown', e => { const i = all.indexOf(e.target); if (e.key === 'Backspace' && !e.target.value && i) { all[i - 1].value = ''; all[i - 1].focus(); } if (e.key === 'ArrowLeft') all[i - 1]?.focus(); if (e.key === 'ArrowRight') all[i + 1]?.focus(); });
      return () => all.map(i => i.value).join(''); };
    const enter = u => Store.set('user', { since: today, ...u });

    const login = $('#login'), reg = $('#register'), ask = $('#forgot'), reset = $('#reset'), verify = $('#verify');
    if (login) {
      const rules = { email: OK.email, password: v => v ? '' : 'Enter your password' }; hold(login, rules);
      login.onsubmit = async e => { e.preventDefault(); if (check(login, rules) && await busy($('[type=submit]', login), () => send('login', {}))) { const m = login.email.value.trim(); enter({ name: m.split('@')[0], email: m, phone: '' }); leave(safeNext()); } };
    }
    if (reg) {
      const rules = { name: OK.name, email: OK.email, phone: OK.phone, password: OK.password, again: v => v && v === reg.password.value ? '' : 'Passwords don’t match' }; hold(reg, rules); meter(reg.password);
      reg.onsubmit = async e => { e.preventDefault(); if (check(reg, { ...rules, agree: v => v ? '' : 'Please accept the terms to continue' }) && await busy($('[type=submit]', reg), () => send('register', {}))) { Store.set('pending', { name: reg.name.value.trim(), email: reg.email.value.trim(), phone: reg.phone.value.trim() }); leave('verify-email.html' + (next ? `?next=${encodeURIComponent(next)}` : '')); } };
    }
    if (verify) {
      const p = Store.get('pending'), code = digits($('.code', verify)); if (p) $('#sentTo').textContent = p.email;
      verify.addEventListener('input', () => { goal = .06 + .94 * code().length / 6; $('.err', verify).textContent = ''; });
      verify.onsubmit = async e => { e.preventDefault(); if (code().length < 6) { $('.err', verify).textContent = 'Enter all 6 digits'; return; } if (await busy($('[type=submit]', verify), () => send('verify', {}))) { enter({ ...(p || { name: 'Guest', email: '', phone: '' }), verified: true }); leave(safeNext()); } };
    }
    if (ask) {
      hold(ask, { email: OK.email });
      ask.onsubmit = async e => { e.preventDefault(); if (check(ask, { email: OK.email }) && await busy($('[type=submit]', ask), () => send('forgot', {}))) { $('#stepOne').hidden = true; $('#stepTwo').hidden = false; $('#sentTo').textContent = ask.email.value; $('.code input').focus(); goal = .4; } };
      const code = digits($('.code', reset)); meter(reset.password);
      reset.onsubmit = async e => { e.preventDefault(); const bad = code().length < 6; $('#codeErr').textContent = bad ? 'Enter all 6 digits' : ''; if (!check(reset, { password: OK.password, again: v => v && v === reset.password.value ? '' : 'Passwords don’t match' }) || bad) return; if (await busy($('[type=submit]', reset), () => send('reset', {}))) leave('login.html'); };
    }
    const again = $('#again'); if (again) again.onclick = () => { let n = 60; again.disabled = true; const t = setInterval(() => { again.textContent = `Send again in ${--n}s`; if (n <= 0) { clearInterval(t); again.disabled = false; again.textContent = 'Send a new code'; } }, 1000); again.textContent = 'Send again in 60s'; send('resend', {}); };
  },

  /* ==================== My trips ==================== */
  bookings() {
    const TABS = [['upcoming', 'Upcoming'], ['past', 'Past'], ['cancelled', 'Cancelled']]; let tab = TABS.some(t => t[0] === query.get('tab')) ? query.get('tab') : 'upcoming', doomed = null;
    const of = t => bookings().filter(b => t === 'cancelled' ? b.status === 'cancelled' : b.status !== 'cancelled' && (t === 'upcoming' ? b.to >= today : b.to < today));
    function show() {
      $('#tabs').innerHTML = TABS.map(t => `<button type="button" data-t="${t[0]}" aria-pressed="${t[0] === tab}">${t[1]} (${of(t[0]).length})</button>`).join('');
      const EMPTY = { upcoming: ['No upcoming trips', 'Find a car and book it in a few minutes.'], past: ['No past trips', 'Trips you have finished will show here.'], cancelled: ['No cancelled bookings', 'Bookings you cancel will show here.'] }[tab];
      $('#trips').innerHTML = of(tab).map(b => { const f = bySlug(b.car); return `<li class="tripl"><img src="assets/fleet/${f[1]}.webp" alt="" width="900" height="600"><div><span class="state${b.status === 'cancelled' ? ' off' : ''}">${cap(b.status)}</span><h3 style="margin-top:.6rem"><a href="car.html?id=${f[1]}">${f[2]}</a></h3><p class="when">${day(b.from)} to ${day(b.to)}, ${plural(b.days, 'day')}</p><p>${b.by === 'driver' ? 'With driver' : 'Self drive'}, pickup at ${f[5]}, ${b.time}. Booking ${b.id}. Pay at our office.</p></div>
        <div class="money"><b>${rupee(b.total)}</b><a class="btn line" href="invoice.html?id=${b.id}">View invoice</a>${tab === 'upcoming' ? `<button type="button" class="linkish" data-x="${b.id}">Cancel booking</button>` : ''}</div></li>`; }).join('') || `<li class="none"><h2>${EMPTY[0]}</h2><p>${EMPTY[1]}</p>${tab === 'upcoming' ? '<a class="btn big" href="cars.html">Browse cars</a>' : ''}</li>`;
    }
    $('#tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; show(); } };
    const box = $('#sure');
    $('#trips').onclick = e => { const b = e.target.closest('[data-x]'); if (!b) return; doomed = bookings().find(x => x.id === b.dataset.x); $('#sureText').textContent = `${bySlug(doomed.car)[2]}, ${day(doomed.from)} to ${day(doomed.to)}, ${rupee(doomed.total)}. The dates will become available to other customers.`; box.showModal(); };
    $('#keep').onclick = () => box.close();
    $('#drop').onclick = async () => { await busy($('#drop'), () => send('cancel', { id: doomed.id })); Store.set('bookings', bookings().map(b => b.id === doomed.id ? { ...b, status: 'cancelled' } : b)); box.close(); show(); };
    show();
  },
  success() {
    const b = bookings().find(x => x.id === query.get('id')); if (!b) { $('#ticket').className = 'none'; $('#ticket').innerHTML = '<h2>Your bookings</h2><p>Open My trips to see your confirmed bookings.</p><a class="btn big" href="bookings.html">View my trips</a>'; return; }
    const f = bySlug(b.car), key = cutout(b.car); if (key) heroes[0].set(key);
    $('#ref').textContent = `Booking reference ${b.id}`;
    $('#ticket').innerHTML = `<img src="assets/fleet/${f[1]}.webp" alt="${f[2]}" width="900" height="600"><div><h2>${f[2]}</h2><dl class="sum"><div><dt>Dates</dt><dd>${day(b.from)} to ${day(b.to)}</dd></div><div><dt>Pickup</dt><dd>${f[5]}</dd></div><div><dt>Pickup time</dt><dd>${b.time}</dd></div><div><dt>How you travel</dt><dd>${b.by === 'driver' ? 'With driver' : 'Self drive'}</dd></div><div class="tot"><dt>${b.plan[0] === 'perKm' ? 'Estimate' : 'Total'}</dt><dd>${rupee(b.total)}</dd></div></dl>${note('this booking is saved in this browser only. No car has been reserved.')}</div>`;
  },
  invoice() {
    const b = bookings().find(x => x.id === query.get('id')), bill = $('#bill'); if (!b) { bill.innerHTML = '<p>Booking not found.</p><p><a href="bookings.html">Back to my trips</a></p>'; $('#print').hidden = true; return; }
    const f = bySlug(b.car), u = Store.get('user') || {}, c = price(b.plan, b.days, b.km), line = (a, z, k = '') => `<div${k}><dt>${a}</dt><dd>${z}</dd></div>`;
    $('#lines').innerHTML = `<dl>${line('Receipt no', b.id)}${line('Date', day(b.made))}${line('Customer', esc(u.name || ''))}${u.phone ? line('Phone', esc(u.phone)) : ''}</dl>
      <dl>${line('Car', f[2])}${line('Number plate', DETAILS[f[1]].reg)}${line('Travel', b.by === 'driver' ? 'With driver' : 'Self drive')}${line('Pickup', day(b.from))}${line('Return due', day(b.to))}</dl>
      <dl>${b.plan[0] === 'daily' ? line(`${plural(b.days, 'day')} × ${rupee(b.plan[1])}`, rupee(c.ride)) : line(b.km ? `Trip, about ${b.km} km` : 'Trip (minimum)', rupee(c.ride))}${c.allow ? line('Driver allowance', rupee(c.allow)) : ''}</dl>
      <dl>${line(b.plan[0] === 'daily' ? 'Total' : 'Estimate', rupee(b.total), ' class="tot"')}${line('Paid', rupee(0))}${line(b.status === 'cancelled' ? 'Cancelled' : 'Balance due', b.status === 'cancelled' ? rupee(0) : rupee(b.total))}</dl>`;
    $('#print').onclick = () => print();
  },
  documents() {
    const KIND = [['licence', 'Driving licence', 'Front side, clear photo or PDF. Needed for self drive.'], ['idProof', 'ID proof', 'Aadhaar, passport or voter ID. Needed for self drive.']];
    function show() {
      const has = Store.get('docs', {}), n = KIND.filter(k => has[k[0]]).length; $('#docState').textContent = n === 2 ? 'Both documents added. You can book self-drive cars.' : `${n} of 2 documents added.`;
      $('#docs').innerHTML = KIND.map(([k, t, x]) => `<section class="panel"><div class="top2"><h2>${t}</h2>${has[k] ? '<span class="state wait">Waiting for check</span>' : ''}</div><p>${x}</p><div class="field"><label class="drop${has[k] ? ' has' : ''}"><input type="file" name="${k}" accept="image/jpeg,image/png,image/webp,application/pdf"><b>${has[k] ? esc(has[k]) : 'Choose a photo or PDF'}</b><span class="hint">${has[k] ? 'Choose a different file' : 'JPG, PNG, WEBP or PDF, up to 5 MB'}</span></label><p class="err" role="alert"></p></div></section>`).join('');
      $$('#docs input').forEach(i => filePick(i, (f, bad) => { if (bad) return complain(i, bad); Store.set('docs', { ...Store.get('docs', {}), [i.name]: f.name }); show(); }));
    }
    show();
  },
  saved() {
    const list = saved().map(bySlug).filter(Boolean);
    $('#grid').innerHTML = list.map(f => tile(f)).join('') || '<div class="none"><h2>No saved cars yet</h2><p>Tap the heart on a car to keep it here.</p><a class="btn big" href="cars.html">Browse cars</a></div>';
  },
  profile() {
    const u = Store.get('user'), out = () => { Store.set('user', null); location.href = 'index.html'; };
    if (!u) { $('#prof').className = 'none'; $('#prof').innerHTML = '<h2>You’re not signed in</h2><p>Sign in to see your details and trips.</p><a class="btn big" href="login.html?next=profile.html">Sign in</a>'; return; }
    $('#who').textContent = u.name; $('#since').textContent = `Member since ${day(u.since)}`;
    const me = $('#me'), pw = $('#pw'); prefill(me); me.email.value = u.email;
    const said = (f, t) => { $('.said-ok', f).textContent = t; setTimeout(() => $('.said-ok', f).textContent = '', 6000); };
    me.onsubmit = async e => { e.preventDefault(); if (check(me, { name: OK.name, phone: OK.phone }) && await busy($('[type=submit]', me), () => send('profile', {}))) { Store.set('user', { ...Store.get('user'), name: me.name.value.trim(), phone: me.phone.value.trim() }); $('#who').textContent = me.name.value.trim(); said(me, LIVE ? 'Saved.' : 'Saved in this browser.'); } };
    pw.onsubmit = async e => { e.preventDefault(); if (check(pw, { old: v => v ? '' : 'Enter your current password', password: OK.password, again: v => v && v === pw.password.value ? '' : 'Passwords don’t match' }) && await busy($('[type=submit]', pw), () => send('password', {}))) { pw.reset(); said(pw, LIVE ? 'Password updated. Other devices are signed out.' : 'Preview: passwords are not stored, so nothing was changed.'); } };
    const a = navigator.userAgent; $('#device').textContent = `${/Edg\//.test(a) ? 'Edge' : /Chrome\//.test(a) ? 'Chrome' : /Firefox\//.test(a) ? 'Firefox' : /Safari\//.test(a) ? 'Safari' : 'Browser'} on ${/Windows/.test(a) ? 'Windows' : /Android/.test(a) ? 'Android' : /iPhone|iPad/.test(a) ? 'iOS' : /Mac OS/.test(a) ? 'macOS' : 'this device'}`;
    $('#out').onclick = out;
    const box = $('#sure'), typed = $('#typed'), go = $('#drop'); $('#kill').onclick = () => { typed.value = ''; go.disabled = true; box.showModal(); }; $('#keep').onclick = () => box.close();
    typed.oninput = () => go.disabled = typed.value !== 'DELETE';
    go.onclick = async () => { await busy(go, () => send('delete', {})); for (const k of ['bookings', 'docs', 'saved', 'pending']) Store.set(k, undefined); out(); };
  }
};
/* pages that belong to a signed-in customer */
if (['bookings', 'documents'].includes(page) && !Store.get('user')) {
  const gate = $('#gate'); gate.innerHTML = `<div class="none"><h2>Sign in to see this page</h2><p>Your ${page === 'bookings' ? 'trips' : 'documents'} are kept with your account.</p><a class="btn big" href="login.html?next=${page}.html">Sign in</a></div>`;
} else PAGES[page]?.();
})();
