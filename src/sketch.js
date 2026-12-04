// A small hand-drawn 2D renderer.
//
// Every surface is drawn into separate layers that the paper shader combines:
//   ink   – pen line work, always visible
//   wash  – watercolour, revealed as a room comes to the front
//   mask  – the paper shape, only for cut-out cards
// All coordinates are in a 0..100 square, y pointing down.
//
// Every straight pen stroke is shaped by rough.js, which draws the way a hand does:
// lines that bow, waver and miss the corners they were aimed at.

import rough from 'roughjs';

// How the pen and the brush behave, in wall units (a wall is 100 wide).
const PEN = 1.25; // every ink width is multiplied by this: a soft, slightly blunt pen
const WOBBLE = 0.34; // how far a stroke may stray from where it was aimed
const REACH = 30; // the longest line drawn in one go; longer ones are restated in pieces
const SWEEP = 17; // how far the pen travels in one hatching stroke
const SLIP = 0.8; // how far the colour, laid on after the ink, lands off the line
const DEG = 180 / Math.PI;
// A stroke is pressed lightly, normally or hard: [width, darkness] for each.
const PRESSURE = [
  [0.8, 0.66],
  [1, 0.94],
  [1.12, 1.2],
];

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const makeCanvas = (n) => Object.assign(document.createElement('canvas'), { width: n, height: n });

/** Where parallel lines running along (dx, dy), about `gap` apart, cross a shape:
 *  [from, to, across] for each crossing, measured along and across the lines. */
function scan(pts, dx, dy, gap, rand) {
  const q = pts.map(([x, y]) => [x * dx + y * dy, y * dx - x * dy]);
  let lo = Infinity;
  let hi = -Infinity;
  for (const [, t] of q) {
    lo = Math.min(lo, t);
    hi = Math.max(hi, t);
  }
  const spans = [];
  for (let t = lo + gap * rand(); t < hi; t += gap * (0.78 + 0.44 * rand())) {
    const hits = [];
    q.forEach(([s1, t1], i) => {
      const [s2, t2] = q[(i + 1) % q.length];
      if (t1 <= t !== t2 <= t) hits.push(s1 + ((t - t1) / (t2 - t1)) * (s2 - s1));
    });
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2) spans.push([hits[i], hits[i + 1], t]);
  }
  return spans;
}

/** Twice a shape's area over its outline: about how thick it is at its thinnest. */
function thickness(pts) {
  let area = 0;
  let around = 0;
  pts.forEach(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    area += x * ny - nx * y;
    around += Math.hypot(nx - x, ny - y);
  });
  return Math.abs(area) / (around || 1);
}

/** The outline with a point at least every `step`, so a drift can bend its straight runs too. */
function densify(pts, step) {
  const out = [];
  pts.forEach(([x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil(Math.hypot(nx - x, ny - y) / step));
    for (let k = 0; k < n; k++) out.push([x + ((nx - x) * k) / n, y + ((ny - y) * k) / n]);
  });
  return out;
}

export class Sketch {
  // zoom: how much larger than life the drawing is. A wall is drawn at 1; a cut-out fills
  // its own card, so its pens, wobble and hatching are scaled up to stay the same size on
  // the page as everything else. unit (room units per object unit) lets Iso.fit work it out.
  constructor(size, seed, pal, { mask = false, zoom = 1, unit = 0 } = {}) {
    this.k = size / 100;
    this.rand = rng(seed); // where things go: the rooms draw on this
    this.hand = rng(seed ^ 0x5bd1e995); // how each stroke wavers: kept apart, so restyling moves nothing
    this.pal = pal;
    this.zoom = zoom;
    this.unit = unit;
    this.inkCanvas = makeCanvas(size);
    this.washCanvas = makeCanvas(size);
    this.maskCanvas = mask ? makeCanvas(size) : null;
    this.ci = this.inkCanvas.getContext('2d');
    this.cw = this.washCanvas.getContext('2d');
    this.cm = this.maskCanvas ? this.maskCanvas.getContext('2d') : null;
    for (const c of [this.ci, this.cw, this.cm]) {
      if (!c) continue;
      c.lineCap = 'round';
      c.lineJoin = 'round';
    }
    this.gen = rough.generator();
    // the colour goes on after the ink and lands a little off it, the same way across the sheet
    const t = this.hr(0, Math.PI * 2);
    this.slip = [Math.cos(t) * SLIP * zoom, Math.sin(t) * SLIP * zoom];
  }

