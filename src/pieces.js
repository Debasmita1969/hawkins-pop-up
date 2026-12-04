// Shared drawing pieces: wall and floor finishes, and the small things rooms have in common.
//
// Walls are drawn in a 0..100 square, y down. FLOOR is where a wall meets its skirting board.
// A room's right wall has the spine (the corner) at x = 0; its left wall has it at x = 100.
// Floors: canvas bottom-left is the spine corner, the bottom edge runs along the right wall
// and the left edge along the left wall, so a point u along the right wall and v along the
// left wall sits at (100u, 100 − 100v).

export const FLOOR = 93.5;

export const rectPts = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];

/** A w × h rectangle centred on cx, cy and turned by ang. */
export function rotRect(cx, cy, w, h, ang) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
}

export function roundRect(x, y, w, h, r, n = 5) {
  const pts = [];
  const corner = (cx, cy, a0) => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((Math.PI / 2) * i) / n;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  };
  corner(x + w - r, y + r, -Math.PI / 2);
  corner(x + w - r, y + h - r, 0);
  corner(x + r, y + h - r, Math.PI / 2);
  corner(x + r, y + r, Math.PI);
  return pts;
}

/** Maps the unit square onto a quad given as [top-left, top-right, bottom-right, bottom-left]. */
export function bilinear([a, b, c, d]) {
  return (s, t) => {
    const x0 = a[0] + (b[0] - a[0]) * s;
    const y0 = a[1] + (b[1] - a[1]) * s;
    const x1 = d[0] + (c[0] - d[0]) * s;
    const y1 = d[1] + (c[1] - d[1]) * s;
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  };
}

/** The same polyline with a point roughly every `step`. */
export function resample(pts, step = 1) {
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let k = 1; k <= n; k++) out.push([x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n]);
  }
  return out;
}

