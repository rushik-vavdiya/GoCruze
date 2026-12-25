(() => {
  'use strict';
  const { WORLD, CAR, LEVELS, moverAt, hit, drive, parkState, startCar } = window.Parking;
  const byId = id => document.getElementById(id);
  const canvas = byId('lot'), ctx = canvas.getContext('2d');
  const ui = Object.fromEntries(['stage', 'hint', 'clock', 'levelName', 'levelNumber', 'menuButton', 'restartButton', 'overlay', 'cardEyebrow', 'cardTitle', 'cardStars', 'cardText', 'levelGrid', 'mainButton', 'otherButton'].map(id => [id, byId(id)]));

  const STORE = 'gocruze-parking-v2';
  const STEP = 1 / 120;
  const TOP = { go: 80, back: 60 }, PICKUP = 110, BRAKE = 300, STEER_RATE = 2.8;
  const HOLD_TO_PARK = 0.7;

  /* ---------- saved progress: best stars per level ---------- */
  let best = [];
  try { const saved = JSON.parse(localStorage.getItem(STORE)); if (Array.isArray(saved)) best = saved; } catch { /* storage blocked: play without saving */ }
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(best)); } catch { /* ignore */ } };
  const unlocked = i => i === 0 || best[i - 1] > 0;
  const firstOpen = () => { const i = LEVELS.findIndex((_, n) => !best[n]); return i < 0 ? 0 : i; };

  /* ---------- state ---------- */
  let index = firstOpen(), level, car, speed, steer, mode, clock, used, started, held, crash, action = null, other = null;
  const pressed = { left: new Set(), right: new Set(), go: new Set(), back: new Set() };
  const isDown = name => pressed[name].size > 0;

  function releaseAll() {
    for (const set of Object.values(pressed)) set.clear();
    for (const button of document.querySelectorAll('[data-control]')) button.classList.remove('down');
  }
  function load(i) {
    index = i;
    level = LEVELS[i];
    car = startCar(level);
    speed = steer = clock = used = held = 0;
    started = false;
    crash = null;
    releaseAll();
    ui.levelName.textContent = level.name;
    ui.levelNumber.textContent = `Level ${i + 1} of ${LEVELS.length}`;
    updateClock();
  }

  /* ---------- cards ---------- */
  function card({ eyebrow, title, text, stars = 0, main, onMain, second = 'All levels', onSecond = menu, grid = false }) {
    ui.cardEyebrow.textContent = eyebrow;
    ui.cardTitle.textContent = title;
    ui.cardText.textContent = text;
    ui.cardStars.hidden = !stars;
    ui.cardStars.innerHTML = '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i>';
    ui.cardStars.setAttribute('aria-label', `${stars} of 3 stars`);
    ui.levelGrid.hidden = !grid;
    ui.mainButton.textContent = main;
    ui.otherButton.textContent = second;
    ui.otherButton.hidden = !second;
    action = onMain;
    other = onSecond;
    ui.overlay.hidden = false;
    ui.overlay.scrollTop = 0;
    ui.hint.textContent = '';
    releaseAll();
  }
  function intro(i) {
    load(i);
    mode = 'intro';
    card({ eyebrow: `Level ${i + 1}`, title: level.name, text: `${level.tip} You have ${level.limit} seconds. Touch a road divider or a car and you are out.${matchMedia('(pointer: fine)').matches ? ' Drive with the arrow keys or W A S D.' : ''}`, main: 'Start', onMain: play });
  }
  function play() {
    mode = 'running';
    ui.overlay.hidden = true;
    ui.hint.textContent = started ? '' : level.tip;
    ui.mainButton.blur();
    window.focus();
  }
  function retry() { load(index); play(); }
  function pause() {
    if (mode !== 'running') return;
    mode = 'paused';
    card({ eyebrow: `Level ${index + 1}`, title: 'Paused', text: 'Your car is waiting.', main: 'Continue', onMain: play });
  }
  function menu() {
    mode = 'menu';
    const total = best.reduce((sum, n) => sum + (n || 0), 0);
    ui.levelGrid.replaceChildren(...LEVELS.map((item, i) => {
      const button = document.createElement('button');
      const stars = best[i] || 0;
      button.type = 'button';
      button.disabled = !unlocked(i);
      button.className = i === index ? 'current' : '';
      button.setAttribute('aria-label', `Level ${i + 1}, ${item.name}${unlocked(i) ? `, ${stars} stars` : ', locked'}`);
      button.innerHTML = `${i + 1}<small>${unlocked(i) ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒'}</small>`;
      button.addEventListener('click', () => intro(i));
      return button;
    }));
    card({ eyebrow: 'GoCruze Parking', title: 'Choose a level', text: `${total} of ${LEVELS.length * 3} stars collected.`, grid: true, main: `Play level ${index + 1}`, onMain: () => intro(index), second: '' });
  }
  function out(what) {
    mode = 'out';
    crash = what;
    speed = 0;
    releaseAll();
    ui.hint.textContent = what === 'time' ? 'Time up!' : `Out! You touched a ${what}.`;
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(120);
    const at = index;
    setTimeout(() => {
      if (mode !== 'out' || index !== at || crash !== what) return;
      card({ eyebrow: `Level ${index + 1}`, title: 'Out!', text: what === 'time' ? 'The time ran out.' : `You touched a ${what}.`, main: 'Try again', onMain: retry });
    }, 600);
  }
  function parkedCar() {
    mode = 'won';
    speed = 0;
    const stars = used <= level.par ? 3 : used <= level.par * 1.6 ? 2 : 1;
    best[index] = Math.max(best[index] || 0, stars);
    save();
    const last = index === LEVELS.length - 1;
    card({
      eyebrow: `Level ${index + 1} complete`, title: last ? 'Valet master!' : 'Parked!', stars,
      text: `${used.toFixed(1)} seconds. ${stars < 3 ? `Finish in ${level.par} seconds for three stars.` : 'A perfect park.'}`,
      main: last ? 'Choose a level' : 'Next level', onMain: last ? menu : () => intro(index + 1),
      second: 'Play again', onSecond: retry
    });
  }

  /* ---------- one fixed step of the game ---------- */
  function update(dt) {
    clock += dt;
    const turn = (isDown('right') ? 1 : 0) - (isDown('left') ? 1 : 0);
    const want = turn * CAR.maxSteer, change = STEER_RATE * dt * (turn ? 1 : 1.6);
    steer += Math.max(-change, Math.min(change, want - steer));

    const gear = isDown('go') === isDown('back') ? 0 : isDown('go') ? 1 : -1;
    const target = gear > 0 ? TOP.go : gear < 0 ? -TOP.back : 0;
    const rate = gear === 0 || speed * gear < 0 ? BRAKE : PICKUP;
    speed += Math.max(-rate * dt, Math.min(rate * dt, target - speed));

    if (!started && gear) { started = true; ui.hint.textContent = ''; }
    if (started) used += dt;
    if (speed) car = drive(car, speed * dt, steer);

    const touched = hit(level, car, clock);
    if (touched) return out(touched);
    if (used >= level.limit) return out('time');

    const park = parkState(level, car);
    const still = Math.abs(speed) < 4;
    if (park.inside && park.aligned && still) {
      held += dt;
      if (held >= HOLD_TO_PARK) return parkedCar();
    } else held = 0;

    let hint = started ? '' : level.tip;
    if (park.inside) hint = !park.aligned ? (level.bay.face === null ? 'Straighten up' : 'Wrong way round: follow the arrow') : still ? 'Hold still…' : 'Now stop';
    if (ui.hint.textContent !== hint) ui.hint.textContent = hint;
  }

  /* ---------- drawing ---------- */
  let view = { scale: 1, x: 0, y: 0, dpr: 1 };
  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    const scale = Math.min(rect.width / WORLD.w, rect.height / WORLD.h);
    view = { scale, x: (rect.width - WORLD.w * scale) / 2, y: (rect.height - WORLD.h * scale) / 2, dpr };
    draw();
  }
  function rounded(x, y, w, h, r, fill) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function placed(x, y, a, paint) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    paint();
    ctx.restore();
  }
  function stripes(x, y, w, h) {
    ctx.save();
    rounded(x, y, w, h, 3, '#ffb900');
    ctx.clip();
    ctx.strokeStyle = '#16171b';
    ctx.lineWidth = 7;
    for (let i = x - h; i < x + w + h; i += 18) { ctx.beginPath(); ctx.moveTo(i, y + h); ctx.lineTo(i + h, y); ctx.stroke(); }
    ctx.restore();
  }
  function drawCar(x, y, a, colour, mine, wheelAngle = 0) {
    const w = CAR.w, h = CAR.h, half = CAR.base / 2;
    placed(x, y, a, () => {
      rounded(-w / 2 + 3, -h / 2 + 4, w, h, 9, 'rgba(0,0,0,.3)');
      for (const [wx, wy, turn] of [[-1, -1, wheelAngle], [1, -1, wheelAngle], [-1, 1, 0], [1, 1, 0]]) {
        placed(wx * (w / 2 - 3.5), wy * half, turn, () => rounded(-3.5, -7, 7, 14, 2, '#08090b'));
      }
      rounded(-w / 2 + 1, -h / 2, w - 2, h, 9, colour);
      rounded(-w / 2 + 4.5, -13, w - 9, 11, 4, '#1d2430');
      rounded(-w / 2 + 4.5, 16, w - 9, 7, 3, '#1d2430');
      rounded(-w / 2 + 5, -1, w - 10, 16, 3, 'rgba(255,255,255,.22)');
      const braking = mine && (isDown('back') || Math.abs(speed) < 1);
      for (const side of [-1, 1]) {
        rounded(side * 9 - 3.5, -h / 2 + 1, 7, 4, 2, '#fff7d1');
        rounded(side * 9 - 3.5, h / 2 - 4, 7, 3, 1.5, braking ? '#ff2b2b' : '#8d1b1b');
      }
      if (mine) { ctx.strokeStyle = '#16171b'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -h / 2 + 6); ctx.lineTo(0, -15); ctx.stroke(); }
    });
  }
  const COLOURS = ['#d7dae0', '#3f6fd8', '#c63a32', '#2f8f6a', '#7a5bc4'];
  function draw() {
    if (!level || !canvas.width) return;
    const k = view.scale * view.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#16171b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, view.x * view.dpr, view.y * view.dpr);

    /* grass, then the dividers, then the road on top so a divider remains only along its edges */
    ctx.fillStyle = '#24402f';
    ctx.fillRect(0, 0, WORLD.w, WORLD.h);
    ctx.fillStyle = 'rgba(255,255,255,.07)';
    for (let i = 0; i < 260; i++) ctx.fillRect((i * 97) % (WORLD.w - 2), (i * 57) % (WORLD.h - 2), 2, 2);
    for (const [l, t, r, d] of level.road) stripes(l - 8, t - 8, r - l + 16, d - t + 16);
    ctx.fillStyle = '#454952';
    for (const [l, t, r, d] of level.road) ctx.fillRect(l, t, r - l, d - t);
    /* broken centre line along each stretch */
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 12]);
    for (const [l, t, r, d] of level.road) {
      const w = r - l, h = d - t;
      if (Math.min(w, h) > 130 || Math.max(w, h) < 190) continue;
      ctx.beginPath();
      if (w > h) { ctx.moveTo(l + 14, t + h / 2); ctx.lineTo(r - 14, t + h / 2); }
      else { ctx.moveTo(l + w / 2, t + 14); ctx.lineTo(l + w / 2, d - 14); }
      ctx.stroke();
    }
    ctx.setLineDash([]);

    /* target bay */
    const b = level.bay, park = parkState(level, car);
    const good = park.inside && park.aligned;
    placed(b.x, b.y, b.a, () => {
      rounded(-b.w / 2, -b.h / 2, b.w, b.h, 4, good ? 'rgba(62,207,120,.35)' : 'rgba(255,185,0,.2)');
      ctx.strokeStyle = good ? '#3ecf78' : '#ffb900';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.setLineDash([]);
    });
    /* a P, or an arrow when the car must face one way */
    placed(b.x, b.y, b.face === null ? 0 : b.face, () => {
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.textAlign = 'center';
      ctx.font = '800 26px system-ui, sans-serif';
      if (b.face === null) { ctx.fillText('P', 0, 9); return; }
      ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(14, -6); ctx.lineTo(5, -6); ctx.lineTo(5, 22); ctx.lineTo(-5, 22); ctx.lineTo(-5, -6); ctx.lineTo(-14, -6); ctx.closePath(); ctx.fill();
    });

    for (const p of level.cars) drawCar(p.x, p.y, p.a, COLOURS[p.color]);
    for (const c of level.cones) {
      rounded(c.x - 6, c.y - 6, 12, 12, 3, '#b84a10');
      ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.arc(c.x, c.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c.x, c.y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    for (const m of level.movers) {
      const now = moverAt(m, clock);
      if (Math.min(m.w, m.h) < 20) stripes(now.x - m.w / 2, now.y - m.h / 2, m.w, m.h);
      /* a car driving sideways: drawn along its direction of travel */
      else drawCar(now.x, now.y, Math.cos((clock / m.period + m.phase) * Math.PI * 2) >= 0 ? Math.PI / 2 : -Math.PI / 2, '#c63a32');
    }
    drawCar(car.x, car.y, car.a, '#ffb900', true, steer);

    if (held > 0) {
      ctx.strokeStyle = '#3ecf78'; ctx.lineWidth = 5; ctx.beginPath();
      ctx.arc(car.x, car.y, 40, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, held / HOLD_TO_PARK)); ctx.stroke();
    }
    if (crash && crash !== 'time') {
      ctx.strokeStyle = '#ff4133'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(car.x, car.y, 42, 0, Math.PI * 2); ctx.stroke();
    }
  }
  function updateClock() {
    const left = String(Math.max(0, Math.ceil(level.limit - used)));
    if (ui.clock.textContent !== left) ui.clock.textContent = left;
    ui.clock.classList.toggle('low', left <= 10);
  }

  /* ---------- loop: fixed steps so every screen plays at the same speed ---------- */
  let last = 0, spare = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    spare += Math.min(0.1, last ? (now - last) / 1000 : 0);
    last = now;
    while (spare >= STEP) {
      if (mode === 'running') update(STEP);
      spare -= STEP;
    }
    updateClock();
    draw();
  }

  /* ---------- controls: touch, mouse and keyboard ---------- */
  for (const button of document.querySelectorAll('[data-control]')) {
    const name = button.dataset.control;
    const release = event => {
      pressed[name].delete(event.pointerId);
      if (!isDown(name)) button.classList.remove('down');
    };
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      if (mode !== 'running') return;
      try { button.setPointerCapture(event.pointerId); } catch { /* pointer already gone */ }
      pressed[name].add(event.pointerId);
      button.classList.add('down');
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release);
  }
  const KEYS = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowup: 'go', w: 'go', arrowdown: 'back', s: 'back' };
  addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (KEYS[key]) { event.preventDefault(); if (mode === 'running') pressed[KEYS[key]].add(key); }
    else if (key === 'r' && !event.repeat && mode !== 'menu') retry();
    else if ((key === 'p' || key === ' ') && !event.repeat && event.target.tagName !== 'BUTTON') {
      event.preventDefault();
      if (mode === 'running') pause(); else if (mode === 'paused') play();
    } else if (key === 'escape' && window.parent !== window) {
      /* the site closes the panel on Escape, but it cannot hear keys pressed inside this frame */
      window.parent.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    }
  });
  addEventListener('keyup', event => { const key = event.key.toLowerCase(); if (KEYS[key]) pressed[KEYS[key]].delete(key); });
  addEventListener('blur', () => { releaseAll(); pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  document.addEventListener('contextmenu', event => event.preventDefault());

  ui.mainButton.addEventListener('click', () => action && action());
  ui.otherButton.addEventListener('click', () => other && other());
  ui.menuButton.addEventListener('click', menu);
  ui.restartButton.addEventListener('click', () => intro(index));

  if (window.ResizeObserver) new ResizeObserver(resize).observe(ui.stage);
  addEventListener('resize', resize);
  intro(index);
  resize();
  requestAnimationFrame(frame);
})();
