/* GoCruze Parking: levels, car movement and collisions. No DOM here, so it can be tested with Node. */
(function (root) {
  'use strict';
  const WORLD = { w: 400, h: 640 };
  const CAR = { w: 32, h: 62, base: 40, maxSteer: 0.62 };
  const RAD = Math.PI / 180;

  /* Shapes are boxes given by their centre, size and angle (0 = pointing up). */
  const box = (x, y, w, h, a = 0) => ({ x, y, w, h, a: a * RAD });
  const parked = (x, y, a = 0, color = 0) => Object.assign(box(x, y, CAR.w, CAR.h, a), { color });
  const cone = (x, y) => box(x, y, 12, 12);
  const mover = (x, y, w, h, axis, range, period, phase = 0, a = 0) =>
    Object.assign(box(x, y, w, h, a), { axis, range, period, phase });
  const bay = (x, y, w, h, a = 0, face = null) => ({ x, y, w, h, a: a * RAD, face: face === null ? null : face * RAD });

  /* road = rectangles [left, top, right, bottom] that overlap where they join. Everything outside is off the road.
     par = seconds for three stars, limit = seconds before you are out */
  const LEVELS = [
    { name: 'First road', tip: 'Drive up the road into the yellow bay and stop.',
      road: [[130, 30, 270, 610]],
      start: [200, 540, 0], bay: bay(200, 110, 60, 104), par: 9, limit: 60 },
    { name: 'First turn', tip: 'Turn early and keep away from the dividers.',
      road: [[50, 90, 170, 620], [50, 90, 380, 210]],
      start: [110, 550, 0], bay: bay(320, 150, 58, 100, 90), par: 14, limit: 60 },
    { name: 'Two corners', tip: 'A right turn, then a left turn.',
      road: [[30, 420, 140, 620], [30, 420, 370, 540], [250, 40, 370, 540]],
      start: [85, 570, 0], bay: bay(310, 110, 56, 100), par: 19, limit: 60 },
    { name: 'Tight neighbours', tip: 'Line up first, then roll in between the two cars.',
      road: [[145, 230, 255, 620], [80, 40, 320, 270]],
      start: [200, 560, 0], bay: bay(200, 105, 48, 92), cars: [parked(148, 105, 0, 2), parked(252, 105, 0, 3)], par: 16, limit: 55 },
    { name: 'Zigzag', tip: 'Four corners. Take each one wide.',
      road: [[40, 480, 140, 625], [40, 480, 370, 580], [270, 260, 370, 580], [40, 260, 370, 360], [40, 30, 140, 360]],
      start: [90, 575, 0], bay: bay(90, 90, 54, 94), par: 34, limit: 80 },
    { name: 'Side bay', tip: 'The bay is on the side. Make a wide quarter turn.',
      road: [[70, 30, 200, 620], [190, 180, 370, 350]],
      start: [135, 560, 0], bay: bay(318, 265, 52, 96, 90), cars: [parked(318, 209, 90, 4), parked(318, 321, 90, 1)], par: 16, limit: 50 },
    { name: 'Reverse in', tip: 'Back into the bay: finish with your headlights facing down.',
      road: [[25, 300, 375, 420], [190, 90, 270, 320]],
      start: [75, 360, 90], bay: bay(230, 150, 50, 94, 0, 180), par: 20, limit: 60 },
    { name: 'Parallel', tip: 'Pull past the gap, then reverse in beside the kerb.',
      road: [[110, 30, 250, 620], [58, 140, 120, 450]],
      start: [180, 560, 0], bay: bay(86, 295, 46, 116), cars: [parked(86, 180, 0, 3), parked(86, 410, 0, 4)], par: 24, limit: 60 },
    { name: 'Narrow lanes', tip: 'A thin winding road. Slow is fast.',
      road: [[20, 530, 380, 620], [290, 370, 380, 620], [20, 370, 380, 460], [20, 210, 110, 460], [20, 210, 380, 300], [290, 40, 380, 300], [50, 40, 380, 130]],
      start: [70, 575, 90], bay: bay(110, 85, 52, 92, 90), par: 55, limit: 110 },
    { name: 'Crossing traffic', tip: 'Wait at each crossing, then go.',
      road: [[148, 30, 252, 620], [20, 385, 380, 435], [20, 225, 380, 275]],
      start: [200, 570, 0], bay: bay(200, 95, 48, 92),
      movers: [mover(200, 410, 62, 32, 'x', 140, 6), mover(200, 250, 62, 32, 'x', 140, 4.6, 0.5)], par: 14, limit: 45 },
    { name: 'Gatekeeper', tip: 'Time the sliding barrier, then reverse into the bay.',
      road: [[40, 440, 150, 625], [40, 390, 340, 490], [240, 200, 340, 490], [180, 30, 385, 240]],
      start: [95, 570, 0], bay: bay(288, 95, 46, 92, 0, 180), cars: [parked(234, 95, 180, 4), parked(342, 95, 180, 3)],
      movers: [mover(290, 310, 56, 14, 'x', 42, 5)], par: 34, limit: 75 },
    { name: 'Valet master', tip: 'Corners, two barriers and a reverse bay. Good luck!',
      road: [[280, 480, 380, 625], [40, 480, 380, 575], [40, 310, 135, 575], [40, 310, 370, 405], [275, 40, 370, 405], [40, 40, 370, 135], [130, 125, 210, 275]],
      start: [330, 575, 0], bay: bay(170, 212, 48, 94, 0, 0),
      movers: [mover(205, 357, 14, 40, 'y', 26, 6), mover(322, 230, 42, 14, 'x', 25, 5.6)], par: 55, limit: 120 }
  ];
  for (const level of LEVELS) for (const key of ['cars', 'cones', 'movers']) level[key] = level[key] || [];

  const onRoad = (level, x, y) => level.road.some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b);

  function corners(b, grow = 0) {
    const fx = Math.sin(b.a), fy = -Math.cos(b.a), rx = -fy, ry = fx;
    const hw = b.w / 2 + grow, hh = b.h / 2 + grow;
    return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [b.x + rx * hw * i + fx * hh * j, b.y + ry * hw * i + fy * hh * j]);
  }
  /* Separating axis test for two convex quads. */
  function overlap(p, q) {
    for (const poly of [p, q]) {
      for (let i = 0; i < 2; i++) {
        const ax = poly[i + 1][1] - poly[i][1], ay = poly[i][0] - poly[i + 1][0];
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (const [x, y] of p) { const d = x * ax + y * ay; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
        for (const [x, y] of q) { const d = x * ax + y * ay; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
        if (a1 < b0 || b1 < a0) return false;
      }
    }
    return true;
  }
  function moverAt(m, t) {
    const offset = Math.sin((t / m.period + m.phase) * Math.PI * 2) * m.range;
    return { x: m.x + (m.axis === 'x' ? offset : 0), y: m.y + (m.axis === 'y' ? offset : 0), w: m.w, h: m.h, a: m.a };
  }
  /* Returns what the car is touching, or null. */
  function hit(level, car, t, grow = 0) {
    const me = corners({ x: car.x, y: car.y, w: CAR.w, h: CAR.h, a: car.a }, grow);
    /* check points all round the car, so the inside of a corner cannot slip between two wheels */
    for (let i = 0; i < 4; i++) {
      const [x0, y0] = me[i], [x1, y1] = me[(i + 1) % 4];
      for (let k = 0; k < 12; k++) if (!onRoad(level, x0 + (x1 - x0) * k / 12, y0 + (y1 - y0) * k / 12)) return 'road divider';
    }
    if (level.cars.some(b => overlap(me, corners(b)))) return 'parked car';
    if (level.cones.some(b => overlap(me, corners(b)))) return 'cone';
    if (level.movers.some(m => overlap(me, corners(moverAt(m, t))))) return 'moving obstacle';
    return null;
  }
  /* Moves the car by a signed distance with the front wheels at `steer`. */
  function drive(car, distance, steer) {
    const half = CAR.base / 2;
    const rx = car.x - Math.sin(car.a) * half, ry = car.y + Math.cos(car.a) * half;
    const turn = distance * Math.tan(steer) / CAR.base;
    const mid = car.a + turn / 2, a = car.a + turn;
    return {
      a,
      x: rx + Math.sin(mid) * distance + Math.sin(a) * half,
      y: ry - Math.cos(mid) * distance - Math.cos(a) * half
    };
  }
  const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  /* inside: whole car is in the bay. aligned: it points the right way. */
  function parkState(level, car) {
    const b = level.bay;
    const fx = Math.sin(b.a), fy = -Math.cos(b.a);
    const inside = corners({ x: car.x, y: car.y, w: CAR.w, h: CAR.h, a: car.a }).every(([x, y]) => {
      const dx = x - b.x, dy = y - b.y;
      return Math.abs(dx * -fy + dy * fx) <= b.w / 2 + 1 && Math.abs(dx * fx + dy * fy) <= b.h / 2 + 1;
    });
    const tolerance = 12 * RAD;
    const aligned = b.face === null
      ? Math.min(angleGap(car.a, b.a), angleGap(car.a, b.a + Math.PI)) <= tolerance
      : angleGap(car.a, b.face) <= tolerance;
    return { inside, aligned };
  }
  const startCar = level => ({ x: level.start[0], y: level.start[1], a: level.start[2] * RAD });

  const api = { WORLD, CAR, LEVELS, onRoad, corners, moverAt, hit, drive, parkState, startCar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Parking = api;
})(this);
