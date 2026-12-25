// Turns the photo of the Thar into a wreck, for the crash on the 404 page.
// The damage is painted on the photo first, then the whole picture is bent like sheet metal.
import { carImg, clamp } from "../engine.js";

const COLS = 34, ROWS = 17;
// The same "random" numbers every time, so the wreck always looks the same
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

/* Where a point of the photo ends up. u and v run from 0 to 1 across the photo. */
export function bend(u, v, n1 = 0.5, n2 = 0.5) {
  const front = clamp((u - 0.66) / 0.34), low = clamp(v / 0.75);
  let x = u, y = v;
  x -= 0.15 * front ** 1.6 * (0.75 + 0.25 * Math.sin(v * 9)); // the nose is pushed in
  y += 0.055 * front ** 1.5; // and hangs down
  y -= 0.05 * Math.sin(Math.PI * front) * (1 - low); // the wing buckles upwards
  x += Math.sin(v * 38 + u * 12) * 0.008 * front; // folds in the metal
  y += Math.sin(u * 75) * 0.014 * front;
  y += 0.075 * Math.exp(-(((u - 0.4) / 0.13) ** 2)) * clamp(1 - v / 0.42); // the roof is caved in
  y += 0.03 * Math.exp(-(((u - 0.12) / 0.06) ** 2)) * clamp(1 - v / 0.3);
  const rough = 0.004 + 0.014 * front;
  return [x + (n1 - 0.5) * rough, y + (n2 - 0.5) * rough];
}