/** A polyline turned into a tight coil: phone cords, springs. */
export function coil(pts, amp = 0.7, wave = 1.3) {
  const d = resample(pts, 0.45);
  return d.map(([x, y], i) => {
    const a = d[Math.max(0, i - 1)];
    const b = d[Math.min(d.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const s = Math.sin(i * wave) * amp;
    return [x - (dy / len) * s, y + (dx / len) * s];
  });
}

/** A meandering line: cracks, roots, tentacles. */
export function wander(sk, x, y, ang, steps, step = 3, wobble = 0.5) {
  const pts = [[x, y]];
  for (let i = 0; i < steps; i++) {
    ang += sk.j(wobble);
    x += Math.cos(ang) * step;
    y += Math.sin(ang) * step;
    pts.push([x, y]);
  }
  return pts;
}

/* ------------------------------------------------------------------ */
/* Wall finishes                                                        */
/* ------------------------------------------------------------------ */

export function tint(sk, color, a = 0.22, y0 = 0, y1 = 100) {
  sk.washRect(0, y0, 100, y1 - y0, color, { a, bleed: 0.2, layers: 2 });
}

export function edge(sk) {
  sk.rect(0.8, 0.8, 98.4, 98.4, { w: 0.55 });
}

export function skirting(sk, color) {
  sk.cover(rectPts(0, FLOOR, 100, 100 - FLOOR));
  sk.washRect(0, FLOOR, 100, 100 - FLOOR, color, { a: 0.6, bleed: 0.1 });
  sk.line(0.8, FLOOR, 99.2, FLOOR, { w: 0.3 });
}

/** Wood panelling on the lower wall, from `top` down to the skirting. */
export function wainscot(sk, color, top, { groove = 5.2, a = 0.65 } = {}) {
  sk.cover(rectPts(0, top, 100, FLOOR - top));
  sk.washRect(0, top, 100, FLOOR - top, color, { a, bleed: 0.15, layers: 3 });
  if (groove) {
    for (let x = groove * 0.6; x < 100; x += groove) {
      sk.line(x, top + 2, x + sk.j(0.2), FLOOR, { w: 0.15, a: 0.5, passes: 1 });
    }
  }
  sk.washRect(0, top, 100, 2, color, { a: 0.45, bleed: 0.05, layers: 1 });
  sk.line(0.8, top, 99.2, top, { w: 0.3 });
  sk.line(0.8, top + 2, 99.2, top + 2, { w: 0.18, a: 0.7, passes: 1 });
}

/** Small faded roses on a pale ground, down to `bottom`. */
export function roseWallpaper(sk, P, bottom) {
  for (let row = 0; ; row++) {
    const y = 4 + row * 7.4;
    if (y > bottom - 3) break;
    for (let col = 0; col < 10; col++) {
      const x = 5 + col * 10 + (row % 2) * 5 + sk.j(0.8);
      if (x > 97) continue;
      const yy = y + sk.j(0.8);
      sk.washEllipse(x - 1.4, yy + 0.9, 1.1, 0.5, P.olive, { a: 0.4, layers: 1 });
      sk.washEllipse(x + 1.3, yy + 1, 1, 0.45, P.olive, { a: 0.4, layers: 1 });
      sk.washEllipse(x, yy, 1.15, 1, P.rose, { a: 0.6, layers: 1 });
      sk.washEllipse(x + 0.3, yy - 0.2, 0.55, 0.5, P.rust, { a: 0.4, layers: 1 });
      if (sk.rand() < 0.5) sk.ellipse(x, yy, 0.7, 0.6, { w: 0.1, passes: 1, a: 0.3 });
    }
  }
}

/** Painted cinder blocks. */
export function blockWall(sk, { rowH = 6.5, blockW = 13, a = 0.38 } = {}) {
  for (let y = rowH, r = 0; y < FLOOR + rowH; y += rowH, r++) {
    const yy = Math.min(y, FLOOR);
    if (y < FLOOR) sk.line(0.8, y, 99.2, y, { w: 0.14, a, passes: 1 });
    for (let x = (r % 2 ? blockW / 2 : blockW); x < 100; x += blockW) {
      sk.line(x, y - rowH, x, yy, { w: 0.14, a, passes: 1, wob: 0.4 });
    }
  }
}

/* ------------------------------------------------------------------ */
/* Fittings                                                             */
/* ------------------------------------------------------------------ */

/** A framed picture. `doodle(x, y, w, h)` draws inside the mount. */
export function picture(sk, x, y, w, h, P, fill, doodle) {
  const pts = rectPts(x, y, w, h);
  sk.cover(pts);
  sk.washPoly(pts, P.wood, { a: 0.65, bleed: 0.15 });
  sk.cover(rectPts(x + 1.2, y + 1.2, w - 2.4, h - 2.4));
  sk.washRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, fill, { a: 0.45, bleed: 0.15 });
  sk.rect(x, y, w, h, { w: 0.35 });
  sk.rect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, { w: 0.2, passes: 1 });
  if (doodle) doodle(x + 1.2, y + 1.2, w - 2.4, h - 2.4);
}

export function clock(sk, cx, cy, r, P) {
  const pts = sk.ellipsePts(cx, cy, r, r, 28);
  sk.cover(pts);
  sk.washPoly(pts, P.cream, { a: 0.7, bleed: 0.1 });
  sk.ellipse(cx, cy, r, r, { w: 0.4 });
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    sk.line(
      cx + Math.cos(t) * r * 0.78,
      cy + Math.sin(t) * r * 0.78,
      cx + Math.cos(t) * r * 0.9,
      cy + Math.sin(t) * r * 0.9,
      { w: 0.15, passes: 1 },
    );
  }
  sk.line(cx, cy, cx + r * 0.1, cy - r * 0.6, { w: 0.3 });
  sk.line(cx, cy, cx + r * 0.5, cy + r * 0.15, { w: 0.3 });
}

