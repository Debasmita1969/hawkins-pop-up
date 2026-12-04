// The upside down: the hall of a grand old house, its staircase swallowed by vines.
// The lamps are somehow still lit.

import { Iso } from '../iso.js';
import {
  FLOOR,
  rectPts,
  bilinear,
  wander,
  tint,
  edge,
  skirting,
  wainscot,
  picture,
  crease,
  planks,
  legs,
  tentacle,
  membrane,
  vines,
} from '../pieces.js';

const DADO = 52; // plaster above this line, dark panelling below

/* ------------------------------------------------------------------ */
/* Walls                                                                */
/* ------------------------------------------------------------------ */

function oldWall(sk, P) {
  tint(sk, P.sage, 0.55, 0, DADO);
  sk.washRect(0, 0, 100, DADO, P.umber, { a: 0.2, bleed: 0.4, layers: 2 });
  sk.washRect(0, 0, 100, DADO, P.coal, { a: 0.24, bleed: 0.4, layers: 2 }); // years of gloom
  for (let i = 0; i < 5; i++) {
    sk.path(wander(sk, sk.r(5, 95), sk.r(6, 22), Math.PI / 2 + sk.j(0.5), 6, 3, 0.6), { w: 0.13, a: 0.5, passes: 1 });
  }
  // a crown moulding
  sk.cover(rectPts(0, 0, 100, 5));
  sk.washRect(0, 0, 100, 5, P.cream, { a: 0.5, layers: 1 });
  sk.line(0.8, 5, 99.2, 5, { w: 0.25, a: 0.8 });
  sk.line(0.8, 3.2, 99.2, 3.2, { w: 0.14, a: 0.6, passes: 1 });
  // dark panelling below
  wainscot(sk, P.umber, DADO, { groove: 0, a: 0.85 });
  for (let x = 3; x < 96; x += 16) sk.rect(x, DADO + 6, 12.5, FLOOR - DADO - 10, { w: 0.18, passes: 1, a: 0.7 });
}

/** A doorway. Lit, it shows a room beyond with a window; unlit, it is just dark. */
function doorway(sk, P, x, y, w, h, lit) {
  const frame = rectPts(x - 2, y - 2, w + 4, h + 2);
  sk.cover(frame);
  sk.washPoly(frame, P.umber, { a: 0.9, bleed: 0.08 });
  const opening = rectPts(x, y, w, h);
  sk.cover(opening);
  if (lit) {
    sk.washPoly(opening, P.glowWarm, { a: 0.7, bleed: 0.05, layers: 2 });
    const wx = x + w * 0.28;
    const wy = y + h * 0.16;
    const pane = rectPts(wx, wy, w * 0.44, h * 0.34);
    sk.cover(pane);
    sk.washPoly(pane, P.star, { a: 0.95, bleed: 0.04 });
    sk.poly(pane, { w: 0.2, passes: 1 });
    sk.line(wx + w * 0.22, wy, wx + w * 0.22, wy + h * 0.34, { w: 0.16, passes: 1 });
    sk.line(wx, wy + h * 0.17, wx + w * 0.44, wy + h * 0.17, { w: 0.16, passes: 1 });
    sk.line(x, y + h * 0.78, x + w, y + h * 0.78, { w: 0.16, passes: 1, a: 0.6 });
  } else {
    sk.washPoly(opening, P.coal, { a: 0.95, bleed: 0.05, layers: 3 });
    sk.hatchPoly(opening, { a: 0.3, gap: 1.1 });
  }
  sk.rect(x - 2, y - 2, w + 4, h + 2, { w: 0.4 });
  sk.rect(x, y, w, h, { w: 0.3 });
}

