(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const canvas = byId('road');
  const ctx = canvas.getContext('2d');
  const ui = Object.fromEntries(['statusText','pauseButton','restartButton','overlay','overlayTitle','overlayText','startButton','notice','speed','gaugeFill','score','distance','stops','misses','approach','health','healthFill','rewards'].map(id => [id, byId(id)]));
  const keys = new Set();
  const MAX_SPEED = 230, FIRST_STOP = 630, STOP_SPACING = 920;
  // Higher score raises the top speed, up to TOP_SPEED_LIMIT.
  const TOP_SPEED_LIMIT = 460;
  const MAX_HEALTH = 100;
  const CONTAINER_TIME = 6;
  const LANES = [-132, 0, 132];
  const scoreOf = () => Math.max(0, Math.floor(state.pos / 7.5) + state.stops * 100 - state.misses * 50 + state.rewards * 25 + state.knocked * 20);
  const speedLimit = () => Math.min(TOP_SPEED_LIMIT, MAX_SPEED + scoreOf() / 4);
  const speedBoost = () => 1 + (speedLimit() - MAX_SPEED) / MAX_SPEED;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const noise = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  let state, lastTime = 0, noticeTimer, edgeTimer = 0, clock = 0, fireHeld = false;
  let view = {w: 1, h: 1, scale: 1, half: 350, playerY: 530};

  function reset() {
    state = {
      mode:'ready', pos:0, x:0, speed:0, lean:0, nextStop:0, held:0, stopDone:false, stops:0, misses:0,
      traffic:[], spawn:0, health:MAX_HEALTH, rewards:0, knocked:0, hitCooldown:0,
      pickups:[], pickupAt:450, containers:[], containerAt:1100,
      police:[], policeAt:7, enemies:[], enemyAt:8,
      bullets:[], enemyBullets:[], fx:[], fireCooldown:0,
      containerTime:0, endReason:''
    };
    keys.clear();
    for (let i = 0; i < 9; i++) addTraffic(245 + i * 180);
    hideNotice();
    updateDashboard();
  }
  function addTraffic(pos) {
    const n = state.spawn++;
    const lane = Math.floor(noise(n + 15) * 3);
    const x = LANES[lane];
    // Keep a new car away from cars already near this spot.
    const blocked = state.traffic.some(car => Math.abs(car.x - x) < 55 && Math.abs(car.pos - pos) < 130);
    if (blocked) pos += 140;
    state.traffic.push({kind:'traffic', pos, x, lane, targetX:x, speed:62 + noise(n + 44) * 53, color:n % 5, avoidCooldown:0, pushed:0});
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const scale = Math.min(canvas.width / 560, canvas.height / 700);
    view = {w:canvas.width, h:canvas.height, scale, half:canvas.width / scale / 2, playerY:canvas.height / scale * .66};
    draw();
  }
  function showNotice(message, kind = '') {
    clearTimeout(noticeTimer);
    ui.notice.textContent = message;
    ui.notice.className = 'notice show ' + kind;
    noticeTimer = setTimeout(hideNotice, 2700);
  }
  function hideNotice() { clearTimeout(noticeTimer); ui.notice.className = 'notice'; }
  function setMode(mode) {
    state.mode = mode;
    keys.clear();
    fireHeld = false;
    document.body.dataset.mode = mode;
    ui.statusText.textContent = {ready:'Ready', running:'On trip', paused:'Paused', crashed:'Trip ended'}[mode];
    ui.pauseButton.disabled = mode === 'ready' || mode === 'crashed';
    ui.pauseButton.textContent = mode === 'paused' ? 'Resume' : 'Pause';
    ui.overlay.hidden = mode === 'running';
    if (mode === 'ready') {
      ui.overlayTitle.textContent = 'Ready for your ride?';
      ui.overlayText.textContent = 'Dodge traffic and wrong-way police, shoot the enemies chasing you, and hit a container truck to restore health. Aim with the mouse and click to fire, or hold F to shoot forward and back.';
      ui.startButton.innerHTML = 'Start your trip <span aria-hidden="true">→</span>';
    } else if (mode === 'paused') {
      ui.overlayTitle.textContent = 'Trip paused';
      ui.overlayText.textContent = 'Your GoCruze trip is on hold.';
      ui.startButton.innerHTML = 'Continue trip <span aria-hidden="true">→</span>';
    } else if (mode === 'crashed') {
      ui.overlayTitle.textContent = 'Trip ended';
      ui.overlayText.textContent = `${state.endReason || 'Your formula car ran out of health.'} Trip score ${scoreOf()}. You drove ${Math.floor(state.pos / 7.5)} m and collected ${state.rewards} reward${state.rewards === 1 ? '' : 's'}.`;
      ui.startButton.innerHTML = 'Start a new trip <span aria-hidden="true">→</span>';
    }
  }
  function start() {
    if (state.mode === 'crashed') reset();
    setMode('running');
    lastTime = 0;
  }
  function togglePause() {
    if (state.mode === 'running') setMode('paused');
    else if (state.mode === 'paused') start();
  }
  function stopPosition() { return FIRST_STOP + state.nextStop * STOP_SPACING; }

  function damage(amount, reason) {
    if (state.containerTime > 0 || state.hitCooldown > 0 || state.mode !== 'running') return;
    state.health = Math.max(0, state.health - amount);
    state.hitCooldown = 1.1;
    state.speed *= .65;
    if (state.health <= 0) {
      state.endReason = reason;
      setMode('crashed');
    } else {
      showNotice(`${reason} Health −${amount}`, 'bad');
    }
  }

  function overlaps(a, b, width, length) {
    return Math.abs(a.x - b.x) < width && Math.abs(a.pos - b.pos) < length;
  }

  function freeLane(car, lane, others) {
    if (lane < 0 || lane > 2) return false;
    const x = LANES[lane];
    return !others.some(other => other !== car && Math.abs(other.x - x) < 50 && Math.abs(other.pos - car.pos) < 125);
  }

  function moveNpcAside(car, others, dt) {
    car.avoidCooldown -= dt;
    const ahead = car.pos - state.pos;
    const playerComing = ahead > 0 && ahead < 430 && Math.abs(car.x - state.x) < 58 && state.speed > car.speed;
    if (playerComing && car.avoidCooldown <= 0) {
      const options = car.lane === 1 ? (state.x >= 0 ? [0, 2] : [2, 0]) : [1];
      const lane = options.find(option => freeLane(car, option, others));
      if (lane !== undefined) {
        car.lane = lane;
        car.targetX = LANES[lane];
        car.avoidCooldown = 1.5;
      }
    }
    car.x += (car.targetX - car.x) * Math.min(1, dt * 4);
  }

  function bodySize(vehicle) {
    if (vehicle.kind === 'container') return {w: 92, h: 190};
    if (vehicle.kind === 'player') return state.containerTime > 0 ? {w: 92, h: 190} : {w: 60, h: 100};
    return {w: 52, h: 88};
  }

  // Keep every vehicle apart, including cars that are changing lanes.
  function separateCars(cars) {
    for (let pass = 0; pass < 6; pass++) {
      let changed = false;
      for (let i = 0; i < cars.length; i++) {
        for (let j = i + 1; j < cars.length; j++) {
          const a = cars[i], b = cars[j];
          if (a.dead || b.dead) continue;
          const sa = bodySize(a), sb = bodySize(b);
          const needX = (sa.w + sb.w) / 2 + 4;
          const needY = (sa.h + sb.h) / 2 + 6;
          const dx = b.x - a.x;
          const dy = b.pos - a.pos;
          if (Math.abs(dx) >= needX || Math.abs(dy) >= needY) continue;
          changed = true;

          const aFixed = a.kind === 'player' || a.kind === 'container';
          const bFixed = b.kind === 'player' || b.kind === 'container';
          const gapY = needY - Math.abs(dy);
          const front = dy >= 0 ? b : a;
          const back = front === b ? a : b;

          if (front.kind === 'player') back.pos -= gapY;
          else if (back.kind === 'player') front.pos += gapY;
          else if (back.kind === 'police' && front.kind !== 'police') front.pos += gapY;
          else {
            back.pos -= gapY / 2;
            front.pos += gapY / 2;
          }

          if (back.kind === 'traffic' || back.kind === 'enemy') back.speed = Math.min(back.speed, Math.max(30, front.speed || back.speed));

          // A car that is changing lanes returns to a lane that is clear.
          for (const mover of [a, b]) {
            if (mover.kind !== 'traffic' && mover.kind !== 'enemy') continue;
            if (mover.targetX === undefined || Math.abs(mover.targetX - mover.x) < 2) continue;
            const other = mover === a ? b : a;
            if (Math.abs(mover.x - other.x) < needX) {
              const previous = mover.laneX ?? mover.x;
              if (Math.abs(previous - other.x) >= needX || Math.abs(mover.pos - other.pos) >= needY) {
                mover.x = previous;
                mover.targetX = previous;
              }
            }
          }
          if (aFixed && bFixed) {
            b.pos = a.pos + (dy >= 0 ? needY : -needY);
          }
        }
      }
      if (!changed) break;
    }
  }

  const aim = {dx: 0, dy: 300, active: false, rightDown: false};

  function aimDirection() {
    const dx = aim.dx;
    const dy = aim.dy;
    const length = Math.hypot(dx, dy);
    if (length < 8) return {vx: 0, vy: 1};
    return {vx: dx / length, vy: dy / length};
  }

  function fire(aimed = false) {
    if (state.mode !== 'running' || state.fireCooldown > 0) return;
    state.fireCooldown = .18;
    const reach = state.containerTime > 0 ? 100 : 55;
    if (aimed && aim.active) {
      // Right click shoots toward the mouse, including behind the car.
      const {vx, vy} = aimDirection();
      state.bullets.push({pos: state.pos + vy * reach, x: state.x + vx * reach, vx, vy});
      spark(state.x + vx * reach, state.pos + vy * reach, 'flash');
      return;
    }
    // F and the Fire button shoot forward and backward.
    state.bullets.push({pos: state.pos + reach, x: state.x, vx: 0, vy: 1});
    state.bullets.push({pos: state.pos - reach, x: state.x, vx: 0, vy: -1});
    spark(state.x, state.pos + reach, 'flash');
    spark(state.x, state.pos - reach, 'flash');
  }
  function spark(x, pos, kind) {
    state.fx.push({x, pos, kind, age: 0, life: kind === 'boom' ? .5 : kind === 'hit' ? .25 : .1});
  }

  function pointAim(event) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    aim.dx = (px - canvas.width / 2) / view.scale - state.x;
    aim.dy = view.playerY - py / view.scale;
    aim.active = true;
  }

  function update(dt) {
    clock += dt;
    const gas = keys.has('w') || keys.has('arrowup');
    const brake = keys.has('s') || keys.has('arrowdown');
    const left = keys.has('a') || keys.has('arrowleft');
    const right = keys.has('d') || keys.has('arrowright');
    if (brake) state.speed = Math.max(0, state.speed - 280 * dt);
    else if (gas) state.speed = Math.min(speedLimit(), state.speed + 155 * speedBoost() * dt);
    else state.speed = Math.max(0, state.speed - 34 * dt);
    const steer = Number(right) - Number(left);
    state.x += steer * 170 * Math.min(1, state.speed / 75) * dt;
    state.lean += (steer * .12 * Math.min(1, state.speed / 70) - state.lean) * Math.min(1, dt * 9);
    const roadLimit = state.containerTime > 0 ? 160 : 179;
    if (Math.abs(state.x) > roadLimit) {
      state.x = clamp(state.x, -roadLimit, roadLimit);
      state.speed = Math.max(0, state.speed - 115 * dt);
      if (edgeTimer <= 0) { showNotice('Road edge · steer back to the center', 'bad'); edgeTimer = 2; }
    }
    edgeTimer -= dt;
    state.hitCooldown -= dt;
    state.fireCooldown -= dt;
    state.pos += state.speed * dt;

    if (aim.rightDown) fire(true);
    else if (keys.has('f') || fireHeld) fire();
    for (const e of state.fx) e.age += dt;
    state.fx = state.fx.filter(e => e.age < e.life);

    const remaining = stopPosition() - state.pos;
    if (remaining >= 0 && remaining <= 85 && state.speed < 7 && !state.stopDone) {
      state.held += dt;
      if (state.held >= .85) {
        state.stopDone = true;
        state.stops++;
        showNotice('Safe stop completed · +100 trip score', 'good');
      }
    } else state.held = 0;
    if (remaining < -8) {
      if (!state.stopDone) { state.misses++; showNotice('Stop sign missed · brake before the line next time', 'bad'); }
      state.nextStop++;
      state.held = 0;
      state.stopDone = false;
    }

    // Container power lasts a few seconds.
    if (state.containerTime > 0) {
      state.containerTime = Math.max(0, state.containerTime - dt);
      if (state.containerTime === 0) showNotice('Container time is over. You are back in your formula car.');
    }

    // Normal traffic moves aside when you come up behind it.
    for (const car of state.traffic) {
      if (Math.abs(car.targetX - car.x) < 1) car.laneX = car.x;
      car.pos += car.speed * dt;
      moveNpcAside(car, [...state.traffic, ...state.enemies], dt);
    }

    // Police drive the wrong way, toward you, and try to block your lane.
    state.policeAt -= dt;
    if (state.policeAt <= 0) {
      const n = state.police.length + Math.floor(clock);
      state.police.push({kind:'police', pos: state.pos + 1150, x: LANES[Math.floor(noise(n + 3) * 3)], speed: 95 + noise(n + 9) * 35});
      state.policeAt = Math.max(5, 10 - scoreOf() / 900);
      showNotice('Police ahead, driving the wrong way!', 'bad');
    }
    for (const cop of state.police) {
      cop.pos -= cop.speed * dt;
      if (cop.pos - state.pos < 700) cop.x += clamp(state.x - cop.x, -55, 55) * dt * 1.4;
    }

    // Enemies come from behind, chase you, and shoot forward at you.
    state.enemyAt -= dt;
    if (state.enemyAt <= 0 && state.enemies.length < 2) {
      const n = Math.floor(clock * 3);
      const lane = Math.floor(noise(n + 21) * 3);
      state.enemies.push({kind:'enemy', pos: state.pos - 430, x: LANES[lane], laneX: LANES[lane], lane, targetX: LANES[lane], speed: state.speed + 80, hp: 3, shootAt: 1.4, avoidCooldown: 0});
      state.enemyAt = Math.max(7, 13 - scoreOf() / 700);
      showNotice('Enemy behind you! Aim behind with the mouse and right-click to fire.', 'bad');
    }
    for (const enemy of state.enemies) {
      const behind = state.pos - enemy.pos;
      const followGap = 210;
      if (behind > followGap + 15) enemy.speed = Math.max(state.speed + 55, 150);
      else if (behind < followGap - 15) enemy.speed = Math.max(0, state.speed - 45);
      else enemy.speed = state.speed;
      enemy.pos += enemy.speed * dt;
      if (behind > 90) enemy.x += clamp(state.x - enemy.x, -70, 70) * dt * 1.6;
      enemy.shootAt -= dt;
      if (enemy.shootAt <= 0 && behind > 50 && behind < 650) {
        enemy.shootAt = 1.5;
        const dx = state.x - enemy.x;
        state.enemyBullets.push({pos: enemy.pos + 42, x: enemy.x, vx: clamp(dx / Math.max(behind, 80), -.4, .4), dir: 1});
      }
    }

    const vehicles = [...state.traffic, ...state.police, ...state.enemies];
    const player = {pos: state.pos, x: state.x};
    const inContainer = state.containerTime > 0;
    for (const car of vehicles) {
      const width = inContainer ? 62 : car.kind === 'police' ? 42 : 39;
      const length = inContainer ? 105 : car.kind === 'police' ? 60 : 56;
      if (!overlaps(car, player, width, length)) continue;
      if (inContainer) {
        // The container pushes every car aside. Pushing does not restore health.
        if (!car.pushed) {
          car.pushed = 1;
          state.knocked++;
        }
        car.x += (car.x < state.x ? -1 : 1) * 260 * dt + (car.x === state.x ? 40 * dt : 0);
        car.pos += car.kind === 'police' ? -90 * dt : 150 * dt;
        if (car.kind === 'enemy') car.hp = 0;
        continue;
      }
      if (car.kind === 'police') damage(30, 'A police car hit you.');
      else if (car.kind === 'enemy') damage(25, 'You hit an enemy car.');
      else damage(20, 'You hit a car.');
      if (state.mode !== 'running') return;
      car.pos += car.kind === 'police' ? -120 : 90;
      car.x = clamp(car.x + (car.x < state.x ? -45 : 45), -180, 180);
    }

    // Container trucks on the road. Drive into the back to restore health.
    if (state.pos > state.containerAt) {
      const lane = Math.floor(noise(state.containerAt) * 3);
      state.containers.push({pos: state.pos + 950, x: LANES[lane], speed: 70, used:false});
      state.containerAt = state.pos + 2400 + noise(state.pos) * 700;
    }
    for (const truck of state.containers) {
      truck.pos += truck.speed * dt;
      if (truck.used || state.containerTime > 0) continue;
      if (Math.abs(truck.x - state.x) < 48 && Math.abs(truck.pos - state.pos) < 105) {
        truck.used = true;
        state.health = MAX_HEALTH;
        state.containerTime = CONTAINER_TIME;
        state.x = truck.x;
        showNotice(`Health restored! Drive the container for ${CONTAINER_TIME} seconds and push cars aside.`, 'good');
      }
    }
    state.containers = state.containers.filter(truck => !truck.used && truck.pos > state.pos - 300);

    // Rewards to collect.
    if (state.pos > state.pickupAt) {
      const lane = Math.floor(noise(state.pickupAt + 5) * 3);
      state.pickups.push({pos: state.pos + 850, x: LANES[lane]});
      state.pickupAt = state.pos + 330 + noise(state.pickupAt) * 260;
    }
    for (const reward of state.pickups) {
      if (!reward.taken && Math.abs(reward.x - state.x) < 34 && Math.abs(reward.pos - state.pos) < 42) {
        reward.taken = true;
        state.rewards++;
        showNotice('Reward collected · +25 trip score', 'good');
      }
    }
    state.pickups = state.pickups.filter(reward => !reward.taken && reward.pos > state.pos - 100);

    // Your bullets.
    for (const bullet of state.bullets) {
      bullet.pos += bullet.vy * 620 * dt;
      bullet.x += bullet.vx * 620 * dt;
    }
    for (const bullet of state.bullets) {
      for (const target of [...state.enemies, ...state.police]) {
        if (target.dead || bullet.hit) continue;
        if (Math.abs(target.x - bullet.x) < 28 && Math.abs(target.pos - bullet.pos) < 42) {
          bullet.hit = true;
          spark(bullet.x, bullet.pos, 'hit');
          if (target.kind === 'enemy') {
            target.hp--;
            if (target.hp <= 0) {
              target.dead = true;
              spark(target.x, target.pos, 'boom');
              state.knocked += 3;
              showNotice('Enemy car destroyed · +60 trip score', 'good');
            }
          } else {
            target.dead = true;
            spark(target.x, target.pos, 'boom');
            state.knocked += 2;
            showNotice('Police car knocked out · +40 trip score', 'good');
          }
        }
      }
    }
    state.bullets = state.bullets.filter(bullet => !bullet.hit && Math.abs(bullet.pos - state.pos) < 1100 && Math.abs(bullet.x) < 700);

    // Enemy bullets fired from behind travel forward toward you.
    for (const bullet of state.enemyBullets) {
      bullet.pos += 360 * dt;
      bullet.x += bullet.vx * 360 * dt;
      if (!bullet.hit && Math.abs(bullet.x - state.x) < (inContainer ? 48 : 25) && Math.abs(bullet.pos - state.pos) < (inContainer ? 80 : 38)) {
        bullet.hit = true;
        if (!inContainer) damage(8, 'Enemy fire hit you.');
        if (state.mode !== 'running') return;
      }
    }
    state.enemyBullets = state.enemyBullets.filter(bullet => !bullet.hit && Math.abs(bullet.pos - state.pos) < 900);

    // Final pass: keep NPC cars, police, enemies and container trucks from overlapping.
    for (const truck of state.containers) truck.kind = 'container';
    separateCars([...state.traffic, ...state.police, ...state.enemies, ...state.containers]);

    state.traffic = state.traffic.filter(car => car.pos > state.pos - 650 && Math.abs(car.x) < 230);
    state.police = state.police.filter(cop => !cop.dead && cop.pos > state.pos - 650 && Math.abs(cop.x) < 230);
    state.enemies = state.enemies.filter(enemy => !enemy.dead && enemy.hp > 0 && enemy.pos > state.pos - 900 && Math.abs(enemy.x) < 230);
    let furthest = Math.max(state.pos + 700, ...state.traffic.map(car => car.pos));
    while (furthest < state.pos + 1650) { furthest += 165 + noise(state.spawn + 88) * 75; addTraffic(furthest); }
  }

  function updateDashboard() {
    const speed = Math.round(state.speed * .48);
    ui.speed.textContent = speed;
    ui.gaugeFill.style.strokeDasharray = `${state.speed / TOP_SPEED_LIMIT * 100} 100`;
    ui.score.textContent = scoreOf();
    ui.distance.textContent = `${Math.floor(state.pos / 7.5)} m`;
    ui.stops.textContent = state.stops;
    ui.misses.textContent = state.misses;
    ui.health.textContent = `${Math.ceil(state.health)}%`;
    ui.healthFill.style.width = `${state.health}%`;
    ui.healthFill.classList.toggle('low', state.health <= 35);
    ui.rewards.textContent = state.rewards;
    const remaining = Math.max(0, Math.ceil((stopPosition() - state.pos) / 7.5));
    ui.approach.textContent = state.containerTime > 0
      ? `CONTAINER · ${Math.ceil(state.containerTime)}s`
      : state.stopDone ? 'STOP ✓' : state.held > 0 ? `HOLD · ${Math.ceil((.85 - state.held) * 10) / 10}s` : `STOP · ${remaining} m`;
    ui.approach.classList.toggle('urgent', remaining < 35 && !state.stopDone && state.containerTime <= 0);
    ui.approach.classList.toggle('container', state.containerTime > 0);
  }

  function rect(x,y,w,h,color) { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); }
  function round(x,y,w,h,r,color) {
    ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fillStyle=color; ctx.fill();
  }
  function circle(x,y,r,color) { ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle=color; ctx.fill(); }
  function poly(points,color) {
    ctx.beginPath(); points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }
  function tree(x,y,r,n) {
    circle(x+5,y+7,r+2,'#263f3755');
    circle(x,y,r,'#325b45');
    circle(x-2,y-3,r*.85,'#477754');
    circle(x-r*.28,y-r*.34,r*.47,'#598763');
    for(let j=0;j<3;j++) circle(x+(noise(n*7+j)-.5)*r,y+(noise(n*9+j)-.5)*r,2,'#71976b');
  }
  function scenery(x,y,n,side) {
    const kind = Math.floor(noise(n + side * 83) * 4);
    if (kind === 0 || kind === 2) {
      tree(x,y-48,22+noise(n+2)*7,n);
      tree(x+side*26,y+13,26,n+2);
      tree(x-side*4,y+58,19,n+5);
    } else if (kind === 1) {
      const bx=x-34, by=y-58;
      round(bx+6,by+8,68,116,5,'#263d3655');
      round(bx,by,68,116,5,'#53636a');
      round(bx+5,by+5,58,106,3,'#81908a');
      rect(bx+11,by+12,46,8,'#a4aca0');
      for(let j=0;j<3;j++) { rect(bx+13,by+30+j*22,17,13,'#647772'); rect(bx+37,by+30+j*22,17,13,'#647772'); }
    } else {
      round(x-34,y-54,68,108,9,'#63866a');
      rect(x-4,y-54,8,108,'#9ba188');
      tree(x-side*24,y-32,14,n+8); tree(x+side*24,y+32,15,n+9);
      round(x-24,y+2,12,21,3,'#836950');
    }
  }
  function sign(x,y) {
    rect(x-2,y+8,4,19,'#66716d');
    function oct(r,color) {
      const points=[];
      for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;points.push([x+Math.cos(a)*r,y+Math.sin(a)*r]);}
      poly(points,color);
    }
    oct(21,'#e9e5d8'); oct(18,'#b73931');
    ctx.fillStyle='#fff'; ctx.font='bold 9px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('STOP',x,y+.5);
  }
  function car(x,y,angle,color,player=false) {
    const palettes = [ ['#df7852','#a84b34'], ['#e0c56c','#a4863e'], ['#8e9fba','#566880'], ['#e2e5df','#a3aba9'], ['#b38ab6','#75567d'] ];
    const [body,shade] = player ? ['#fbbf24','#d97706'] : palettes[color];
    ctx.save(); ctx.translate(x,y); ctx.rotate(angle);
    round(-23,-35,49,78,12,'#17252c66');
    round(-24,-26,7,17,3,'#1b252b'); round(17,-26,7,17,3,'#1b252b');
    round(-24,15,7,17,3,'#1b252b'); round(17,15,7,17,3,'#1b252b');
    round(-20,-39,40,78,11,shade); round(-18,-38,36,73,10,body);
    round(-14,-33,28,15,5,player?'#fcd34d':body);
    poly([[-15,-15],[15,-15],[12,-3],[-12,-3]],'#253d49');
    poly([[-12,-13],[8,-13],[0,-6],[-11,-6]],'#597680');
    round(-12,0,24,17,4,shade);
    poly([[-12,19],[12,19],[15,26],[-15,26]],'#263f4a');
    round(-16,-35,8,4,2,'#fff5c2'); round(8,-35,8,4,2,'#fff5c2');
    round(-16,30,8,4,2,'#f76a59'); round(8,30,8,4,2,'#f76a59');
    round(-24,-8,6,5,2,shade); round(18,-8,6,5,2,shade);
    ctx.restore();
  }
  function formulaCar(x, y, angle) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    round(-25,-38,52,84,10,'#17252c55');
    // Open wheels
    round(-29,-34,11,21,4,'#1c1917'); round(18,-34,11,21,4,'#1c1917');
    round(-29,15,11,23,4,'#1c1917'); round(18,15,11,23,4,'#1c1917');
    rect(-27,-30,7,3,'#78716c'); rect(20,-30,7,3,'#78716c');
    rect(-27,20,7,3,'#78716c'); rect(20,20,7,3,'#78716c');
    // Front and rear wings
    round(-27,-48,54,8,2,'#1c1917');
    round(-24,-47,48,3,1,'#fbbf24');
    round(-29,39,58,8,2,'#1c1917');
    round(-26,41,52,3,1,'#fbbf24');
    // Nose and body
    poly([[-5,-44],[5,-44],[11,-18],[14,8],[12,34],[-12,34],[-14,8],[-11,-18]],'#d97706');
    poly([[-3,-42],[3,-42],[8,-18],[11,8],[9,31],[-9,31],[-11,8],[-8,-18]],'#fbbf24');
    poly([[-13,-8],[-7,-14],[7,-14],[13,-8],[12,20],[-12,20]],'#f59e0b');
    // Cockpit and driver
    round(-7,-8,14,17,6,'#292524');
    circle(0,-1,4.5,'#fafaf9');
    rect(-1.5,-36,3,20,'#1c1917');
    ctx.fillStyle = '#1c1917'; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('GC', 0, 24);
    ctx.restore();
  }
  function policeCar(x, y) {
    car(x, y, Math.PI, 3);
    ctx.save(); ctx.translate(x, y);
    ctx.rotate(0);
    rect(-18, -7, 36, 14, '#1c1917');
    ctx.fillStyle = '#fff'; ctx.font = 'bold 7px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('POLICE', 0, 0);
    const flash = Math.floor(clock * 6) % 2 === 0;
    round(-11, -16, 10, 6, 2, flash ? '#ef4444' : '#7f1d1d');
    round(1, -16, 10, 6, 2, flash ? '#1e3a8a' : '#3b82f6');
    ctx.restore();
  }
  function enemyCar(x, y) {
    car(x, y, 0, 0);
    ctx.save(); ctx.translate(x, y);
    round(-17, -8, 34, 16, 4, '#292524');
    ctx.fillStyle = '#f87171'; ctx.font = 'bold 8px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ENEMY', 0, 0);
    ctx.restore();
  }
  function containerTruck(x, y, driven = false) {
    ctx.save(); ctx.translate(x, y);
    round(-42, -88, 90, 184, 8, '#17252c55');
    round(-40, -90, 80, 180, 7, driven ? '#b45309' : '#0f766e');
    round(-36, -42, 72, 128, 4, driven ? '#f59e0b' : '#14b8a6');
    for (let i = -32; i < 80; i += 14) rect(-34, i, 68, 3, driven ? '#d9770655' : '#0f766e66');
    round(-34, -86, 68, 38, 8, '#1c1917');
    round(-28, -80, 56, 15, 4, '#93c5fd');
    rect(-43, -70, 6, 25, '#1c1917'); rect(37, -70, 6, 25, '#1c1917');
    rect(-43, 48, 6, 25, '#1c1917'); rect(37, 48, 6, 25, '#1c1917');
    ctx.fillStyle = driven ? '#1c1917' : '#ecfeff';
    ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(driven ? 'GOCRUZE' : 'ENTER', 0, 8);
    ctx.fillText(driven ? 'CONTAINER' : '+ HEALTH', 0, 24);
    // Open rear doors marker
    if (!driven) {
      rect(-25, 64, 50, 14, '#064e3b');
      ctx.fillStyle = '#a7f3d0'; ctx.font = 'bold 8px Arial';
      ctx.fillText('DRIVE IN', 0, 71);
    }
    ctx.restore();
  }
  function reward(x, y) {
    const pulse = 1 + Math.sin(clock * 6) * .08;
    circle(x, y, 17 * pulse, '#f59e0b55');
    circle(x, y, 13 * pulse, '#fbbf24');
    circle(x, y, 9 * pulse, '#fde68a');
    ctx.fillStyle = '#92400e'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★', x, y + 1);
  }
  function draw() {
    if (!state || !view.scale) return;
    const {w,h,scale,half,playerY} = view;
    ctx.setTransform(1,0,0,1,0,0); rect(0,0,w,h,'#527b58');
    ctx.setTransform(scale,0,0,scale,w/2,0);
    const height=h/scale;
    const worldTop=state.pos+playerY;
    const worldBottom=worldTop-height;
    const sy = d => playerY-(d-state.pos);
    for(let n=Math.floor(worldBottom/180)-1;n<=Math.ceil(worldTop/180)+1;n++) {
      const y=sy(n*180);
      for(const side of [-1,1]) {
        rect(side<0?-half:234,y-90,Math.max(0,half-234),180,n%2===0?'#567f5b':'#5b835e');
        for(let j=0;j<8;j++) {
          const xx=side*(242+noise(n*31+j+side*13)*Math.max(0,half-242));
          rect(xx,y-84+noise(n*17+j)*165,3,2,'#72916b');
        }
        scenery(side*300,y,n,side);
      }
    }
    rect(-234,0,468,height,'#a4a79a');
    for(let n=Math.floor(worldBottom/28);n<=Math.ceil(worldTop/28);n++) {
      const y=sy(n*28);
      rect(-234,y,24,1,'#858c81'); rect(210,y,24,1,'#858c81');
    }
    rect(-215,0,5,height,'#d2cdb8'); rect(210,0,5,height,'#d2cdb8');
    rect(-210,0,420,height,'#39434b');
    rect(-210,0,9,height,'#303a41'); rect(201,0,9,height,'#303a41');
    for(let n=Math.floor(worldBottom/75);n<=Math.ceil(worldTop/75);n++) {
      const y=sy(n*75);
      for(let j=0;j<19;j++) {
        const xx=-196+noise(n*43+j)*392;
        rect(xx,y-70+noise(n*29+j+7)*72,1.8,2,'#444e56');
      }
      for(const x of [-70,70]) rect(x-2,y-43,4,36,'#c3c9bd');
    }
    rect(-198,0,3,height,'#b7c1b4'); rect(195,0,3,height,'#b7c1b4');
    const first=Math.max(0,Math.floor((worldBottom-FIRST_STOP-50)/STOP_SPACING));
    for(let i=first;;i++) {
      const d=FIRST_STOP+i*STOP_SPACING;
      if(d>worldTop+55) break;
      const y=sy(d);
      rect(-195,y-3,390,6,'#f2ede0');
      for(let x=-184;x<180;x+=46) rect(x,y-34,26,18,'#bfc7bc');
      sign(232,y+5);
    }
    for (const item of state.pickups) {
      const y = sy(item.pos);
      if (y > -30 && y < height + 30) reward(item.x, y);
    }
    for (const truck of state.containers) {
      const y = sy(truck.pos);
      if (y > -120 && y < height + 120) containerTruck(truck.x, y);
    }
    const visible=state.traffic.filter(c=>sy(c.pos)>-60 && sy(c.pos)<height+60).sort((a,b)=>b.pos-a.pos);
    for(const c of visible) car(c.x,sy(c.pos),0,c.color);
    for (const cop of state.police) {
      const y = sy(cop.pos);
      if (y > -70 && y < height + 70) policeCar(cop.x, y);
    }
    for (const enemy of state.enemies) {
      const y = sy(enemy.pos);
      if (y > -70 && y < height + 70) enemyCar(enemy.x, y);
    }
    for (const bullet of state.enemyBullets) circle(bullet.x, sy(bullet.pos), 5, '#ef4444');
    if (aim.active && state.mode === 'running') {
      const aimY = playerY - aim.dy;
      const aimX = state.x + aim.dx;
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(253, 224, 71, .8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(state.x, playerY);
      ctx.lineTo(aimX, aimY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(aimX, aimY, 11, 0, Math.PI * 2);
      ctx.moveTo(aimX - 17, aimY);
      ctx.lineTo(aimX + 17, aimY);
      ctx.moveTo(aimX, aimY - 17);
      ctx.lineTo(aimX, aimY + 17);
      ctx.stroke();
      ctx.restore();
    }
    for (const bullet of state.bullets) {
      ctx.save();
      ctx.translate(bullet.x, sy(bullet.pos));
      ctx.rotate(Math.atan2(bullet.vx, bullet.vy));
      round(-3, -9, 6, 18, 3, '#fde047');
      ctx.restore();
    }
    for (const e of state.fx) {
      const t = e.age / e.life, fy = sy(e.pos);
      ctx.globalAlpha = 1 - t;
      if (e.kind === 'boom') {
        circle(e.x, fy, 18 + t * 46, '#f97316aa'); circle(e.x, fy, 10 + t * 28, '#fde047');
      } else if (e.kind === 'hit') {
        circle(e.x, fy, 6 + t * 16, '#fef08a');
      } else circle(e.x, fy, 9 - t * 4, '#fff7ae');
      ctx.globalAlpha = 1;
    }
    if (state.containerTime > 0) containerTruck(state.x, playerY, true);
    else {
      if (state.hitCooldown > 0 && Math.floor(clock * 12) % 2 === 0) ctx.globalAlpha = .45;
      formulaCar(state.x, playerY, state.lean);
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(1,0,0,1,0,0);
  }
  function frame(time) {
    const dt = lastTime ? Math.min((time-lastTime)/1000,.04) : 0;
    lastTime=time;
    if(state.mode === 'running') update(dt);
    updateDashboard(); draw();
    requestAnimationFrame(frame);
  }
  const drivingKeys = new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','f']);
  window.addEventListener('keydown', e => {
    const key=e.key.toLowerCase();
    if(key === ' ' && (state.mode === 'running' || state.mode === 'paused') && !e.repeat) { e.preventDefault(); togglePause(); return; }
    if(drivingKeys.has(key) && state.mode === 'running') { e.preventDefault(); keys.add(key); }
  });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => { keys.clear(); aim.rightDown = false; fireHeld = false; if(state.mode === 'running') togglePause(); });
  canvas.addEventListener('pointermove', pointAim);
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 2 && event.button !== 0) return;
    if (state.mode !== 'running') return;
    event.preventDefault();
    pointAim(event);
    aim.rightDown = true;
    fire(true);
  });
  window.addEventListener('pointerup', event => {
    if (event.button === 2 || event.button === 0) aim.rightDown = false;
    fireHeld = false;
  });
  window.addEventListener('pointercancel', () => { aim.rightDown = false; fireHeld = false; });
  canvas.addEventListener('pointerleave', () => { if (!aim.rightDown) aim.active = false; });
  canvas.addEventListener('pointerup', () => { aim.rightDown = false; });
  document.addEventListener('visibilitychange', () => { if(document.hidden && state.mode === 'running') togglePause(); });
  ui.startButton.addEventListener('click', start);
  ui.pauseButton.addEventListener('click', togglePause);
  ui.restartButton.addEventListener('click', () => { reset(); start(); });
  const fireButton = byId('fireButton');
  // Hold the Fire button for rapid fire.
  fireButton.addEventListener('pointerdown', e => { e.preventDefault(); fireHeld = true; fire(); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) fireButton.addEventListener(type, () => { fireHeld = false; });
  fireButton.addEventListener('click', e => { if (e.detail === 0) fire(); });
  document.querySelectorAll('[data-key]').forEach(button => {
    const key=button.dataset.key;
    button.addEventListener('pointerdown', e => { e.preventDefault(); if(state.mode === 'running') { button.setPointerCapture(e.pointerId); keys.add(key); } });
    for(const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event, () => keys.delete(key));
  });
  reset(); setMode('ready'); resize();
  new ResizeObserver(resize).observe(canvas);
  requestAnimationFrame(frame);
})();