export function shelfBoard(sk, x, y, w, P) {
  sk.cover(rectPts(x, y, w, 1.6));
  sk.washRect(x, y, w, 1.6, P.wood, { a: 0.75, bleed: 0.1 });
  sk.rect(x, y, w, 1.6, { w: 0.3 });
  for (const bx of [x + 3, x + w - 3]) {
    sk.poly(
      [
        [bx, y + 1.6],
        [bx, y + 4.5],
        [bx + 2.5, y + 1.6],
      ],
      { w: 0.2, passes: 1 },
    );
  }
}

/** A row of book spines standing on `base`. */
export function books(sk, x0, x1, base, hMin, hMax, colors) {
  let x = x0;
  for (;;) {
    const w = sk.r(1.8, 3.4);
    const h = sk.r(hMin, hMax);
    const lean = sk.rand() < 0.1 ? h * 0.3 : 0;
    if (x + w + lean > x1) break;
    const pts = [
      [x, base],
      [x + w, base],
      [x + w + lean, base - h],
      [x + lean, base - h],
    ];
    sk.cover(pts);
    sk.washPoly(pts, sk.pick(colors), { a: 0.8, bleed: 0.12, layers: 2 });
    sk.poly(pts, { w: 0.2, passes: 1 });
    x += w + lean + sk.r(0, 0.3);
  }
}

/** A fluorescent strip light, hung from the top of the wall. */
export function tubeLight(sk, P, x, y, w) {
  sk.glow(x + w / 2, y + 1.5, w * 0.62, 11, P.glowCool, 0.75);
  for (const hx of [x + w * 0.15, x + w * 0.85]) sk.line(hx, 0.8, hx, y, { w: 0.18, passes: 1 });
  const body = rectPts(x, y, w, 2.6);
  sk.cover(body);
  sk.washPoly(body, P.paper, { a: 0.95, bleed: 0.04, layers: 1 });
  sk.rect(x, y, w, 2.6, { w: 0.3 });
  sk.line(x + 1, y + 1.3, x + w - 1, y + 1.3, { w: 0.14, passes: 1, a: 0.6 });
  for (const ex of [x + 1.2, x + w - 1.2]) sk.line(ex, y + 0.5, ex, y + 2.1, { w: 0.2, passes: 1 });
}

/* ------------------------------------------------------------------ */
/* Floors                                                               */
/* ------------------------------------------------------------------ */

/** The paper's edge and the diagonal crease every floor folds along. */
export function crease(sk) {
  sk.rect(0.8, 0.8, 98.4, 98.4, { w: 0.5 });
  sk.line(1, 99, 99, 1, { w: 0.18, a: 0.3, passes: 1 });
}

export function planks(sk, color, a = 0.45) {
  sk.washRect(0, 0, 100, 100, color, { a, bleed: 0.2, layers: 2 });
  for (let y = 7; y < 100; y += 7) {
    sk.line(0.8, y, 99.2, y, { w: 0.18, a: 0.6, passes: 1 });
    for (let k = 0; k < 2; k++) {
      const xj = sk.r(5, 95);
      sk.line(xj, y - 7, xj, y, { w: 0.16, a: 0.55, passes: 1 });
    }
  }
}

export function tiles(sk, n, c1, c2, a = 0.5) {
  const s = 100 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      sk.washRect(i * s + 0.3, j * s + 0.3, s - 0.6, s - 0.6, (i + j) % 2 ? c1 : c2, { a, bleed: 0.15, layers: 2 });
    }
  }
  for (let i = 1; i < n; i++) {
    sk.line(i * s, 0.8, i * s, 99.2, { w: 0.15, a: 0.45, passes: 1 });
    sk.line(0.8, i * s, 99.2, i * s, { w: 0.15, a: 0.45, passes: 1 });
  }
}

/* ------------------------------------------------------------------ */
/* Card details                                                         */
/* ------------------------------------------------------------------ */

export function legs(I, pts, h, color, t = 0.06) {
  for (const [x, y] of pts) I.box(x, y, 0, t, t, h, color);
}