/** A two-armed wall light. */
function sconce(sk, P, x, y) {
  sk.glow(x, y - 2, 13, 13, P.glowWarm, 0.7);
  const plate = sk.ellipsePts(x, y + 4, 1.6, 2.6, 14);
  sk.cover(plate);
  sk.washPoly(plate, P.mustard, { a: 0.85, bleed: 0.05 });
  sk.path(plate, { closed: true, w: 0.22, passes: 1 });
  for (const s of [-1, 1]) {
    sk.path(
      [
        [x, y + 4],
        [x + s * 2.4, y + 5.2],
        [x + s * 3.6, y + 2.4],
      ],
      { w: 0.3 },
    );
    const candle = rectPts(x + s * 3.6 - 0.6, y - 1, 1.2, 3.4);
    sk.cover(candle);
    sk.washPoly(candle, P.cream, { a: 0.95, bleed: 0.04 });
    sk.poly(candle, { w: 0.18, passes: 1 });
    sk.washEllipse(x + s * 3.6, y - 2, 0.5, 0.9, P.yellow, { a: 1, layers: 1 });
  }
}

/** A brass chandelier on a chain, draped in cobweb. */
function chandelier(sk, P, x, y) {
  sk.glow(x, y + 6, 22, 16, P.glowWarm, 0.7);
  sk.line(x, 0.8, x, y, { w: 0.3 });
  for (let cy = 6; cy < y; cy += 1.5) sk.ellipse(x, cy, 0.35, 0.6, { w: 0.1, passes: 1, a: 0.7 });
  for (const dx of [-8, -3.2, 3.2, 8]) {
    sk.path(
      [
        [x, y + 5],
        [x + dx * 0.6, y + 8.5],
        [x + dx, y + 6],
      ],
      { w: 0.28 },
    );
    const shade = sk.ellipsePts(x + dx, y + 4.2, 1.7, 2, 14);
    sk.cover(shade);
    sk.washPoly(shade, P.star, { a: 0.95, bleed: 0.05 });
    sk.path(shade, { closed: true, w: 0.2, passes: 1 });
  }
  const body = [
    [x - 1.2, y],
    [x + 1.2, y],
    [x + 2, y + 3],
    [x + 0.8, y + 6.5],
    [x - 0.8, y + 6.5],
    [x - 2, y + 3],
  ];
  sk.cover(body);
  sk.washPoly(body, P.mustard, { a: 0.9, bleed: 0.05 });
  sk.poly(body, { w: 0.25, passes: 1 });
  for (const dx of [-8, 8]) {
    sk.path(
      [
        [x + dx, y + 6.2],
        [x + dx * 0.7, y + 12],
        [x + dx * 0.2, y + 9],
      ],
      { w: 0.1, passes: 1, a: 0.5 },
    );
  }
}

/** A tall arched window, a rose worked into its stained glass. */
function roseWindow(sk, P, x, y, w, h) {
  const r = w / 2;
  const cx = x + r;
  const arch = [[x, y + h], ...sk.ellipsePts(cx, y + r, r, r, 16, Math.PI, 2 * Math.PI), [x + w, y + h]];
  const frame = arch.map(([px, py]) => [cx + (px - cx) * 1.16, y + h + (py - y - h) * 1.05]);
  sk.cover(frame);
  sk.washPoly(frame, P.umber, { a: 0.9, bleed: 0.06 });
  sk.cover(arch);
  sk.washPoly(arch, P.night, { a: 0.85, bleed: 0.05 });
  const ry = y + h * 0.4;
  // stem and leaves
  sk.washPath(
    [
      [cx, ry + r * 0.5],
      [cx - 0.6, y + h * 0.88],
    ],
    P.green,
    { w: 0.9, a: 0.9 },
  );
  for (const s of [-1, 1]) sk.washEllipse(cx + s * r * 0.4, y + h * 0.68, r * 0.32, r * 0.14, P.green, { a: 0.85, layers: 1 });
  // petals
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2;
    const px = cx + Math.cos(t) * r * 0.36;
    const py = ry + Math.sin(t) * r * 0.36;
    sk.washEllipse(px, py, r * 0.3, r * 0.3, P.maroon, { a: 0.9, layers: 1 });
    sk.ellipse(px, py, r * 0.3, r * 0.3, { w: 0.14, passes: 1 });
  }
  sk.washEllipse(cx, ry, r * 0.24, r * 0.24, P.red, { a: 0.95, layers: 1 });
  sk.ellipse(cx, ry, r * 0.24, r * 0.24, { w: 0.16, passes: 1 });
  // the leading
  sk.line(x, y + h * 0.8, x + w, y + h * 0.8, { w: 0.18, passes: 1 });
  sk.line(cx, y + h * 0.8, cx, y + h, { w: 0.18, passes: 1 });
  sk.poly(frame, { w: 0.4 });
  sk.poly(arch, { w: 0.3 });
}

