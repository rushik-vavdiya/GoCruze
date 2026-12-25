// The wrecked car as a solid body: gravity, spin, and a bounce and friction at every corner that touches the road.
// Lengths are in car widths, so the same crash happens on every screen. y points down and the road is y = 0.

export const MID = [0.5, 0.27]; // centre of weight, as parts of the car photo's width
export const REST = 0.489 - MID[1]; // height of that centre when the car stands on its wheels
// Corners that can touch the road: x, y (parts of the photo's width) and radius. The front wheel is gone.
const HULL = [[0.203, 0.389, 0.1], [0.82, 0.4, 0], [0.96, 0.33, 0], [0.6, 0.375, 0], [0.07, 0.01, 0], [0.56, 0.02, 0], [0.82, 0.2, 0], [0, 0.12, 0], [0.01, 0.34, 0]];
const GRAVITY = 3.6, INERTIA = 0.103, BOUNCE = 0.28, GRIP = 0.55;
export const STEP = 1 / 240;

/* The whole flight is worked out at once. Returns where the car is at every step, and every hard hit. */
export function tumble({ vx = -0.45, vy = -1.85, spin = -6.2, seconds = 4 } = {}) {
  let x = 0, y = -REST, a = 0, w = spin, last = -1;
  const frames = [], hits = [];
  for (let n = 0; n * STEP < seconds; n++) {
    vy += GRAVITY * STEP;
    x += vx * STEP;
    y += vy * STEP;
    a += w * STEP;
    const cos = Math.cos(a), sin = Math.sin(a);
    let deepest = 0, touching = 0;
    for (const [px, py, pr] of HULL) {
      const dx = px - MID[0], dy = py - MID[1], rx = dx * cos - dy * sin, ry = dx * sin + dy * cos;
      const under = y + ry + pr;
      if (under <= 0) continue;
      touching++;
      deepest = Math.max(deepest, under);
      const down = vy + w * rx, along = vx - w * ry;
      if (down <= 0) continue;
      const push = ((1 + (down > 0.45 ? BOUNCE : 0)) * down) / (1 + (rx * rx) / INERTIA);
      vy -= push;
      w -= (rx * push) / INERTIA;
      const drag = Math.max(-GRIP * push, Math.min(GRIP * push, -along / (1 + (ry * ry) / INERTIA)));
      vx += drag;
      w -= (ry * drag) / INERTIA;
      if (down > 0.45 && n * STEP - last > 0.12) {
        last = n * STEP;
        hits.push({ t: last, power: Math.min(1.4, down / 1.4), px, py });
      }
    }
    y -= deepest;
    if (touching) { vx *= 0.994; w *= 0.994; }
    frames.push({ x, y, a });
  }
  return { frames, hits, end: frames[frames.length - 1] };
}