/** A leaf or blade growing from x, y. `bend` curls it as it goes. */
export function leaf(sk, x, y, ang, len, wid, color, { bend = 0 } = {}) {
  const n = 9;
  const left = [];
  const right = [];
  let px = x;
  let py = y;
  let tip = [x, y];
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const a = ang + bend * t;
    px += (Math.cos(a) * len) / n;
    py += (Math.sin(a) * len) / n;
    const hw = Math.max(0, Math.sin(Math.PI * t)) * wid * (1 - 0.35 * t);
    left.push([px - Math.sin(a) * hw, py + Math.cos(a) * hw]);
    right.push([px + Math.sin(a) * hw, py - Math.cos(a) * hw]);
    tip = [px, py];
  }
  const pts = [[x, y], ...left, ...right.reverse().slice(1)];
  sk.cover(pts);
  sk.maskPoly(pts, 0.5);
  sk.washPoly(pts, color, { a: 0.75, bleed: 0.12, layers: 2 });
  sk.path(pts, { closed: true, w: 0.22, passes: 1 });
  sk.line(x, y, (x + tip[0] * 3) / 4, (y + tip[1] * 3) / 4, { w: 0.13, a: 0.5, passes: 1, wob: 0.3 });
}

/** Chevron stripes across a quad: crochet, knitting. */
export function zigzag(sk, quad, colors, { rows = 6, teeth = 9, amp = 0.35, a = 0.8 } = {}) {
  const f = bilinear(quad);
  const clamp = (t) => Math.min(1, Math.max(0, t));
  for (let r = 0; r < rows; r++) {
    const edgeAt = (k, i) => (k === 0 || k === rows ? k / rows : clamp((k + (i % 2 ? amp : -amp)) / rows));
    const pts = [];
    for (let i = 0; i <= teeth; i++) pts.push(f(i / teeth, edgeAt(r, i)));
    for (let i = teeth; i >= 0; i--) pts.push(f(i / teeth, edgeAt(r + 1, i)));
    sk.washPoly(pts, colors[r % colors.length], { a, bleed: 0.08, layers: 2 });
    if (r) sk.path(pts.slice(0, teeth + 1), { w: 0.12, a: 0.5, passes: 1, jit: 0.04 });
  }
}

/** Tartan across a quad. */
export function plaidOn(sk, quad, P, gap = 4.4) {
  const f = bilinear(quad);
  const [a, b, , d] = quad;
  const ns = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
  const nt = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / gap));
  for (let i = 0; i < ns; i++) {
    const s = (i + 0.5) / ns;
    const s2 = Math.min(1, s + 0.3 / ns);
    sk.washPath([f(s, 0), f(s, 1)], P.moss, { w: 1.5, a: 0.5 });
    sk.washPath([f(s2, 0), f(s2, 1)], P.yellow, { w: 0.35, a: 0.95 });
  }
  for (let i = 0; i < nt; i++) {
    const t = (i + 0.5) / nt;
    const t2 = Math.min(1, t + 0.3 / nt);
    sk.washPath([f(0, t), f(1, t)], P.moss, { w: 1.5, a: 0.5 });
    sk.washPath([f(0, t2), f(1, t2)], P.yellow, { w: 0.35, a: 0.95 });
  }
}

/** Pin-prick texture across a quad: carpet, lino. */
export function speckle(sk, quad, n, a = 0.35) {
  const f = bilinear(quad);
  for (let i = 0; i < n; i++) {
    const [x, y] = f(sk.rand(), sk.rand());
    sk.line(x, y, x + 0.25, y + 0.15, { w: 0.12, a, passes: 1, wob: 0 });
  }
}

/* ------------------------------------------------------------------ */
/* The upside down                                                      */
/* ------------------------------------------------------------------ */

