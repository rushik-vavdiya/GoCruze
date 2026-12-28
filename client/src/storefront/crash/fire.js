// The fire of the wreck, worked out like real burning gas. Lengths are in car widths (w), about 4 m.
//  - fuel burns where it is: in the open engine bay, and in the puddle that drips out of it
//  - hot gas is lighter than air, so it speeds up straight up, however the car is lying
//  - it cools as it rises (fast when very hot), and its colour follows its temperature
//  - eddies curl it, the wind of the road bends it back, and what has cooled leaves as smoke
//  - the fire grows with the square of time, and puffs about 1.5 / sqrt(its width in metres) a second

const any = (a, b) => a + Math.random() * (b - a);
const BUOY = 2.1, DRAG = 2.4, FALL = 2.45; // w/s² for the hottest gas; 1/s; gravity on a falling drop (9.8 m/s²)

/* Colour of a flame for each amount of heat from 0 to 255: thin red, orange, yellow, then nearly white */
const RAMP = [[0, 90, 10, 0, 0], [26, 120, 16, 0, 0], [52, 190, 34, 4, 150], [96, 244, 84, 6, 222], [146, 255, 146, 12, 240], [196, 255, 204, 52, 248], [232, 255, 236, 140, 252], [255, 255, 250, 222, 255]];
const LUT = new Uint8ClampedArray(256 * 4);
for (let i = 0, n = 1; i < 256; i++) {
  while (i > RAMP[n][0]) n++;
  const a = RAMP[n - 1], b = RAMP[n], k = (i - a[0]) / (b[0] - a[0]);
  for (let c = 0; c < 4; c++) LUT[i * 4 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * k;
}

const PIXELS = new Uint32Array(LUT.buffer); // the same colours, a whole pixel at a time
const TAU = Math.PI * 2;

/* smoke(x, y, w, vx, vy) is called where a parcel of gas has burnt out */
export function createFire(smoke) {
  const heat = document.createElement("canvas"), h = heat.getContext("2d");
  let sum = new Float32Array(0), img = null, out = null, glow = null;
  let gas = [], embers = [], drops = [], where = null, age = 0, pool = 0, owed = 0, owedPool = 0, nextDrop = 0, last = null, src = null;

  /* Two sizes of swirl. Taken as the curl of a wave pattern, so the air turns without bunching up. */
  let u = 0, v = 0, s1 = 0, r1 = 0, s2 = 0, r2 = 0;
  const swirl = (x, y, w) => {
    const k1 = TAU / (0.17 * w), a1 = x * k1 + s1, b1 = y * k1 + r1; // eddies ride upwards
    const k2 = TAU / (0.07 * w), a2 = x * k2 + s2, b2 = y * k2 + r2;
    u = Math.sin(a1) * Math.cos(b1) * 0.2 * w + Math.sin(a2) * Math.cos(b2) * 0.13 * w;
    v = 0 - Math.cos(a1) * Math.sin(b1) * 0.2 * w - Math.cos(a2) * Math.sin(b2) * 0.13 * w;
  };

  const parcel = (x, y, w, vx, vy, size, t) => gas.push({ x, y, vx, vy, w, size, T: t, t: 0 });

  return {
    /* source() gives, on each frame: bay (points along the engine), drip (where fuel leaks), floor, w */
    light(source) { where = source; },
    clear() { gas = []; embers = []; drops = []; where = null; age = pool = 0; last = null; },
    update(dt, wind) {
      if (!where || dt <= 0) return;
      age += dt;
      src = where();
      const { bay, drip, floor, w } = src;
      const grow = Math.min(1, 0.22 + (age / 4) ** 2);
      const puff = 1 + 0.45 * Math.sin(age * Math.PI * 2 * 1.5) + 0.2 * Math.sin(age * 23);
      // the engine takes the gas with it while the car is still moving
      const mx = last ? (bay[1][0] - last[0]) / dt : 0, my = last ? (bay[1][1] - last[1]) / dt : 0;
      last = bay[1];

      /* five seats of fire along the engine, each flaring and dying down on its own */
      owed += dt * 300 * grow * puff;
      for (; owed >= 1; owed--) {
        const seat = Math.floor(Math.random() * 5), flare = 0.5 + 0.5 * Math.sin(age * (3.1 + seat * 1.7) + seat * 2.4) * Math.sin(age * (1.3 + seat * 0.6) + seat);
        if (Math.random() > 0.45 + 0.55 * flare) continue;
        const k = (seat / 4) * (bay.length - 1), i = Math.min(bay.length - 2, Math.floor(k)), f = k - i;
        const x = bay[i][0] + (bay[i + 1][0] - bay[i][0]) * f, y = bay[i][1] + (bay[i + 1][1] - bay[i][1]) * f;
        parcel(x + any(-0.018, 0.018) * w, y + any(-0.006, 0.01) * w, w, mx * 0.5 + any(-0.05, 0.05) * w, my * 0.3 - any(0.02, 0.1 + 0.2 * flare) * w, any(0.038, 0.07) * w * (0.6 + 0.4 * grow), any(0.68, 0.85) + 0.2 * flare);
      }

      /* leaking fuel: burning drops fall, and the puddle they feed spreads with the square root of time */
      if (age > 0.8 && (nextDrop -= dt) <= 0) {
        nextDrop = any(0.12, 0.34);
        drops.push({ x: drip[0] + any(-0.02, 0.02) * w, y: drip[1], vx: mx, vy: Math.max(0, my), w });
      }
      drops = drops.filter((d) => {
        d.vy += FALL * d.w * dt;
        d.x += (d.vx + wind * 0.2) * dt;
        d.y += d.vy * dt;
        if (d.y < floor) return true;
        pool = Math.max(pool, 0.01);
        return false;
      });
      if (pool) {
        pool += dt;
        const half = Math.min(0.17, 0.05 * Math.sqrt(pool)) * w;
        owedPool += dt * (half / w) * 420 * puff;
        for (; owedPool >= 1; owedPool--) parcel(drip[0] + any(-1, 1) * half, floor - any(0, 0.008) * w, w, any(-0.02, 0.02) * w, -any(0.02, 0.1) * w, any(0.022, 0.042) * w, any(0.55, 0.85));
      }

      const drag = 1 - Math.exp(-DRAG * dt);
      s1 = Math.sin(age * 2.1) * 2; r1 = age * 2.1 * 3;
      s2 = Math.sin(age * 4.3) * 2; r2 = age * 4.3 * 3;
      let kept = 0;
      for (let i = 0; i < gas.length; i++) {
        const p = gas[i];
        p.t += dt;
        const T2 = p.T * p.T;
        p.T -= (1.5 * p.T + 2.6 * (T2 * T2)) * dt; // mixing with air, and radiating its heat away
        if (p.T < 0.22 || p.t > 1.2) {
          if (Math.random() < 0.09) smoke(p.x, p.y, p.w, p.vx, p.vy);
          continue;
        }
        swirl(p.x, p.y, p.w);
        const stir = Math.min(1, p.t * 4); // calm at the root, wild higher up
        p.vx += (wind + u * stir - p.vx) * drag;
        p.vy += (v * stir * 0.5 - p.vy) * drag * 0.45 - BUOY * p.T * p.w * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        gas[kept++] = p;
      }
      gas.length = kept;

      if (Math.random() < dt * 14 * grow) embers.push({ x: bay[1][0] + any(-0.08, 0.08) * w, y: bay[1][1] - any(0.02, 0.1) * w, vx: any(-0.1, 0.1) * w, vy: -any(0.2, 0.6) * w, w, t: 0, life: any(0.7, 1.8) });
      embers = embers.filter((e) => {
        if ((e.t += dt) >= e.life) return false;
        swirl(e.x, e.y, e.w);
        e.vx += (wind + u * 1.8 - e.vx) * drag;
        e.vy += (v - e.vy) * drag * 0.3 - BUOY * 0.35 * (1 - e.t / e.life) * e.w * dt + 0.25 * e.w * dt;
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        return true;
      });
    },

    draw(g) {
      if (!where || !src) return;
      const { bay, floor, w, drip } = src;
      const flicker = 0.82 + 0.1 * Math.sin(age * 29) + 0.08 * Math.sin(age * 13.7);
      const grow = Math.min(1, 0.22 + (age / 4) ** 2);

      /* the light the fire throws on the road and on the car */
      if (!glow) {
        glow = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        glow.addColorStop(0, "rgb(255 138 32)");
        glow.addColorStop(1, "rgb(255 90 10/0)");
      }
      g.save();
      g.globalCompositeOperation = "lighter";
      g.fillStyle = glow;
      const shine = flicker * grow;
      for (const [x, y, rx, ry, a] of [[pool ? drip[0] : bay[1][0], floor, 0.42, 0.075, 0.34], [bay[1][0], bay[1][1] - 0.02 * w, 0.24, 0.19, 0.2]]) {
        g.save();
        g.translate(x, y);
        g.scale(rx * w, ry * w);
        g.globalAlpha = a * shine;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      }
      g.restore();

      if (gas.length) {
        // All the gas is added up as heat on a small grid, then each cell gets the colour of its heat
        const cell = Math.max(1.5, w / 200);
        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
        for (let i = 0; i < gas.length; i++) {
          const p = gas[i], s = p.size, t = s * 1.6;
          if (p.x - s < left) left = p.x - s;
          if (p.x + s > right) right = p.x + s;
          if (p.y - t < top) top = p.y - t;
          if (p.y + t > bottom) bottom = p.y + t;
        }
        const cols = Math.min(420, Math.ceil((right - left) / cell)), rows = Math.min(420, Math.ceil((bottom - top) / cell));
        if (cols > 0 && rows > 0) {
          if (heat.width < cols || heat.height < rows || !img) {
            heat.width = Math.max(heat.width, cols + 40);
            heat.height = Math.max(heat.height, rows + 40);
            img = h.createImageData(heat.width, heat.height);
            out = new Uint32Array(img.data.buffer);
            sum = new Float32Array(heat.width * heat.height);
          }
          const line = heat.width, grid = sum, px = out;
          for (let y = 0; y < rows; y++) grid.fill(0, y * line, y * line + cols);
          for (let i = 0; i < gas.length; i++) {
            const p = gas[i];
            const s = (p.size * (0.75 + p.t * 1.1) * (0.35 + 0.65 * p.T)) / cell; // swells, then burns away
            const v = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1, tall = s * (1 + Math.min(1.1, v / (0.6 * p.w))); // stretched the way it moves
            const hot = 255 * Math.min(1, p.T * p.T * 0.6) * Math.min(1, 0.35 + p.t * 9);
            const cx = (p.x - left) / cell - 0.5, cy = (p.y - top) / cell - 0.5, ux = p.vx / v, uy = p.vy / v;
            const ry = Math.sqrt(tall * uy * tall * uy + s * ux * s * ux);
            // a² + b² of the stretched blob, as A dx² + B dx dy + C dy², so each row only visits the cells inside it
            const it = 1 / (tall * tall), is = 1 / (s * s);
            const A = ux * ux * it + uy * uy * is, B = 2 * ux * uy * (it - is), C = uy * uy * it + ux * ux * is;
            if (!(A > 0)) continue;
            const y1 = Math.min(rows - 1, Math.floor(cy + ry));
            for (let y = Math.max(0, Math.ceil(cy - ry)); y <= y1; y++) {
              const dy = y - cy, b = B * dy, c = C * dy * dy - 1, disc = b * b - 4 * A * c;
              if (disc <= 0) continue;
              const root = Math.sqrt(disc), half = 0.5 / A;
              const x0 = Math.max(0, Math.ceil(cx + (-b - root) * half)), x1 = Math.min(cols - 1, Math.floor(cx + (-b + root) * half));
              const row = y * line;
              for (let x = x0; x <= x1; x++) {
                const dx = x - cx, f = -(A * dx * dx + b * dx + c);
                if (f > 0) grid[row + x] += hot * f * f * (0.5 + 0.5 * f);
              }
            }
          }
          for (let y = 0; y < rows; y++) for (let i = y * line, end = i + cols; i < end; i++) {
            const n = grid[i];
            px[i] = PIXELS[n >= 255 ? 255 : n | 0];
          }
          h.putImageData(img, 0, 0, 0, 0, cols, rows);
          g.globalAlpha = 1;
          g.drawImage(heat, 0, 0, cols, rows, left, top, cols * cell, rows * cell);
        }
      }

      g.globalAlpha = 1;
      g.fillStyle = "#ffb12b";
      for (const d of drops) {
        g.beginPath();
        g.ellipse(d.x, d.y, 0.004 * d.w, 0.004 * d.w + d.vy * 0.006, 0, 0, 7);
        g.fill();
      }
      for (const e of embers) {
        g.globalAlpha = 1 - e.t / e.life;
        g.fillStyle = e.t / e.life < 0.4 ? "#ffd56a" : "#ff6a14";
        g.beginPath();
        g.arc(e.x, e.y, Math.max(0.8, 0.0028 * e.w), 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;
    },
  };
}