/** An oval mirror, cracked from one side. */
function mirror(sk, P, cx, cy, rx, ry) {
  const frame = sk.ellipsePts(cx, cy, rx + 1.4, ry + 1.4, 24);
  sk.cover(frame);
  sk.washPoly(frame, P.mustard, { a: 0.85, bleed: 0.06 });
  const glass = sk.ellipsePts(cx, cy, rx, ry, 24);
  sk.cover(glass);
  sk.washPoly(glass, P.sky, { a: 0.5, bleed: 0.05 });
  sk.ellipse(cx, cy, rx + 1.4, ry + 1.4, { w: 0.35 });
  sk.ellipse(cx, cy, rx, ry, { w: 0.22 });
  sk.path(
    [
      [cx - rx * 0.5, cy - ry * 0.6],
      [cx - rx * 0.1, cy - ry * 0.1],
      [cx + rx * 0.3, cy + ry * 0.2],
      [cx + rx * 0.2, cy + ry * 0.7],
    ],
    { w: 0.13, passes: 1 },
  );
  sk.line(cx - rx * 0.1, cy - ry * 0.1, cx + rx * 0.6, cy - ry * 0.4, { w: 0.11, passes: 1 });
}

/** What hangs in the frames: someone, long gone. */
const portrait = (sk, P) => (x, y, w, h) => {
  const cx = x + w / 2;
  sk.washPoly(
    [
      [cx - w * 0.34, y + h],
      [cx - w * 0.22, y + h * 0.62],
      [cx + w * 0.22, y + h * 0.62],
      [cx + w * 0.34, y + h],
    ],
    P.coal,
    { a: 0.7, bleed: 0.1, layers: 1 },
  );
  sk.washEllipse(cx, y + h * 0.38, w * 0.2, h * 0.17, P.coal, { a: 0.7, layers: 1 });
  sk.ellipse(cx, y + h * 0.38, w * 0.2, h * 0.17, { w: 0.15, passes: 1 });
};

/* ------------------------------------------------------------------ */
/* Pop-up cards                                                         */
/* ------------------------------------------------------------------ */