/** A fat, wet vine along a centreline, tapering from w0 to w1. */
export function tentacle(sk, pts, w0, w1, P, { mask = false } = {}) {
  const n = pts.length;
  const L = [];
  const R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(n - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const hw = (w0 + ((w1 - w0) * i) / (n - 1)) / 2;
    L.push([pts[i][0] - (dy / len) * hw, pts[i][1] + (dx / len) * hw]);
    R.push([pts[i][0] + (dy / len) * hw, pts[i][1] - (dx / len) * hw]);
  }
  const sheen = L.map(([x, y], i) => [(x * 2 + pts[i][0]) / 3, (y * 2 + pts[i][1]) / 3]);
  const poly = [...L, ...R.reverse()];
  sk.cover(poly);
  if (mask) sk.maskPoly(poly, 0.4);
  sk.washPoly(poly, P.vine, { a: 0.95, bleed: 0.08, layers: 2 });
  sk.washPath(sheen, P.vineSheen, { w: Math.max(0.2, w0 * 0.16), a: 0.7 });
  sk.path(poly, { closed: true, w: 0.22, a: 0.85, passes: 1, jit: 0.06 });
}

/** A patch of the pale web that grows between vines. */
export function membrane(sk, cx, cy, r, P, { mask = false } = {}) {
  const pts = [];
  for (let i = 0; i < 7; i++) {
    const t = (i / 7) * Math.PI * 2;
    const k = r * sk.r(0.6, 1.15);
    pts.push([cx + Math.cos(t) * k, cy + Math.sin(t) * k * 0.8]);
  }
  if (mask) sk.maskPoly(pts, 0.3);
  sk.washPoly(pts, P.web, { a: 0.5, bleed: 0.3, layers: 2 });
  sk.hatchPoly(pts, { angle: 0.7, gap: 1.15, a: 0.45, w: 0.12 });
  sk.hatchPoly(pts, { angle: -0.6, gap: 1.15, a: 0.45, w: 0.12 });
  sk.path(pts, { closed: true, w: 0.14, a: 0.5, passes: 1 });
}

/** Vines creeping in from the edges of a surface, with side shoots, webs and spores. */
export function vines(sk, P, n, { w = 2.4, mask = false, membranes = 0, spores = 0 } = {}) {
  const runs = [];
  for (let v = 0; v < n; v++) {
    const side = sk.rand();
    let start;
    if (side < 0.35) start = [sk.r(0, 100), -1, Math.PI / 2];
    else if (side < 0.7) start = [sk.r(0, 100), 101, -Math.PI / 2];
    else if (side < 0.85) start = [-1, sk.r(10, 90), 0];
    else start = [101, sk.r(10, 90), Math.PI];
    runs.push(wander(sk, start[0], start[1], start[2] + sk.j(0.4), Math.floor(sk.r(9, 20)), 3.4, 0.45));
  }
  for (let i = 0; i < membranes; i++) {
    const run = sk.pick(runs);
    const [mx, my] = run[Math.floor(run.length * sk.r(0.3, 0.8))];
    membrane(sk, mx + sk.j(3), my + sk.j(3), sk.r(5, 9), P, { mask });
  }
  for (const run of runs) {
    // side shoots first, so the main stem lies over their roots
    for (let i = 3; i < run.length - 2; i++) {
      if (sk.rand() > 0.2) continue;
      const [bx, by] = run[i];
      const dir = Math.atan2(run[i + 1][1] - by, run[i + 1][0] - bx) + (sk.rand() < 0.5 ? 1 : -1) * sk.r(0.6, 1.1);
      tentacle(sk, wander(sk, bx, by, dir, Math.floor(sk.r(4, 9)), 2.6, 0.55), w * 0.5, 0.25, P, { mask });
    }
    tentacle(sk, run, w * sk.r(0.8, 1.25), 0.5, P, { mask });
  }
  for (let i = 0; i < spores; i++) sk.dot(sk.r(0, 100), sk.r(0, 100), sk.r(0.2, 0.55), P.spore, sk.r(0.4, 0.9));
}