  /** Draw everything that follows mirrored left to right ('h'), or back to normal (null). */
  mirror(mode) {
    const n = this.k * 100;
    const m = mode === 'h' ? [-1, 0, 0, 1, n, 0] : [1, 0, 0, 1, 0, 0];
    for (const c of [this.ci, this.cw, this.cm]) if (c) c.setTransform(...m);
  }

  r(a = 0, b = 1) {
    return a + (b - a) * this.rand();
  }
  j(a) {
    return (this.rand() - 0.5) * 2 * a;
  }
  pick(list) {
    return list[Math.floor(this.rand() * list.length)];
  }
  X(v) {
    return v * this.k;
  }

  hr(a = 0, b = 1) {
    return a + (b - a) * this.hand();
  }
  hj(a) {
    return (this.hand() - 0.5) * 2 * a;
  }
  /** A fresh seed for rough.js, so the book is drawn the same way every time. */
  stamp() {
    return 1 + Math.floor(this.hand() * 2147483646);
  }

  trace(c, pts, jit = 0, close = true) {
    c.beginPath();
    pts.forEach(([x, y], i) => {
      const px = this.X(jit ? x + this.hj(jit) : x);
      const py = this.X(jit ? y + this.hj(jit) : y);
      if (i) c.lineTo(px, py);
      else c.moveTo(px, py);
    });
    if (close) c.closePath();
  }