/** The staircase: climbs along the right wall to a landing in the corner. */
function staircase(sk, P) {
  const N = 7;
  const tread = 0.26;
  const rise = 0.2;
  const D = 0.9;
  const run = N * tread;
  const I = Iso.fit(sk, run + 0.26, D, 1.45);
  const top = (i) => (N - i) * rise; // height of step i, counting down from the landing

  for (let i = 0; i < N; i++) {
    const x0 = i * tread;
    const x1 = x0 + tread;
    const z = top(i);
    const zn = top(i + 1);
    I.face([[x0, 0, z], [x1, 0, z], [x1, D, z], [x0, D, z]], P.umber, { a: 0.55 });
    I.face([[x1, 0, zn], [x1, D, zn], [x1, D, z], [x1, 0, z]], P.umber, { a: 0.85 });
    // the stair runner
    I.face([[x0, 0.2, z], [x1, 0.2, z], [x1, 0.7, z], [x0, 0.7, z]], P.maroon, { a: 0.8, w: 0.15 });
    I.face([[x1, 0.2, zn], [x1, 0.7, zn], [x1, 0.7, z], [x1, 0.2, z]], P.maroon, { a: 0.95, w: 0.15 });
  }

  // the panelled side of the staircase, in one piece
  const profile = [[0, 0]];
  for (let i = 0; i < N; i++) profile.push([i * tread, top(i)], [(i + 1) * tread, top(i)]);
  profile.push([run, 0]);
  const panel = profile.map(([x, z]) => I.front(x, z));
  sk.cover(panel);
  sk.maskPoly(panel);
  sk.washPoly(panel, P.umber, { a: 0.9, bleed: 0.1 });
  sk.hatchPoly(panel, { a: 0.22 });
  sk.poly(panel, { w: 0.35 });
  sk.line(...I.front(0.08, top(0) - 0.38), ...I.front(run - 0.36, 0.1), { w: 0.18, passes: 1, a: 0.7 });
  sk.line(...I.front(0.08, top(0) - 0.38), ...I.front(0.08, 0.1), { w: 0.18, passes: 1, a: 0.7 });
  sk.line(...I.front(0.08, 0.1), ...I.front(run - 0.36, 0.1), { w: 0.18, passes: 1, a: 0.7 });

  // the banister, all in the plane of the card
  const railAt = (x) => (N + 0.5) * rise + 0.5 - (rise / tread) * x;
  const slat = (pts) => {
    sk.cover(pts);
    sk.maskPoly(pts, 0.3);
    sk.washPoly(pts, P.umber, { a: 0.9, bleed: 0.04, layers: 2 });
    sk.poly(pts, { w: 0.2, passes: 1 });
  };
  slat([I.front(-0.02, railAt(0) + 0.08), I.front(0.08, railAt(0) + 0.08), I.front(0.08, top(0)), I.front(-0.02, top(0))]);
  for (let i = 0; i < N; i++) {
    for (const k of [0.3, 0.75]) {
      const x = (i + k) * tread;
      slat([I.front(x - 0.015, railAt(x)), I.front(x + 0.015, railAt(x)), I.front(x + 0.015, top(i)), I.front(x - 0.015, top(i))]);
    }
  }
  const end = run + 0.1;
  slat([I.front(0, railAt(0) + 0.035), I.front(end, railAt(end) + 0.035), I.front(end, railAt(end) - 0.035), I.front(0, railAt(0) - 0.035)]);
  // the newel post at the foot, with its carved cap
  I.box(run + 0.04, D - 0.15, 0, 0.15, 0.15, 0.82, P.umber);
  I.box(run + 0.02, D - 0.17, 0.82, 0.19, 0.19, 0.05, P.umber);
  const [nx, ny] = I.p([run + 0.115, D - 0.075, 0.87]);
  slat(sk.ellipsePts(nx, ny - 0.06 * I.s, 0.06 * I.s, 0.06 * I.s, 14));

  // vines pouring down the steps and creeping along the rail
  const spill = [];
  for (let i = 0; i < N; i++) spill.push(I.p([(i + 0.5) * tread, 0.45 + Math.sin(i * 1.7) * 0.14, top(i)]));
  spill.push(I.p([run + 0.2, 0.55, 0]), I.p([run + 0.42, 0.75, 0]));
  tentacle(sk, spill, 5, 1.4, P, { mask: true });
  const creeper = [];
  for (let i = 0; i <= 8; i++) {
    const x = (i / 8) * run;
    creeper.push(I.front(x, railAt(x) + 0.03 + Math.sin(i * 2.1) * 0.05));
  }
  tentacle(sk, creeper, 3.2, 0.9, P, { mask: true });
}