function paint(g, W, H) {
  const r = rng(41), any = (a, b) => a + r() * (b - a);
  const shape = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x * W, y * H)); g.closePath(); };
  const line = (x, y, dx, dy, color, wide) => {
    g.beginPath();
    g.moveTo(x * W, y * H);
    g.lineTo((x + dx * 0.5) * W, (y + dy * 0.5 + any(-0.006, 0.006)) * H);
    g.lineTo((x + dx) * W, (y + dy) * H);
    g.strokeStyle = color;
    g.lineWidth = wide;
    g.stroke();
  };

  /* the front wheel is gone: cut it out, leave a dark arch with the bare brake disc */
  const wx = 0.835 * W, wy = 0.79 * H, tyre = 0.106 * W;
  g.globalCompositeOperation = "destination-out";
  g.beginPath(); g.arc(wx, wy, tyre, 0, 7); g.fill();
  g.globalCompositeOperation = "destination-over";
  g.fillStyle = "#08090b";
  shape([[0.725, 0.76], [0.735, 0.6], [0.78, 0.53], [0.88, 0.53], [0.935, 0.62], [0.945, 0.74]]); g.fill();
  g.globalCompositeOperation = "source-over";
  g.beginPath(); g.arc(wx, wy - 0.052 * W, 0.036 * W, 0, 7); g.fillStyle = "#3f4249"; g.fill();
  g.beginPath(); g.arc(wx, wy - 0.052 * W, 0.014 * W, 0, 7); g.fillStyle = "#15161a"; g.fill();

  g.globalCompositeOperation = "source-atop"; // from here on only the car itself is painted
  /* open engine bay where the bonnet was */
  shape([[0.645, 0.33], [0.78, 0.34], [0.9, 0.38], [0.935, 0.44], [0.9, 0.47], [0.76, 0.42], [0.645, 0.41]]);
  g.fillStyle = "#0a0b0d"; g.fill();
  for (let i = 0; i < 16; i++) {
    g.fillStyle = ["#4b4e55", "#33363c", "#74777e", "#5b2f22"][i % 4];
    g.fillRect(any(0.66, 0.89) * W, any(0.355, 0.42) * H, any(0.01, 0.035) * W, any(0.015, 0.04) * H);
  }

  /* broken windows */
  const teeth = (ax, ay, bx, by, inx, iny, n) => { // splinters still held in the rubber seal along one edge
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = t0 + any(0.5, 1.1) / n, tip = (t0 + t1) / 2 + any(-0.35, 0.35) / n, far = r() < 0.2 ? any(0.7, 1) : any(0.12, 0.5);
      const at = (t) => [(ax + (bx - ax) * Math.min(1, t)) * W, (ay + (by - ay) * Math.min(1, t)) * H];
      const [x0, y0] = at(t0), [x1, y1] = at(t1), [mx, my] = at(tip);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(mx + inx * far * W, my + iny * far * H); g.lineTo(x1, y1); g.closePath();
      g.fillStyle = `rgb(150 196 208/${any(0.3, 0.62)})`; g.fill();
      g.strokeStyle = `rgb(235 250 255/${any(0.55, 0.95)})`; g.lineWidth = 1; g.stroke();
    }
  };
  const opening = [[0.397, 0.092], [0.535, 0.092], [0.566, 0.327], [0.397, 0.327]];
  shape(opening);
  const inside = g.createLinearGradient(0, H * 0.09, 0, H * 0.33);
  inside.addColorStop(0, "#07080a"); inside.addColorStop(1, "#1a1c22");
  g.fillStyle = inside; g.fill();
  g.save(); shape(opening); g.clip();
  g.fillStyle = "#24262d"; // the seat behind the broken window
  g.beginPath(); g.ellipse(0.435 * W, 0.19 * H, 0.018 * W, 0.045 * H, 0, 0, 7); g.fill();
  g.fillRect(0.412 * W, 0.23 * H, 0.05 * W, 0.12 * H);
  g.strokeStyle = "#2c2f37"; g.lineWidth = 0.008 * W; // steering wheel
  g.beginPath(); g.ellipse(0.54 * W, 0.33 * H, 0.022 * W, 0.075 * H, -0.3, 0, 7); g.stroke();
  teeth(0.397, 0.327, 0.566, 0.327, 0, -0.085, 16);
  teeth(0.397, 0.092, 0.397, 0.327, 0.032, 0, 9);
  teeth(0.535, 0.092, 0.397, 0.092, 0, 0.055, 9);
  teeth(0.566, 0.327, 0.535, 0.092, -0.032, 0, 9);
  g.restore();

  /* tempered glass that has crazed but not fallen: thousands of small pieces, finest where it was hit */
  const craze = (cx, cy, x0, y0, x1, y1) => {
    g.save();
    g.beginPath(); g.rect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H); g.clip();
    g.fillStyle = "rgb(190 215 222/.16)"; g.fillRect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H);
    const nx = 22, ny = 15, pts = [];
    for (let j = 0; j <= ny; j++) for (let k = 0; k <= nx; k++) pts.push([(x0 + ((x1 - x0) * (k + any(-0.45, 0.45))) / nx) * W, (y0 + ((y1 - y0) * (j + any(-0.45, 0.45))) / ny) * H]);
    for (let j = 0; j <= ny; j++) for (let k = 0; k <= nx; k++) {
      const p = pts[j * (nx + 1) + k], near = Math.max(0, 1 - Math.hypot(p[0] - cx * W, p[1] - cy * H) / (0.11 * W));
      for (const q of [k < nx && pts[j * (nx + 1) + k + 1], j < ny && pts[(j + 1) * (nx + 1) + k]]) {
        if (!q || r() > 0.5 + near * 0.5) continue;
        g.beginPath(); g.moveTo(...p); g.lineTo(...q);
        g.strokeStyle = `rgb(228 244 250/${0.16 + near * 0.65})`; g.lineWidth = 0.6 + near * 0.6; g.stroke();
      }
    }
    for (let k = 0; k < 13; k++) { // long cracks running out from the blow, never straight
      let a = (k / 13) * Math.PI * 2 + any(-0.2, 0.2), x = cx, y = cy;
      g.beginPath(); g.moveTo(x * W, y * H);
      for (let step = 0; step < 6; step++) { a += any(-0.3, 0.3); x += Math.cos(a) * any(0.012, 0.028); y += Math.sin(a) * any(0.024, 0.056); g.lineTo(x * W, y * H); }
      g.strokeStyle = `rgb(245 252 255/${any(0.55, 0.9)})`; g.lineWidth = any(0.7, 1.5); g.stroke();
    }
    const white = g.createRadialGradient(cx * W, cy * H, 0, cx * W, cy * H, 0.035 * W);
    white.addColorStop(0, "rgb(240 250 255/.85)"); white.addColorStop(1, "rgb(240 250 255/0)");
    g.fillStyle = white; g.fillRect((cx - 0.04) * W, (cy - 0.08) * H, 0.08 * W, 0.16 * H);
    g.restore();
  };
  craze(0.215, 0.16, 0.115, 0.07, 0.315, 0.262);
  craze(0.598, 0.2, 0.572, 0.08, 0.64, 0.33); // the windscreen, seen from the side

  /* dents: a dark hollow with light on its lower edge */
  for (const [x, y, s] of [[0.47, 0.55, 0.1], [0.57, 0.63, 0.06], [0.3, 0.4, 0.07], [0.12, 0.42, 0.055], [0.7, 0.52, 0.06]]) {
    const cx = x * W, cy = y * H, d = s * W;
    let f = g.createRadialGradient(cx, cy - d * 0.15, 0, cx, cy, d);
    f.addColorStop(0, "rgb(0 0 0/.85)"); f.addColorStop(0.7, "rgb(0 0 0/.35)"); f.addColorStop(1, "rgb(0 0 0/0)");
    g.fillStyle = f; g.fillRect(cx - d, cy - d, d * 2, d * 2);
    f = g.createRadialGradient(cx, cy + d * 0.45, 0, cx, cy + d * 0.45, d * 0.6);
    f.addColorStop(0, "rgb(190 200 215/.34)"); f.addColorStop(1, "rgb(190 200 215/0)");
    g.fillStyle = f; g.fillRect(cx - d, cy - d * 0.3, d * 2, d * 1.6);
  }
  /* scrapes down to the metal, thickest at the nose and along the roof */
  for (let i = 0; i < 34; i++) line(any(0.3, 0.64), any(0.42, 0.72), any(0.03, 0.15), any(-0.02, 0.03), `rgb(196 200 206/${any(0.15, 0.6)})`, any(0.7, 2.2));
  for (let i = 0; i < 44; i++) line(any(0.7, 0.97), any(0.42, 0.74), any(-0.05, 0.05), any(-0.07, 0.07), `rgb(205 208 212/${any(0.25, 0.8)})`, any(0.8, 3));
  for (let i = 0; i < 18; i++) line(any(0.1, 0.48), any(0.012, 0.045), any(0.04, 0.12), any(-0.004, 0.008), `rgb(200 204 210/${any(0.3, 0.75)})`, any(0.8, 2.4));
  /* dirt thrown up from the road */
  const mud = g.createLinearGradient(0, H * 0.45, 0, H * 0.8);
  mud.addColorStop(0, "rgb(120 92 70/0)"); mud.addColorStop(1, "rgb(120 92 70/.4)");
  g.fillStyle = mud; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
}

