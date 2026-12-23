// The fabric and dust of the logo reveal, drawn on one canvas. The cloth falls like a sari let go of:
// it slides down the logo, piles up in folds at the bottom, and is then gathered up in his hand.
import { clamp } from "./engine.js";

const COLS = 30, ROWS = 18;
const mix = (a, b, p) => a + (b - a) * p;
const soft = (p) => p * p * (3 - 2 * p);

// box: the covered logo. fall runs 0 to 1 while it slides down, gather 0 to 1 while he bundles it up.
// fist is his hand, wind how fast the trailer is moving.
export function drape(ctx, box, H, { t, fall = 0, gather = 0, grab = 0, fist, wind = 0, alpha = 1 }) {
  if (alpha <= 0) return;
  const floor = box.y + box.h;
  const vert = [];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
    const u = i / (COLS - 1), v = j / (ROWS - 1);
    // the side he pulls lets go first, the far side follows like a wave
    const p = clamp((fall * 1.5 - (1 - u) * 0.5));
    const drop = p * p * (1.6 - 0.6 * p);
    const restTop = box.y + box.h * 0.26 * Math.abs(2 * u - 1) ** 4 + Math.sin(u * 19) * box.h * 0.035;
    const heap = box.h * (0.17 + 0.09 * Math.sin(u * 13 + 1) + 0.05 * Math.sin(u * 29)); // the pile is lumpy
    const top = mix(restTop, floor - heap, drop);
    const loose = 1 - (floor - top) / (floor - restTop); // how much cloth has nowhere to go but into folds
    let x = box.x + u * box.w + (u - 0.5) * v * H * 0.08;
    let y = mix(top, floor + (j === ROWS - 1 ? Math.sin(u * 31) * 1.3 : 0), v);
    // hanging folds run down it; fallen cloth buckles into rolls across it and spreads out at the foot
    const roll = v * Math.PI * 7 + u * 9 + Math.sin(u * 7) * 2;
    y += Math.sin(roll) * loose * H * 0.045 * Math.sin(v * Math.PI);
    x += Math.sin(roll * 0.8 + 1.7) * loose * H * 0.075 + (u - 0.5) * loose * v * H * 0.2 + Math.sin(u * 40) * loose * H * 0.015;
    // wind on the road
    x -= wind * v * v * H * 0.12 - Math.sin(t * 17 + u * 9) * wind * v * H * 0.03;
    y += Math.sin(t * 23 + u * 13) * wind * v * H * 0.022;
    if (fist) {
      // the corner stays in his fingers, the cloth beside it hangs from them
      const hold = grab * clamp((u - 0.72) / 0.28) ** 2 * (1 - v) ** 1.5;
      x = mix(x, fist.x, hold); y = mix(y, fist.y, hold);
      // then he scoops the heap up into a bundle that swings from his hand
      const g = soft(clamp(gather * 1.6 - (1 - u) * 0.6));
      const bx = fist.x + Math.sin(roll) * H * 0.09 + (u - 0.6) * H * 0.16;
      const by = fist.y + v * H * 0.34 + Math.sin(roll * 1.3) * H * 0.05;
      x = mix(x, bx, g); y = mix(y, by, g) - Math.sin(g * Math.PI) * H * 0.06;
    }
    vert.push({ x, y, roll, loose, u, v });
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = "rgb(0 0 0/.35)"; ctx.shadowBlur = 5; ctx.shadowOffsetY = 3;
  ctx.lineJoin = "round"; ctx.lineWidth = 0.9;
  for (let j = 0; j < ROWS - 1; j++) for (let i = 0; i < COLS - 1; i++) {
    const a = vert[j * COLS + i], b = vert[j * COLS + i + 1], c = vert[(j + 1) * COLS + i + 1], d = vert[(j + 1) * COLS + i];
    // satin light: soft standing folds while it hangs, bright ridges and deep creases once it has bunched up
    const hang = Math.sin(a.u * 34) * 0.6 + Math.sin(a.u * 15 + 2) * 0.4;
    const ridge = Math.cos(a.roll), sheen = Math.max(0, Math.sin(a.u * 6 + a.v * 3 - 1)) ** 6;
    const light = clamp((42 + hang * 13 * (1 - a.loose * 0.6) + ridge * a.loose * 19 + sheen * 14 - a.v * 8) / 100, 0.14, 0.68) * 100;
    ctx.fillStyle = ctx.strokeStyle = `hsl(353 76% ${light}%)`;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
    ctx.fill(); ctx.shadowColor = "transparent"; ctx.stroke();
  }
  // gold border at the foot and along the edge that falls
  ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 1.5;
  for (const row of [ROWS - 1, 0]) {
    ctx.beginPath();
    for (let i = 0; i < COLS; i++) { const p = vert[row * COLS + i]; i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); }
    ctx.stroke();
  }
  ctx.restore();
}

