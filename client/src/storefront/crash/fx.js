// Fire, smoke, sparks, a spray of glass and the parts torn off in the crash, all drawn on one canvas.
// Sizes and speeds are measured in car widths (w), so the crash looks the same on every screen.

import { createFire } from "./fire.js";

const any = (a, b) => a + Math.random() * (b - a);
const FALL = 3.6; // gravity, in car widths

/* Keeps the items that pass, in order, without making a new list */
const keep = (list, fn) => {
  let n = 0;
  for (let i = 0; i < list.length; i++) if (fn(list[i])) list[n++] = list[i];
  list.length = n;
  return list;
};

/* The colours of a glinting piece of glass, worked out once */
const GLINT = Array.from({ length: 257 }, (_, i) => {
  const shine = i / 256;
  return `rgb(${170 + shine * 85} ${214 + shine * 41} ${222 + shine * 33}/${0.62 + shine * 0.38})`;
});
const FIREBALL = [["red", 1.25, 1, "source-over"], ["orange", 0.85, 0.7, "source-over"], ["core", 0.5, 0.36, "lighter"]];
const art = {}; // shared by every visit to the page

/* A soft round blob, drawn once and stamped many times. */
function blob(stops) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = c.height = 64;
  const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach(([at, color]) => f.addColorStop(at, color));
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export function createFx(canvas) {
  const g = canvas.getContext("2d");
  if (!art.red) Object.assign(art, {
    red: blob([[0, "rgb(236 82 14/.95)"], [0.55, "rgb(190 36 8/.6)"], [1, "rgb(120 20 5/0)"]]),
    orange: blob([[0, "rgb(255 190 40/.95)"], [0.55, "rgb(255 110 12/.6)"], [1, "rgb(255 80 0/0)"]]),
    core: blob([[0, "rgb(255 252 225/.95)"], [0.5, "rgb(255 215 90/.55)"], [1, "rgb(255 170 30/0)"]]),
    dark: blob([[0, "rgb(28 24 24/.75)"], [0.6, "rgb(40 34 34/.4)"], [1, "rgb(50 44 44/0)"]]),
    powder: blob([[0, "rgb(206 198 186/.8)"], [0.6, "rgb(200 192 180/.36)"], [1, "rgb(196 188 176/0)"]]),
    grey: blob([[0, "rgb(120 108 104/.55)"], [0.6, "rgb(130 118 112/.28)"], [1, "rgb(140 128 122/0)"]]),
    dust: blob([[0, "rgb(214 170 128/.7)"], [0.6, "rgb(214 170 128/.3)"], [1, "rgb(214 170 128/0)"]]),
  });
  let smoke = [], flames = [], bits = [], parts = [], litter = [], marks = [], flash = 0, ratio = 1, clock = 0;
  let burning = false, blank = true, road = null, moving = false, sheet = null;

  const size = () => {
    ratio = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    blank = true; road = null;
  };
  size();

  const base = () => g.setTransform(ratio, 0, 0, ratio, 0, 0);
  const turned = (c, x, y, r) => {
    const cos = Math.cos(r) * ratio, sin = Math.sin(r) * ratio;
    c.setTransform(cos, sin, -sin, cos, x * ratio, y * ratio);
  };

  const stamp = (img, x, y, wide, tall = wide, turn = 0, alpha = 1) => {
    if (alpha < 0.002) return;
    g.globalAlpha = Math.min(1, alpha);
    if (turn) {
      turned(g, x, y, turn);
      g.drawImage(img, -wide / 2, -tall / 2, wide, tall);
      base();
    } else g.drawImage(img, x - wide / 2, y - tall / 2, wide, tall);
  };

  const drawMark = (c, m) => {
    if (m.kind === "skid") {
      const f = c.createLinearGradient(m.x - m.long, 0, m.x, 0);
      f.addColorStop(0, "rgb(8 8 10/0)");
      f.addColorStop(1, "rgb(8 8 10/.8)");
      c.fillStyle = f;
      c.fillRect(m.x - m.long, m.y, m.long, m.thick);
      c.fillRect(m.x - m.long * 0.92, m.y + m.thick * 1.8, m.long * 0.9, m.thick * 0.8);
      return;
    }
    const rx = m.wide * (0.25 + 0.75 * Math.sqrt(m.age)), oil = m.kind === "oil";
    c.save();
    c.translate(m.x, m.y);
    c.scale(1, oil ? 0.13 : 0.19);
    const f = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    f.addColorStop(0, oil ? "rgb(6 7 10/.92)" : "rgb(5 3 2/.85)");
    f.addColorStop(oil ? 0.82 : 0.55, oil ? "rgb(10 12 18/.82)" : "rgb(12 8 6/.5)");
    f.addColorStop(1, "rgb(10 8 8/0)");
    c.fillStyle = f;
    c.beginPath();
    c.arc(0, 0, rx, 0, 7);
    c.fill();
    if (oil) {
      c.strokeStyle = "rgb(255 190 110/.35)";
      c.lineWidth = rx * 0.05;
      c.beginPath();
      c.arc(0, 0, rx * 0.55, 3.6, 5.1);
      c.stroke();
    }
    c.restore();
  };

  /* A piece of the screen drawn once, on whole device pixels, so it can be copied back unchanged */
  const layer = (x0, y0, x1, y1, paint) => {
    const left = Math.max(0, Math.floor(x0 * ratio)), top = Math.max(0, Math.floor(y0 * ratio));
    const right = Math.min(canvas.width, Math.ceil(x1 * ratio)), bottom = Math.min(canvas.height, Math.ceil(y1 * ratio));
    if (right <= left || bottom <= top) return { img: null };
    const img = document.createElement("canvas"), c = img.getContext("2d");
    img.width = right - left;
    img.height = bottom - top;
    paint(c, left, top);
    return { img, left, top };
  };
  const copy = (l) => {
    if (!l.img) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(l.img, l.left, l.top);
    base();
  };

  /* How high a part's middle is when it touches the road, for the way it is turned. So its corners never sink in. */
  const reach = (p) => (p.tall * Math.abs(Math.cos(p.flip) * Math.cos(p.r)) + p.wide * Math.abs(Math.sin(p.r))) / 2;

  /* Puts a part where it is at its own time: one long throw, two low bounces, then it slides to a stop.
     The whole way is known from the start, so it always ends in its own place on the road. */
  const place = (p) => {
    let gone = 0, t = p.t, high = 0;
    for (const [i, leg] of p.legs.entries()) {
      const s = Math.min(t, leg.len), slide = i === 3;
      gone += slide ? leg.pace * (s - (s * s) / (2 * leg.len)) : leg.pace * s;
      if (t < leg.len) { high = slide ? 0 : leg.from + leg.up * s - (FALL * p.w * s * s) / 2; break; }
      t -= leg.len;
    }
    const left = 1 - gone / p.way;
    p.r = p.tilt - left * p.turn;
    p.flip = left * p.flips * Math.PI * 2;
    p.x = p.to[0] + (p.from[0] - p.to[0]) * left;
    p.high = Math.max(0, high);
    p.y = p.to[1] - reach(p) - p.high;
  };

  const drawPart = (p) => {
    const far = 1 - p.high / (0.7 * p.w), [x, y, wide, tall] = p.cut;
    if (far > 0 && p.shade) { // its own shadow, which gets sharper and darker as it comes down
      const [sx, sy, sw, sh] = p.shade, k = p.wide / wide;
      g.globalAlpha = far * far;
      g.drawImage(sheet, sx, sy, sw, sh, p.x - (sw * k) / 2, p.to[1] - p.tall - ((sh - tall) * k) / 2, sw * k, sh * k);
    }
    g.globalAlpha = 1;
    turned(g, p.x, p.y, p.r);
    const face = Math.cos(p.flip);
    g.scale(1, Math.abs(face) < 0.12 ? 0.12 : face); // turning over in the air: we see it edge on, then its other side
    g.drawImage(sheet, x, y, wide, tall, -p.wide / 2, -p.tall / 2, p.wide, p.tall);
    base();
  };

  /* Broken glass lying on the road. It spreads out from the middle as it falls, and a few pieces catch the light. */
  const drawLitter = (p) => {
    const k = Math.min(1, Math.max(0, (p.t - p.wait) / 0.45)), out = 1 - (1 - k) ** 3;
    if (!k) return;
    const [x, y, wide, tall] = p.cut, W = p.wide * (0.45 + 0.55 * out), H = (p.wide * tall) / wide;
    g.globalAlpha = k * 0.92;
    g.drawImage(sheet, x, y, wide, tall, p.x - W / 2, p.y - H, W, H);
    for (let i = 0; i < 4; i++) {
      const shine = Math.max(0, Math.sin(clock * 1.1 + i * 1.7 + p.x)) ** 24;
      stamp(art.core, p.x + Math.sin(i * 2.4 + p.x) * W * 0.32, p.y - H * (0.4 + 0.2 * Math.cos(i * 3.1)), 0.022 * p.w, 0.022 * p.w, 0, shine * k);
    }
    g.globalAlpha = 1;
  };

  const puff = (x, y, w, kind, vx = 0, vy = 0, from = 0.08, to = 0.3, life = 2) =>
    smoke.push({ x, y, vx, vy, from: from * w, to: to * w, life, t: 0, img: art[kind], r: any(0, 6.28), w });

  /* What the fire has burnt leaves it as smoke: black and small at first, then grey, wide and thin */
  const fire = createFire((x, y, w, vx, vy) => {
    puff(x, y, w, "dark", vx * 0.6, vy * 0.6, 0.035, any(0.19, 0.34), any(2, 3.4));
    smoke[smoke.length - 1].hot = true;
  });

  /* Road dust from a skid or a landing */
  const dust = (x, ground, w, n, k = 1) => {
    for (let i = 0; i < n; i++) puff(x + any(-0.2, 0.2) * w, ground - any(0, 0.04) * w, w, "dust", any(-0.7, 0.7) * w * k, -any(0.02, 0.2) * w * k, 0.06, any(0.16, 0.34) * k, any(0.6, 1.3));
  };
  const sparks = (x, y, w, n, floor) => {
    for (let i = 0; i < n; i++) bits.push({ kind: "spark", x, y, floor, w, vx: any(-1.5, 1.5) * w, vy: any(-1.7, 0.2) * w, t: 0, life: any(0.3, 1) });
  };

  return {
    size,
    puff,
    dust,
    sparks,
    /* Marks left on the road: black rubber, scorched tar and leaking fluid */
    skid(x, y, long, thick) {
      marks.push({ kind: "skid", x, y, long, thick });
      road = null;
    },
    stain(kind, x, y, wide) {
      marks.push({ kind, x, y, wide, age: 0 });
      road = null;
    },
    scroll(d) {
      if (!marks.length) return;
      marks.forEach((m) => { m.x -= d; });
      road = null;
      moving = true;
    },
    /* The picture with all the parts on it, made ready before the crash needs it */
    async load(img) {
      await img.decode();
      sheet = await createImageBitmap(img);
    },
    /* A whole part of the car, or a lump of the divider. cut and shade: the places of it and its shadow on the sheet, wide: its size on the page,
       from: where it breaks off, to: where it ends up on the road, up: how hard it is thrown, turn and flips: how it spins,
       tilt: how it lies, hard: it strikes sparks. settled: it lies there already. */
    part({ cut, shade, wide, w, from, to, up, turn, flips = 0, tilt = 0, hard = false }, settled = false) {
      const p = { cut, shade, wide, tall: (wide * cut[3]) / cut[2], w, from, to, turn, flips, tilt, hard, t: 0, leg: 0, r: tilt - turn, flip: 0, high: 0 };
      const G = FALL * w, v = up * w, drop = Math.max(0, to[1] - reach(p) - from[1]);
      const land = Math.sqrt(v * v + 2 * G * drop), v2 = land * 0.27, v3 = v2 * 0.3;
      p.legs = [
        { len: (v + land) / G, up: v, from: drop, pace: 1 },
        { len: (2 * v2) / G, up: v2, from: 0, pace: 0.62 },
        { len: (2 * v3) / G, up: v3, from: 0, pace: 0.45 },
        { len: 0.5, up: 0, from: 0, pace: 0.4 },
      ];
      p.way = p.legs.reduce((sum, l, i) => sum + l.len * l.pace * (i === 3 ? 0.5 : 1), 0);
      if (settled) { p.t = 99; p.leg = 4; }
      place(p);
      parts.push(p);
      parts.sort((a, b) => a.to[1] - b.to[1]); // the nearest one is drawn last
    },
    /* Glass on the road. x, y: the middle of its front edge, wait: seconds until it comes down */
    litter({ cut, wide, w, x, y, wait = 0 }, settled = false) {
      litter.push({ cut, wide, w, x, y, wait, t: settled ? 99 : 0 });
    },
    noParts() { parts = []; litter = []; },
    /* The spray of window glass in the air. What reaches the road is drawn by litter. */
    glass(x, y, w, n, floor, push = 0) {
      for (let i = 0; i < n; i++) bits.push({
        kind: "glass", x: x + any(-0.08, 0.08) * w, y: y + any(-0.05, 0.05) * w, floor, w, s: any(0.003, 0.008) * w,
        vx: (any(-0.8, 0.8) + push) * w, vy: any(-1.3, 0.1) * w, r: any(0, 6.28), vr: any(-14, 14), glint: any(0, 6.28), t: 0, life: any(0.35, 0.85),
      });
    },
    /* Cement ground to powder: a pale cloud that hangs where the car struck */
    powder(x, y, w, n) {
      for (let i = 0; i < n; i++) puff(x + any(-0.05, 0.05) * w, y + any(-0.1, 0.12) * w, w, "powder", any(-0.75, 0.35) * w, any(-0.5, 0.06) * w, 0.05, any(0.14, 0.32), any(0.9, 2.2));
    },
    /* The moment of impact: a white flash and a fireball */
    boom(x, y, w) {
      flash = 1;
      for (let i = 0; i < 46; i++) {
        const a = any(0, 6.28), v = any(0.2, 1.5);
        flames.push({ x, y, vx: Math.cos(a) * v * w, vy: Math.sin(a) * v * w * 0.7 - 0.25 * w, s: any(0.08, 0.2) * w, t: 0, life: any(0.25, 0.75), w });
      }
      for (let i = 0; i < 14; i++) puff(x, y, w, "dark", any(-0.5, 0.5) * w, any(-0.6, 0.1) * w, 0.1, any(0.35, 0.6), any(1.4, 2.6));
    },
    /* The fire in the engine and under it: see fire.js */
    burn(where) {
      burning = true;
      fire.light(where);
    },
    /* wind: how fast the air goes past, sideways */
    update(dt, wind = 0) {
      clock += dt;
      fire.update(dt, wind);
      flash = Math.max(0, flash - dt * 5);
      const slow = Math.exp(-dt * 0.9), k = 1 - Math.exp(-dt * 1.2), drag = Math.exp(-dt * 4);
      keep(smoke, (p) => {
        if ((p.t += dt) >= p.life) return false;
        if (p.hot) { // warm smoke keeps climbing, more slowly as it cools, and goes with the wind
          p.vx += (wind - p.vx) * k;
          p.vy += (-0.2 * p.w * (1 - p.t / p.life) - p.vy) * k;
        } else {
          p.vx *= slow;
          p.vy *= slow;
        }
        p.x += (p.vx + Math.sin(clock * 1.7 + p.r) * 0.03 * p.w) * dt;
        p.y += p.vy * dt;
        return true;
      });
      keep(flames, (p) => {
        if ((p.t += dt) >= p.life) return false;
        p.vx *= drag;
        p.vy = p.vy * drag - 0.5 * p.w * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        return true;
      });
      for (const p of litter) p.t += dt;
      for (const p of parts) {
        if (p.leg > 3) continue;
        p.t += dt;
        place(p);
        if (p.leg === 0 && p.hard && Math.random() < dt * 50) puff(p.x, p.y, p.w, "grey", 0, 0, 0.03, any(0.07, 0.12), any(0.4, 0.8)); // it trails smoke
        let end = 0;
        for (let i = 0; i <= p.leg; i++) end += p.legs[i].len;
        if (p.t < end) continue;
        p.leg++;
        if (p.leg > 2) continue;
        const k = p.leg === 1 ? 1 : 0.4;
        dust(p.x, p.to[1], p.w, Math.round(7 * k), 0.6 * k + 0.2);
        if (p.hard) sparks(p.x, p.to[1] - 2, p.w * 0.6, Math.round(12 * k), p.to[1]);
      }
      keep(bits, (b) => {
        if ((b.t += dt) >= b.life) return false;
        b.vy += FALL * b.w * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.vr) b.r += b.vr * dt;
        if (b.y >= b.floor) {
          b.y = b.floor;
          b.vy *= -0.42;
          b.vx *= 0.68;
        }
        return true;
      });
    },
    draw() {
      const empty = !burning && !flash && !smoke.length && !flames.length && !bits.length && !parts.length && !litter.length && !marks.length;
      if (empty && blank) return;
      base();
      g.clearRect(0, 0, canvas.width, canvas.height);
      blank = empty;
      if (empty) return;
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      if (road) copy(road);
      else if (marks.length) {
        let grown = !moving;
        for (const m of marks) {
          if (m.kind !== "skid") { m.age = Math.min(1, m.age + 0.006); if (m.age < 1) grown = false; }
        }
        if (grown) { // the marks have stopped spreading, so they are drawn once and copied after that
          let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
          for (const m of marks) {
            const skid = m.kind === "skid";
            x0 = Math.min(x0, m.x - (skid ? m.long : m.wide) - 2);
            x1 = Math.max(x1, m.x + (skid ? 0 : m.wide) + 2);
            y0 = Math.min(y0, m.y - (skid ? 0 : m.wide * 0.2) - 2);
            y1 = Math.max(y1, m.y + (skid ? m.thick * 2.6 : m.wide * 0.2) + 2);
          }
          road = layer(x0, y0, x1, y1, (c, left, top) => {
            c.setTransform(ratio, 0, 0, ratio, -left, -top);
            for (const m of marks) drawMark(c, m);
          });
          copy(road);
        } else for (const m of marks) drawMark(g, m);
      }
      moving = false;
      if (sheet) {
        litter.forEach(drawLitter);
        parts.forEach(drawPart);
      }
      for (const p of smoke) {
        const k = p.t / p.life, s = p.from + (p.to - p.from) * Math.sqrt(k);
        const a = Math.min(1, k * 6) * (1 - k);
        if (p.hot) { // the soot thins out as it mixes with air
          stamp(p.img, p.x, p.y, s * 2, s * 2, 0, a * (1 - k));
          stamp(art.grey, p.x, p.y, s * 2, s * 2, 0, a * k);
        } else stamp(p.img, p.x, p.y, s * 2, s * 2, 0, a);
      }
      /* the fireball of the impact: red outside, orange inside, a pale heart */
      if (flames.length) for (const [img, wide, until, mode] of FIREBALL) {
        g.globalCompositeOperation = mode;
        for (const p of flames) {
          const k = p.t / p.life;
          if (k > until) continue;
          const s = p.s * (0.7 + k) * wide, turn = Math.atan2(p.vx, -p.vy);
          stamp(art[img], p.x, p.y, s, s * 1.2, turn, 1 - (k / until) ** 2);
        }
      }
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      fire.draw(g);
      for (const b of bits) {
        const k = b.t / b.life;
        if (b.kind === "glass") {
          const s = Math.sin(b.glint + b.r);
          g.globalAlpha = Math.min(1, (1 - k) * 2.5);
          g.fillStyle = GLINT[Math.round(Math.max(0, s) ** 8 * 256)];
          turned(g, b.x, b.y, b.r);
          g.fillRect(-b.s, -b.s * 0.5, b.s * 2, b.s);
          continue;
        }
        base();
        g.globalAlpha = 1;
        g.strokeStyle = k < 0.5 ? "#fff1b0" : "#ff8a1f";
        g.lineWidth = Math.max(1, 0.004 * b.w);
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(b.x, b.y);
        g.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
        g.stroke();
      }
      base();
      g.globalAlpha = 1;
      if (flash) {
        g.globalAlpha = flash * 0.55;
        g.fillStyle = "#fff6dc";
        g.fillRect(0, 0, canvas.width, canvas.height);
      }
      g.globalAlpha = 1;
    },
    clear() {
      smoke = []; flames = []; bits = []; parts = []; litter = []; marks = []; flash = 0; burning = false; road = null; blank = true; fire.clear();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