/* Draws one triangle of the flat picture into its bent place. */
function triangle(g, img, s, d) {
  const [[x0, y0], [x1, y1], [x2, y2]] = s, [[a0, b0], [a1, b1], [a2, b2]] = d;
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  const m = (p0, p1, p2) => [((p1 - p0) * (y2 - y0) - (p2 - p0) * (y1 - y0)) / det, ((p2 - p0) * (x1 - x0) - (p1 - p0) * (x2 - x0)) / det];
  const [a, c] = m(a0, a1, a2), [b, e] = m(b0, b1, b2), mx = (a0 + a1 + a2) / 3, my = (b0 + b1 + b2) / 3;
  g.save();
  g.beginPath();
  d.forEach(([x, y], i) => { // a little larger than it is, so no gaps show between triangles
    const l = Math.hypot(x - mx, y - my) || 1;
    g[i ? "lineTo" : "moveTo"](x + ((x - mx) / l) * 1.2, y + ((y - my) / l) * 1.2);
  });
  g.clip();
  g.transform(a, b, c, e, a0 - a * x0 - c * y0, b0 - b * x0 - e * y0);
  g.drawImage(img, 0, 0);
  g.restore();
}

/* A canvas that shows the wreck as soon as the photo is there. */
export function wreckOf(key) {
  const out = document.createElement("canvas"), img = new Image();
  img.onload = () => {
    const W = (out.width = img.naturalWidth), H = (out.height = img.naturalHeight);
    const flat = document.createElement("canvas");
    flat.width = W; flat.height = H;
    const f = flat.getContext("2d"), g = out.getContext("2d"), r = rng(7), at = [];
    f.drawImage(img, 0, 0);
    paint(f, W, H);
    for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
      const u = i / COLS, v = j / ROWS, [x, y] = bend(u, v, r(), r());
      at.push({ s: [u * W, v * H], d: [x * W, y * H] });
    }
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const p = j * (COLS + 1) + i, a = at[p], b = at[p + 1], c = at[p + COLS + 1], e = at[p + COLS + 2];
      for (const t of [[a, b, c], [b, e, c]]) triangle(g, flat, t.map((n) => n.s), t.map((n) => n.d));
    }
  };
  img.src = carImg(key);
  return out;
}