// Little puffs thrown back by the wheels. age runs 0 to 1.
export function dust(ctx, x, y, age, H, dir) {
  if (age <= 0 || age >= 1) return;
  for (let i = 0; i < 6; i++) {
    const s = ((i * 37) % 11) / 11;
    ctx.fillStyle = `rgb(120 108 92/${(1 - age) * 0.3})`;
    ctx.beginPath();
    ctx.arc(x + dir * age * H * (0.25 + s * 0.55), y - age * H * (0.06 + s * 0.2), H * (0.025 + s * 0.035) * (0.5 + age), 0, 7);
    ctx.fill();
  }
}

// The trailer, drawn to measure: plank deck, steel chassis, leaf springs, mudguards, tail lamp and tow hook.
export function trailerArt(d) {
  const { x, top, w, H, wheel, ground, hook } = d;
  const th = H * 0.085, axles = [x + w * 0.27, x + w * 0.72], axleY = ground - wheel / 2;
  const posts = [0.015, 0.33, 0.66, 0.965].map((u) => `<rect x="${x + w * u}" y="${top - H * 0.07}" width="${H * 0.035}" height="${H * 0.08}" rx="1" fill="#2a2c34"/>`).join("");
  const planks = Array.from({ length: 9 }, (_, i) => `<path d="M${x + (w * (i + 1)) / 10} ${top}v${th * 0.55}" stroke="#5a3a1c" stroke-width="1"/>`).join("");
  const under = axles.map((a) => `
    <path d="M${a - wheel * 0.62} ${top + th + 1}Q${a} ${axleY + H * 0.05} ${a + wheel * 0.62} ${top + th + 1}" fill="none" stroke="#4a4d57" stroke-width="${H * 0.022}"/>
    <path d="M${a - wheel * 0.6} ${axleY - wheel * 0.12}A${wheel * 0.62} ${wheel * 0.62} 0 0 1 ${a + wheel * 0.6} ${axleY - wheel * 0.12}" fill="none" stroke="#1a1b20" stroke-width="${H * 0.05}" stroke-linecap="round"/>
    <rect x="${a - wheel * 0.72}" y="${axleY - wheel * 0.12}" width="${H * 0.03}" height="${wheel * 0.42}" fill="#15161a"/>`).join("");
  return `<defs>
      <linearGradient id="in-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6cad3"/><stop offset=".35" stop-color="#565a66"/><stop offset="1" stop-color="#202128"/></linearGradient>
      <linearGradient id="in-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d39a5c"/><stop offset="1" stop-color="#8a5a2c"/></linearGradient>
    </defs>${posts}
    <path d="M${x + w} ${top + th * 0.8}L${hook} ${top + th * 1.25}" stroke="url(#in-steel)" stroke-width="${H * 0.045}" stroke-linecap="round"/>
    <circle cx="${hook}" cy="${top + th * 1.25}" r="${H * 0.035}" fill="#2a2c34" stroke="#c6cad3" stroke-width="1"/>
    <rect x="${x}" y="${top}" width="${w}" height="${th * 0.55}" rx="1" fill="url(#in-wood)"/>${planks}
    <rect x="${x}" y="${top + th * 0.5}" width="${w}" height="${th * 0.75}" rx="2" fill="url(#in-steel)"/>
    <rect x="${x}" y="${top + th * 0.55}" width="${H * 0.055}" height="${th * 0.6}" rx="1" fill="#ff3b2f"/>
    <rect x="${x + w * 0.48}" y="${top + th * 0.7}" width="${H * 0.07}" height="${th * 0.32}" fill="#ffb000"/>${under}`;
}