/** The grandfather clock, stopped. */
function grandfatherClock(sk, P) {
  const W = 0.5;
  const D = 0.34;
  const I = Iso.fit(sk, W + 0.3, D, 2.3);
  I.box(0, 0, 0, W, D, 0.48, P.umber);
  I.box(0.05, 0.03, 0.48, W - 0.1, D - 0.06, 0.98, P.umber);
  I.box(0, 0, 1.46, W, D, 0.58, P.umber);
  const peak = [I.front(0, 2.04), I.front(W, 2.04), I.front(W * 0.5, 2.24)];
  sk.cover(peak);
  sk.maskPoly(peak);
  sk.washPoly(peak, P.umber, { a: 0.9, bleed: 0.05 });
  sk.poly(peak, { w: 0.3 });
  sk.poly([I.front(0.07, 0.4), I.front(W - 0.07, 0.4), I.front(W - 0.07, 0.08), I.front(0.07, 0.08)], { w: 0.18, passes: 1 });

  // the long door: cracked glass, the pendulum hanging still
  const door = I.quad([[0.12, D - 0.03, 1.38], [W - 0.12, D - 0.03, 1.38], [W - 0.12, D - 0.03, 0.56], [0.12, D - 0.03, 0.56]]);
  sk.cover(door);
  sk.washPoly(door, P.coal, { a: 0.8, bleed: 0.05 });
  const f = bilinear(door);
  sk.line(...f(0.5, 0.04), ...f(0.54, 0.72), { w: 0.22, passes: 1, color: P.mustard });
  const [bx, by] = f(0.54, 0.78);
  const bob = sk.ellipsePts(bx, by, 0.06 * I.s, 0.06 * I.s, 14);
  sk.cover(bob);
  sk.washPoly(bob, P.mustard, { a: 0.95, bleed: 0.04 });
  sk.path(bob, { closed: true, w: 0.2, passes: 1 });
  sk.path([f(0.08, 0.2), f(0.4, 0.34), f(0.3, 0.52), f(0.72, 0.66)], { w: 0.13, passes: 1, color: P.paper, a: 0.85 });
  sk.poly(door, { w: 0.25 });

  // the face
  const [cx, cy] = I.front(W / 2, 1.75);
  const r = 0.19 * I.s;
  const face = sk.ellipsePts(cx, cy, r, r, 24);
  sk.cover(face);
  sk.washPoly(face, P.cream, { a: 0.92, bleed: 0.05 });
  sk.ellipse(cx, cy, r, r, { w: 0.3 });
  sk.ellipse(cx, cy, r * 0.8, r * 0.8, { w: 0.12, passes: 1, a: 0.6 });
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    sk.line(cx + Math.cos(t) * r * 0.82, cy + Math.sin(t) * r * 0.82, cx + Math.cos(t) * r * 0.95, cy + Math.sin(t) * r * 0.95, {
      w: 0.14,
      passes: 1,
    });
  }
  sk.line(cx, cy, cx - r * 0.45, cy - r * 0.35, { w: 0.3 });
  sk.line(cx, cy, cx + r * 0.1, cy - r * 0.75, { w: 0.25 });

  // a vine has it round the waist
  tentacle(sk, [I.front(0.72, 0.02), I.front(0.6, 0.4), I.front(0.3, 0.7), I.front(0.08, 1.05), I.front(0.3, 1.42)], 3.2, 0.8, P, { mask: true });
}

/** A marble-topped hall table with a dead arrangement in an urn. */
function consoleTable(sk, P) {
  const I = Iso.fit(sk, 0.9, 0.4, 1.3);
  legs(I, [[0.04, 0.04], [0.8, 0.04], [0.04, 0.3], [0.8, 0.3]], 0.56, P.umber, 0.06);
  I.box(0, 0, 0.56, 0.9, 0.4, 0.12, P.umber);
  sk.poly([I.front(0.2, 0.65), I.front(0.7, 0.65), I.front(0.7, 0.59), I.front(0.2, 0.59)], { w: 0.16, passes: 1 });
  sk.ellipse(...I.front(0.45, 0.62), 0.5, 0.4, { w: 0.18, passes: 1 });
  I.box(-0.02, -0.01, 0.68, 0.94, 0.43, 0.05, P.fog);
  // veins in the marble
  const z = 0.73;
  for (const [x0, y0, x1, y1] of [
    [0.05, 0.3, 0.3, 0.1],
    [0.3, 0.38, 0.62, 0.15],
    [0.55, 0.36, 0.86, 0.22],
  ]) {
    sk.line(...I.p([x0, y0, z]), ...I.p([x1, y1, z]), { w: 0.12, passes: 1, a: 0.5 });
  }
  // an urn of dried stems
  I.cyl(0.62, 0.2, z, 0.05, 0.05, P.ash);
  I.cyl(0.62, 0.2, z + 0.05, 0.09, 0.16, P.ash, { rTop: 0.06, top: P.coal, topA: 0.8 });
  const [ux, uy] = I.p([0.62, 0.2, z + 0.21]);
  for (const [dx, dy] of [
    [-5, -9],
    [-2, -12],
    [1.5, -13],
    [4.5, -10],
    [6.5, -6],
  ]) {
    const stem = [
      [ux, uy],
      [ux + dx * 0.5, uy + dy * 0.6],
      [ux + dx, uy + dy],
    ];
    sk.maskPath(stem, 1);
    sk.path(stem, { w: 0.2, passes: 1 });
    sk.maskPath(
      [
        [ux + dx - 0.6, uy + dy],
        [ux + dx + 0.6, uy + dy],
      ],
      1.6,
    );
    sk.ellipse(ux + dx, uy + dy, 0.5, 0.5, { w: 0.18, passes: 1 });
  }
  // and a vine across the top
  tentacle(sk, [I.p([-0.05, 0.42, 0.2]), I.p([0.12, 0.4, 0.72]), I.p([0.3, 0.25, 0.74]), I.p([0.42, 0.05, 0.74])], 2.6, 0.7, P, { mask: true });
}

