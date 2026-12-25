// Fire, smoke, sparks, broken glass and torn metal for the crash, all drawn on one canvas.
// Sizes and speeds are measured in car widths (w), so the crash looks the same on every screen.

const any = (a, b) => a + Math.random() * (b - a);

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
  const art = {
    red: blob([[0, "rgb(236 82 14/.95)"], [0.55, "rgb(190 36 8/.6)"], [1, "rgb(120 20 5/0)"]]),
    orange: blob([[0, "rgb(255 190 40/.95)"], [0.55, "rgb(255 110 12/.6)"], [1, "rgb(255 80 0/0)"]]),
    core: blob([[0, "rgb(255 252 225/.95)"], [0.5, "rgb(255 215 90/.55)"], [1, "rgb(255 170 30/0)"]]),
    dark: blob([[0, "rgb(28 24 24/.75)"], [0.6, "rgb(40 34 34/.4)"], [1, "rgb(50 44 44/0)"]]),
    grey: blob([[0, "rgb(120 108 104/.55)"], [0.6, "rgb(130 118 112/.28)"], [1, "rgb(140 128 122/0)"]]),
    dust: blob([[0, "rgb(214 170 128/.7)"], [0.6, "rgb(214 170 128/.3)"], [1, "rgb(214 170 128/0)"]]),
    glow: blob([[0, "rgb(255 170 50/.55)"], [1, "rgb(255 120 20/0)"]]),
  };
  let smoke = [], flames = [], bits = [], rings = [], marks = [], flash = 0, fire = null, ratio = 1, clock = 0, owed = 0, owedSmoke = 0;

  const size = () => {
    ratio = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
  };
  size();

  const stamp = (img, x, y, wide, tall = wide, turn = 0, alpha = 1) => {
    g.globalAlpha = Math.max(0, Math.min(1, alpha));
    if (turn) {
      g.save();
      g.translate(x, y);
      g.rotate(turn);
      g.drawImage(img, -wide / 2, -tall / 2, wide, tall);
      g.restore();
    } else g.drawImage(img, x - wide / 2, y - tall / 2, wide, tall);
  };

  const puff = (x, y, w, kind, vx = 0, vy = 0, from = 0.08, to = 0.3, life = 2) =>
    smoke.push({ x, y, vx, vy, from: from * w, to: to * w, life, t: 0, img: art[kind], r: any(0, 6.28), w });

  return {
    size,
    puff,
    /* Marks left on the road: black rubber, scorched tar and leaking fluid */
    skid(x, y, long, thick) {
      marks.push({ kind: "skid", x, y, long, thick });
    },
    stain(kind, x, y, wide) {
      marks.push({ kind, x, y, wide, age: 0 });
    },
    scroll(d) {
      marks.forEach((m) => { m.x -= d; });
    },
    /* A whole part torn off the car, cut out of its photo. outline: corners as parts of the photo. */
    part(photo, outline, x, y, w, floor, vx, vy, vr) {
      if (!photo.naturalWidth) return;
      const W = photo.naturalWidth, H = photo.naturalHeight, k = w / W;
      const xs = outline.map((p) => p[0] * W), ys = outline.map((p) => p[1] * H), left = Math.min(...xs), top = Math.min(...ys);
      const cut = document.createElement("canvas"), c = cut.getContext("2d");
      cut.width = Math.ceil(Math.max(...xs) - left);
      cut.height = Math.ceil(Math.max(...ys) - top);
      c.beginPath();
      xs.forEach((px, i) => c[i ? "lineTo" : "moveTo"](px - left, ys[i] - top));
      c.closePath();
      c.clip();
      c.drawImage(photo, -left, -top);
      c.strokeStyle = "rgb(190 196 206/.8)"; // bare metal where it tore
      c.lineWidth = 3;
      c.stroke();
      bits.push({ kind: "part", img: cut, wide: cut.width * k, tall: cut.height * k, x, y, floor, w, vx: vx * w, vy: vy * w, r: 0, vr });
    },
    /* Road dust from a skid or a landing */
    dust(x, ground, w, n, k = 1) {
      for (let i = 0; i < n; i++) puff(x + any(-0.2, 0.2) * w, ground - any(0, 0.04) * w, w, "dust", any(-0.7, 0.7) * w * k, -any(0.02, 0.2) * w * k, 0.06, any(0.16, 0.34) * k, any(0.6, 1.3));
    },
    sparks(x, y, w, n, floor) {
      for (let i = 0; i < n; i++) bits.push({ kind: "spark", x, y, floor, w, vx: any(-1.5, 1.5) * w, vy: any(-1.7, 0.2) * w, t: 0, life: any(0.3, 1) });
    },
    /* Tempered car glass breaks into small cubes and a few long splinters */
    glass(x, y, w, n, floor, push = 0) {
      for (let i = 0; i < n; i++) {
        const long = i % 9 === 0, s = (long ? any(0.018, 0.034) : any(0.005, 0.012)) * w;
        bits.push({
          kind: "glass", x: x + any(-0.05, 0.05) * w, y: y + any(-0.05, 0.05) * w, floor: floor + any(-0.03, 0.07) * w, w,
          vx: (any(-0.8, 0.8) + push) * w, vy: any(-1.4, 0.1) * w, s, r: any(0, 6.28), vr: any(-14, 14),
          pts: long ? [[-1, 0], [0.9, -0.28], [0.2, 0.3]] : [[-0.7, -0.6], [0.7, -0.5], [0.55, 0.65], [-0.6, 0.5]], glint: any(0, 6.28),
        });
      }
    },
    /* Bits of body panel: black paint outside, bare metal on the torn edge */
    metal(x, y, w, n, floor) {
      for (let i = 0; i < n; i++) {
        const corners = 5 + (i % 3);
        bits.push({
          kind: "metal", x, y, floor: floor + any(-0.02, 0.07) * w, w, vx: any(-1.1, 1.1) * w, vy: any(-1.8, -0.4) * w,
          s: any(0.012, 0.038) * w, r: any(0, 6.28), vr: any(-12, 12),
          pts: Array.from({ length: corners }, (_, k) => {
            const a = (k / corners) * 6.28, far = any(0.45, 1.2);
            return [Math.cos(a) * far, Math.sin(a) * far * 0.55];
          }),
        });
      }
    },
    /* The moment of impact: a white flash, a fireball and a ring of pushed air */
    boom(x, y, w) {
      flash = 1;
      rings.push({ x, y, w, t: 0 });
      for (let i = 0; i < 46; i++) {
        const a = any(0, 6.28), v = any(0.2, 1.5);
        flames.push({ x, y, vx: Math.cos(a) * v * w, vy: Math.sin(a) * v * w * 0.7 - 0.25 * w, s: any(0.08, 0.2) * w, t: 0, life: any(0.25, 0.75), w, burst: true, r: any(0, 6.28) });
      }
      for (let i = 0; i < 14; i++) puff(x, y, w, "dark", any(-0.5, 0.5) * w, any(-0.6, 0.1) * w, 0.1, any(0.35, 0.6), any(1.4, 2.6));
    },
    /* The engine fire. where() gives the burning spot on each frame. */
    burn(where) {
      fire = { where, age: 0 };
    },
    /* moving: the car's own speed, so the flames trail behind it */
    update(dt) {
      clock += dt;
      if (fire) {
        fire.age += dt;
        const [x, y, w] = fire.where(), strong = fire.age < 5 ? 1 : Math.max(0.28, 1 - (fire.age - 5) / 4);
        owed += dt * 105 * strong;
        for (; owed >= 1; owed--) {
          const off = any(-1, 1);
          flames.push({ x: x + off * 0.11 * w, y: y + any(-0.012, 0.022) * w, vx: -off * 0.07 * w, vy: -any(0.24, 0.6) * w * strong, s: any(0.09, 0.165) * w * (0.55 + 0.45 * strong) * (1 - Math.abs(off) * 0.35), t: 0, life: any(0.28, 0.62), w, r: any(0, 6.28) });
        }
        owedSmoke += dt * (fire.age < 5 ? 15 : 9);
        for (; owedSmoke >= 1; owedSmoke--) {
          puff(x + any(-0.05, 0.05) * w, y - any(0.1, 0.18) * w, w, fire.age < 3.5 && Math.random() < 0.7 ? "dark" : "grey", any(-0.14, 0.02) * w, -any(0.16, 0.3) * w, 0.07, any(0.2, 0.42), any(1.8, 3));
        }
      }
      flash = Math.max(0, flash - dt * 5);
      rings = rings.filter((o) => (o.t += dt) < 0.45);
      smoke = smoke.filter((p) => {
        if ((p.t += dt) >= p.life) return false;
        const slow = Math.exp(-dt * 0.9);
        p.vx *= slow;
        p.vy *= slow;
        p.x += (p.vx + Math.sin(clock * 1.7 + p.r) * 0.03 * p.w) * dt;
        p.y += p.vy * dt;
        return true;
      });
      flames = flames.filter((p) => {
        if ((p.t += dt) >= p.life) return false;
        if (p.burst) {
          p.vx *= Math.exp(-dt * 4);
          p.vy = p.vy * Math.exp(-dt * 4) - 0.5 * p.w * dt;
        } else {
          p.vy -= 0.55 * p.w * dt; // hot air rises faster and faster
          p.vx += Math.sin(clock * 13 + p.r) * 0.75 * p.w * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        return true;
      });
      bits = bits.filter((b) => {
        if (b.kind === "spark" && (b.t += dt) >= b.life) return false;
        if (b.still) return true;
        b.vy += 3.6 * b.w * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.r !== undefined) b.r += b.vr * dt;
        if (b.y >= b.floor) {
          b.y = b.floor;
          b.vy *= -(b.kind === "glass" || b.kind === "spark" ? 0.42 : 0.3);
          b.vx *= 0.68;
          b.vr *= 0.5;
          if (-b.vy < 0.12 * b.w) {
            b.vy = 0;
            if (b.kind !== "spark" && Math.abs(b.vx) < 0.05 * b.w) {
              b.still = true;
              b.r = b.kind === "glass" ? b.r : any(-0.16, 0.16);
            }
          }
        }
        return true;
      });
    },
    draw() {
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      for (const m of marks) {
        if (m.kind === "skid") {
          const f = g.createLinearGradient(m.x - m.long, 0, m.x, 0);
          f.addColorStop(0, "rgb(8 8 10/0)");
          f.addColorStop(1, "rgb(8 8 10/.8)");
          g.fillStyle = f;
          g.fillRect(m.x - m.long, m.y, m.long, m.thick);
          g.fillRect(m.x - m.long * 0.92, m.y + m.thick * 1.8, m.long * 0.9, m.thick * 0.8);
          continue;
        }
        m.age = Math.min(1, m.age + 0.006);
        const rx = m.wide * (0.25 + 0.75 * Math.sqrt(m.age)), oil = m.kind === "oil";
        g.save();
        g.translate(m.x, m.y);
        g.scale(1, oil ? 0.13 : 0.19);
        const f = g.createRadialGradient(0, 0, 0, 0, 0, rx);
        f.addColorStop(0, oil ? "rgb(6 7 10/.92)" : "rgb(5 3 2/.85)");
        f.addColorStop(oil ? 0.82 : 0.55, oil ? "rgb(10 12 18/.82)" : "rgb(12 8 6/.5)");
        f.addColorStop(1, "rgb(10 8 8/0)");
        g.fillStyle = f;
        g.beginPath();
        g.arc(0, 0, rx, 0, 7);
        g.fill();
        if (oil) {
          g.strokeStyle = "rgb(255 190 110/.35)";
          g.lineWidth = rx * 0.05;
          g.beginPath();
          g.arc(0, 0, rx * 0.55, 3.6, 5.1);
          g.stroke();
        }
        g.restore();
      }
      for (const p of smoke) {
        const k = p.t / p.life, s = p.from + (p.to - p.from) * Math.sqrt(k);
        stamp(p.img, p.x, p.y, s * 2, s * 2, 0, Math.min(1, k * 6) * (1 - k));
      }
      if (fire) {
        const [x, y, w] = fire.where();
        stamp(art.glow, x, y - 0.04 * w, w * 0.55, w * 0.4, 0, 0.75 + Math.sin(clock * 31) * 0.12 + Math.sin(clock * 17) * 0.1);
      }
      /* red outside, orange inside, a pale heart: each drawn as tongues stretched along the way they move */
      for (const [img, wide, until, mode] of [["red", 1.25, 1, "source-over"], ["orange", 0.85, 0.7, "source-over"], ["core", 0.5, 0.36, "lighter"]]) {
        g.globalCompositeOperation = mode;
        for (const p of flames) {
          const k = p.t / p.life;
          if (k > until) continue;
          const s = p.s * (p.burst ? 0.7 + k : 1 - k * 0.55) * wide, turn = Math.atan2(p.vx, -p.vy);
          stamp(art[img], p.x, p.y, s, s * (p.burst ? 1.2 : 1.9), turn, 1 - (k / until) ** 2);
        }
      }
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      for (const b of bits) {
        if (b.kind === "spark") {
          g.strokeStyle = b.t / b.life < 0.5 ? "#fff1b0" : "#ff8a1f";
          g.lineWidth = Math.max(1, 0.004 * b.w);
          g.lineCap = "round";
          g.beginPath();
          g.moveTo(b.x, b.y);
          g.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
          g.stroke();
          continue;
        }
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.r);
        if (b.kind === "part") {
          g.drawImage(b.img, -b.wide / 2, -b.tall / 2, b.wide, b.tall);
          g.restore();
          continue;
        }
        g.beginPath();
        b.pts.forEach(([px, py], i) => g[i ? "lineTo" : "moveTo"](px * b.s, py * b.s));
        g.closePath();
        if (b.kind === "glass") {
          const shine = Math.max(0, Math.sin(b.glint + clock * 2 + b.r)) ** 12;
          g.fillStyle = `rgb(${170 + shine * 85} ${214 + shine * 41} ${222 + shine * 33}/${0.62 + shine * 0.38})`;
          g.fill();
          g.strokeStyle = "rgb(255 255 255/.75)";
          g.lineWidth = 0.7;
          g.stroke();
        } else {
          g.fillStyle = "#15161b";
          g.fill();
          g.strokeStyle = "rgb(170 176 188/.65)";
          g.lineWidth = 1;
          g.stroke();
        }
        g.restore();
      }
      for (const o of rings) {
        const k = o.t / 0.45;
        g.globalAlpha = 1 - k;
        g.strokeStyle = "#fff4da";
        g.lineWidth = (1 - k) * 0.035 * o.w;
        g.beginPath();
        g.arc(o.x, o.y, o.w * (0.1 + 0.75 * k ** 0.5), 0, 7);
        g.stroke();
      }
      if (flash) {
        g.globalAlpha = flash * 0.55;
        g.fillStyle = "#fff6dc";
        g.fillRect(0, 0, canvas.width, canvas.height);
      }
      g.globalAlpha = 1;
    },
    clear() {
      smoke = []; flames = []; bits = []; rings = []; marks = []; flash = 0; fire = null;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
    },
  };
}