  ellipsePts(cx, cy, rx, ry, n = 32, a0 = 0, a1 = Math.PI * 2) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = a0 + ((a1 - a0) * i) / n;
      pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
    }
    return pts;
  }

  /** Push a run of points off course the way a hand drifts: slowly, never point by point. */
  waver(pts, amp) {
    const fx = this.hr(0.3, 0.55) / this.zoom;
    const fy = this.hr(0.3, 0.55) / this.zoom;
    const px = this.hr(0, 6.28);
    const py = this.hr(0, 6.28);
    let s = 0;
    return pts.map(([x, y], i) => {
      if (i) s += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]);
      return [this.X(x + amp * Math.sin(s * fx + px)), this.X(y + amp * Math.sin(s * fy + py))];
    });
  }

  /** Add one hand-drawn straight stroke to the path being built on a layer. */
  dash(c, x1, y1, x2, y2, wob = 1) {
    const shape = this.gen.line(this.X(x1), this.X(y1), this.X(x2), this.X(y2), {
      roughness: wob,
      bowing: 1.2,
      maxRandomnessOffset: this.X(WOBBLE * this.zoom),
      disableMultiStroke: true,
      seed: this.stamp(),
    });
    for (const { op, data } of shape.sets[0].ops) {
      if (op === 'move') c.moveTo(data[0], data[1]);
      else if (op === 'bcurveTo') c.bezierCurveTo(...data);
      else c.lineTo(data[0], data[1]);
    }
  }

  /** A straight line: one stroke, or a few that overlap where the hand picked up again. */
  stroke(c, x1, y1, x2, y2, { w, a, wob, color, passes }) {
    const z = this.zoom;
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const dx = (x2 - x1) / len;
    const dy = (y2 - y1) / len;
    const over = Math.min(z, len * 0.04) * wob;
    c.strokeStyle = color;
    for (let p = 0; p < passes; p++) {
      const parts = wob ? Math.max(1, Math.round((len / (REACH * z)) * this.hr(0.8, 1.2))) : 1;
      c.globalAlpha = Math.min(1, a * (p ? 0.5 : 1));
      let from = -this.hr(0, over);
      for (let i = 1; i <= parts; i++) {
        const to = i < parts ? (len * (i + this.hj(0.18))) / parts : len + this.hr(0, over);
        const lap = i < parts ? this.hr(0.3, 1.2) * z : 0;
        c.lineWidth = this.X(w * z * (p ? 0.7 : 1) * this.hr(0.85, 1.15));
        c.beginPath();
        this.dash(c, x1 + dx * from, y1 + dy * from, x1 + dx * (to + lap), y1 + dy * (to + lap), wob * (p ? 1.5 : 1));
        c.stroke();
        from = to;
      }
    }
    c.globalAlpha = 1;
  }

  /** Fill a shape with separate strokes, laid down in rows one sweep of the wrist long.
   *  Each row ends raggedly where the next begins, and no two strokes are pressed alike. */
  hachure(c, pts, color, { slant, gap, tip, a }) {
    const z = this.zoom;
    const t = -(slant + this.hj(5) + 90) / DEG; // the way the strokes run
    const dx = Math.cos(t);
    const dy = Math.sin(t);
    const sweep = SWEEP * z;
    const shift = this.hr(0, sweep);
    const strokes = PRESSURE.map(() => []);
    for (const [from, to, across] of scan(pts, dx, dy, gap * z, this.hand)) {
      let s = from;
      while (s < to) {
        let end = (Math.floor((s - shift) / sweep) + 1) * sweep + shift + this.hj(sweep * 0.16);
        if (end - s < sweep * 0.3) end += sweep;
        if (end > to - sweep * 0.3) end = to;
        const start = s > from ? s - this.hr(-0.4, 0.8) * z : s;
        strokes[Math.floor(this.hand() * PRESSURE.length)].push([start, end, across]);
        s = end;
      }
    }
    c.strokeStyle = color;
    PRESSURE.forEach(([width, dark], i) => {
      c.globalAlpha = Math.min(1, a * dark);
      c.lineWidth = this.X(tip * z * width);
      c.beginPath();
      for (const [s1, s2, across] of strokes[i]) {
        this.dash(c, s1 * dx - across * dy, s1 * dy + across * dx, s2 * dx - across * dy, s2 * dy + across * dx, 1.2);
      }
      c.stroke();
    });
    c.globalAlpha = 1;
  }

  /* ---------- ink ---------- */

  /** A sketched pen line: bowed, missing its ends a little, then restated with a lighter stroke. */
  line(x1, y1, x2, y2, { w = 0.32, a = 0.92, wob = 1, color = this.pal.ink, passes = 2 } = {}) {
    this.stroke(this.ci, x1, y1, x2, y2, { w: w * PEN, a, wob, color, passes });
  }

  poly(pts, { closed = true, ...o } = {}) {
    const n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      this.line(x1, y1, x2, y2, o);
    }
  }

  rect(x, y, w, h, o = {}) {
    this.poly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      o,
    );
  }

  /** A smooth freehand curve through the points, restated with a lighter stroke that drifts off it. */
  path(pts, { closed = false, w = 0.3, a = 0.92, color = this.pal.ink, passes = 2, jit = 0.12 } = {}) {
    const c = this.ci;
    const z = this.zoom;
    const run = closed ? [...pts, pts[0]] : pts;
    c.strokeStyle = color;
    for (let p = 0; p < passes; p++) {
      const q = this.waver(run, jit * 2.2 * z * (p ? 1.6 : 1));
      c.globalAlpha = Math.min(1, a * (p ? 0.5 : 1));
      c.lineWidth = this.X(w * PEN * z * (p ? 0.7 : 1));
      c.beginPath();
      c.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < q.length - 1; i++) {
        const mx = (q[i][0] + q[i + 1][0]) / 2;
        const my = (q[i][1] + q[i + 1][1]) / 2;
        c.quadraticCurveTo(q[i][0], q[i][1], mx, my);
      }
      const e = q[q.length - 1];
      c.lineTo(e[0], e[1]);
      c.stroke();
    }
    c.globalAlpha = 1;
  }

  /** A hand-drawn ellipse that overshoots its start, like a quick pen loop. */
  ellipse(cx, cy, rx, ry, o = {}) {
    const ph = this.hr(0, 6.28);
    const s = this.hr(0, 6.28);
    const turn = Math.PI * 2 * (1.04 + this.hr(0, 0.06));
    const pts = [];
    for (let i = 0; i <= 40; i++) {
      const t = s + (turn * i) / 40;
      const k = 1 + 0.03 * Math.sin(t * 2 + ph);
      pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
    }
    this.path(pts, { jit: 0.06, ...o });
  }

  /** Pen shading: a patch of hatching, every stroke drawn separately. angle is the way the strokes run. */
  hatchPoly(pts, { angle = -0.9, gap = 1.5, a = 0.3, w = 0.16, color = this.pal.ink } = {}) {
    this.hachure(this.ci, pts, color, { slant: -angle * DEG - 90, gap, tip: w * PEN, a });
  }

  /** A solid ink shape. */
  fill(pts, color = this.pal.ink, a = 1) {
    const c = this.ci;
    c.globalAlpha = a;
    c.fillStyle = color;
    this.trace(c, pts);
    c.fill();
    c.globalAlpha = 1;
  }

  text(str, x, y, size, { align = 'center', a = 0.95, color = this.pal.ink, rot = 0, weight = 600 } = {}) {
    const c = this.ci;
    c.save();
    c.globalAlpha = a;
    c.fillStyle = color;
    c.font = `${weight} ${this.X(size)}px Caveat`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.translate(this.X(x), this.X(y));
    c.rotate(rot + this.hj(0.02));
    c.fillText(str, 0, 0);
    c.restore();
  }

  /* ---------- wash ---------- */

  /** Watercolour: a flat wash laid on after the ink, so it lands a little off the line, its edge
   *  drifting the way a brush's does. The paper shader turns it into paint.
   *  a and layers say how heavily it is laid on; bleed, how loosely it keeps to the shape. */
  washPoly(pts, color, { a = 0.55, bleed = 0.5, layers = 3 } = {}) {
    const c = this.cw;
    const z = this.zoom;
    // going over a colour again builds it up, a little less each time
    const depth = Math.min(1, layers > 1 ? 1 - (1 - (a * 1.3) / layers) ** layers : a * 1.3);
    // a small patch slips less, or its colour would miss it altogether
    const s = Math.min(1, Math.max(0.22, thickness(pts) / z / 2.5));
    const [sx, sy] = this.slip;
    const edge = this.waver(densify(pts.map(([x, y]) => [x + sx * s, y + sy * s]), 1.5 * z), (0.08 + bleed * 0.5) * z);
    c.save();
    c.globalCompositeOperation = 'multiply'; // where washes overlap they darken, as paint does
    c.globalAlpha = depth;
    c.fillStyle = color;
    c.beginPath();
    edge.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.fill();
    c.restore();
  }

  washRect(x, y, w, h, color, o) {
    this.washPoly(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      color,
      o,
    );
  }

  washEllipse(cx, cy, rx, ry, color, o = {}) {
    this.washPoly(this.ellipsePts(cx, cy, rx, ry, 28), color, { bleed: Math.min(0.4, rx * 0.06), ...o });
  }

  dot(x, y, r, color, a = 1) {
    const c = this.cw;
    c.globalAlpha = a;
    c.fillStyle = color;
    c.beginPath();
    c.arc(this.X(x), this.X(y), this.X(r), 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }

  /** A coloured stroke in the wash: crayon, thread, a painted stripe. Shows only once a room is revealed. */
  washPath(pts, color, { w = 0.6, a = 0.8, closed = false, jit = 0.05 } = {}) {
    const c = this.cw;
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.strokeStyle = color;
    c.globalAlpha = a;
    c.lineWidth = this.X(w);
    this.trace(c, pts, jit, closed);
    c.stroke();
    c.restore();
  }

  /** A soft-edged pool of light or colour in the wash. */
  glow(cx, cy, rx, ry, color, a = 0.5) {
    const c = this.cw;
    c.fillStyle = color; // lets the canvas turn any token into #rrggbb
    const rgb = [1, 3, 5].map((i) => parseInt(c.fillStyle.slice(i, i + 2), 16)).join(', ');
    const r = this.X(rx);
    c.save();
    c.translate(this.X(cx), this.X(cy));
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(${rgb}, ${a})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  /* ---------- layering ---------- */

  /** Clear ink and wash under a shape so whatever is drawn next sits on top. */
  cover(pts) {
    for (const c of [this.ci, this.cw]) {
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.globalAlpha = 1;
      this.trace(c, pts);
      c.fill();
      c.restore();
    }
  }

  /** The paper under a shape, with a margin wide enough to hold its outline. */
  maskPoly(pts, pad = 0.9) {
    const c = this.cm;
    if (!c) return;
    c.fillStyle = this.pal.paper;
    c.strokeStyle = this.pal.paper;
    c.lineWidth = this.X(pad * (0.5 + this.zoom * 0.84));
    this.trace(c, pts);
    c.fill();
    c.stroke();
  }

  maskPath(pts, w = 1.6) {
    const c = this.cm;
    if (!c) return;
    c.strokeStyle = this.pal.paper;
    c.lineWidth = this.X(w * (0.5 + this.zoom * 0.5));
    this.trace(c, pts, 0, false);
    c.stroke();
  }
}