/** A knot of fat vines growing straight up out of the floorboards. */
function vineKnot(sk, P) {
  membrane(sk, 50, 72, 10, P, { mask: true });
  membrane(sk, 36, 86, 7, P, { mask: true });
  for (let i = 0; i < 4; i++) {
    const x = 26 + i * 15 + sk.j(4);
    const pts = wander(sk, x, 99, -Math.PI / 2 + sk.j(0.5), Math.floor(sk.r(8, 14)), 5.5, 0.42).map(([px, py]) => [
      Math.min(90, Math.max(10, px)),
      Math.max(14, py),
    ]);
    tentacle(sk, pts, sk.r(9, 13), 1.6, P, { mask: true });
  }
}

/* ------------------------------------------------------------------ */
/* The room                                                             */
/* ------------------------------------------------------------------ */

export const upsideDown = {
  title: 'the upside down',
  mood: 'a grand staircase, swallowed by vines',
  upside: true,
  right(sk, P) {
    oldWall(sk, P);
    doorway(sk, P, 3, 22, 11, 40, false); // the landing at the top of the stairs
    sconce(sk, P, 34, 22);
    picture(sk, 46, 16, 12, 16, P, P.sage, portrait(sk, P));
    roseWindow(sk, P, 73, 16, 17, 46);
    skirting(sk, P.umber);
    vines(sk, P, 6, { w: 4.4, membranes: 3, spores: 30 });
    edge(sk);
  },
  left(sk, P) {
    oldWall(sk, P);
    doorway(sk, P, 7, 28, 17, FLOOR - 28, true);
    mirror(sk, P, 38, 42, 5.5, 8);
    chandelier(sk, P, 52, 9);
    picture(sk, 79, 15, 13, 17, P, P.sage, portrait(sk, P));
    skirting(sk, P.umber);
    vines(sk, P, 7, { w: 4.4, membranes: 3, spores: 30 });
    edge(sk);
  },
  floor(sk, P) {
    planks(sk, P.umber, 0.7);
    sk.glow(22, 52, 28, 24, P.glowWarm, 0.3); // the pool of light under the chandelier
    vines(sk, P, 6, { w: 4.8, membranes: 3, spores: 40 });
    crease(sk);
  },
  items: [
    { draw: staircase, wall: 'right', u: 0.32, v: 0.1215, k: 0.27 },
    { draw: vineKnot, wall: 'right', u: 0.78, v: 0.54, size: 0.38 },
    { draw: grandfatherClock, wall: 'left', u: 0.07, v: 0.4, k: 0.27 },
    { draw: consoleTable, wall: 'left', u: 0.08, v: 0.62, k: 0.25 },
    { draw: vineKnot, wall: 'left', u: 0.4, v: 0.78, size: 0.36 },
  ],
  glows: [
    { wall: 'right', x: 34, y: 21, w: 28, h: 28, color: 'glowWarm', flicker: 'candle' },
    { wall: 'left', x: 52, y: 14, w: 44, h: 32, color: 'glowWarm', flicker: 'candle', strength: 0.9 },
    { wall: 'left', x: 15.5, y: 56, w: 34, h: 62, color: 'glowWarm', strength: 0.35 },
  ],
};
