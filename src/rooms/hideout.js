// The hideout: a basement workshop with one long table, fuse boxes on the wall and a couch at the back.

import { Iso } from '../iso.js';
import { FLOOR, rectPts, bilinear, wander, tint, edge, skirting, blockWall, clock, tubeLight, crease, legs } from '../pieces.js';

const BAND = 64; // the walls are painted a shade darker below this line

/* ------------------------------------------------------------------ */
/* Walls                                                                */
/* ------------------------------------------------------------------ */

function paintedBlocks(sk, P) {
  tint(sk, P.cream, 0.45, 0, BAND);
  tint(sk, P.sage, 0.5, BAND, FLOOR);
  blockWall(sk);
  sk.line(0.8, BAND, 99.2, BAND, { w: 0.2, a: 0.5, passes: 1 });
}

function pipeH(sk, P, x0, x1, y, t = 1) {
  const r = rectPts(x0, y, x1 - x0, t);
  sk.cover(r);
  sk.washPoly(r, P.ash, { a: 0.8, bleed: 0.04, layers: 1 });
  sk.line(x0, y, x1, y, { w: 0.18, passes: 1 });
  sk.line(x0, y + t, x1, y + t, { w: 0.18, passes: 1 });
  for (let x = x0 + 7; x < x1 - 2; x += 17) sk.rect(x, y - 0.3, 1, t + 0.6, { w: 0.14, passes: 1 });
}

function pipeV(sk, P, x, y0, y1, t = 1) {
  const r = rectPts(x, y0, t, y1 - y0);
  sk.cover(r);
  sk.washPoly(r, P.ash, { a: 0.8, bleed: 0.04, layers: 1 });
  sk.line(x, y0, x, y1, { w: 0.18, passes: 1 });
  sk.line(x + t, y0, x + t, y1, { w: 0.18, passes: 1 });
}

/** Two runs of conduit along the top of the wall. */
function conduits(sk, P) {
  pipeH(sk, P, 0.8, 99.2, 6.4);
  pipeH(sk, P, 0.8, 99.2, 8.8, 0.7);
}

function fuseBox(sk, P, x, y, w, h, { label = true } = {}) {
  const body = rectPts(x, y, w, h);
  sk.cover(body);
  sk.washPoly(body, P.ash, { a: 0.75, bleed: 0.1 });
  sk.hatchPoly(rectPts(x, y + h * 0.7, w, h * 0.3), { a: 0.18, gap: 1.3 });
  sk.rect(x, y, w, h, { w: 0.35 });
  sk.rect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, { w: 0.18, passes: 1 });
  sk.rect(x + w - 3.4, y + h * 0.45, 1.2, 3.2, { w: 0.2, passes: 1 });
  if (label) {
    const tag = rectPts(x + w * 0.2, y + h * 0.2, w * 0.4, 3);
    sk.cover(tag);
    sk.washPoly(tag, P.yellow, { a: 0.9, bleed: 0.04, layers: 1 });
    sk.poly(tag, { w: 0.14, passes: 1 });
    sk.line(x + w * 0.25, y + h * 0.2 + 1.5, x + w * 0.55, y + h * 0.2 + 1.5, { w: 0.12, passes: 1 });
  }
  for (const [dx, dy] of [
    [0.6, 0.6],
    [w - 0.6, 0.6],
    [0.6, h - 0.6],
    [w - 0.6, h - 0.6],
  ]) {
    sk.ellipse(x + dx, y + dy, 0.18, 0.18, { w: 0.1, passes: 1 });
  }
}

/** A unit heater slung from the ceiling. */
function heater(sk, P, x, y, w, h) {
  for (const hx of [x + 3, x + w - 3]) sk.line(hx, 9.5, hx, y, { w: 0.3, passes: 1 });
  const body = rectPts(x, y, w, h);
  sk.cover(body);
  sk.washPoly(body, P.ash, { a: 0.7, bleed: 0.1 });
  sk.hatchPoly(rectPts(x, y + h * 0.75, w, h * 0.25), { a: 0.2, gap: 1.2 });
  sk.rect(x, y, w, h, { w: 0.35 });
  for (let ly = y + 2; ly < y + h - 1; ly += 1.7) sk.line(x + 1.5, ly, x + w * 0.72, ly, { w: 0.15, passes: 1, a: 0.7 });
  sk.line(x + w * 0.76, y, x + w * 0.76, y + h, { w: 0.2, passes: 1 });
  sk.ellipse(x + w * 0.88, y + h * 0.3, 1, 1, { w: 0.18, passes: 1 });
}

/** A taped-up poster: a radio mast sending out rings. */
function poster(sk, P, x, y, w, h) {
  const p = rectPts(x, y, w, h);
  sk.cover(p);
  sk.washPoly(p, P.blue, { a: 0.8, bleed: 0.08 });
  sk.rect(x, y, w, h, { w: 0.25 });
  const cx = x + w / 2;
  const cy = y + h * 0.42;
  const white = { color: P.paper, passes: 1 };
  for (const r of [1.6, 3, 4.4]) sk.path(sk.ellipsePts(cx, cy, r, r, 14, -2.3, -0.84), { w: 0.22, ...white });
  sk.line(cx, cy, cx, y + h * 0.8, { w: 0.3, ...white });
  sk.line(cx - 1.6, y + h * 0.8, cx, cy + 1, { w: 0.2, ...white });
  sk.line(cx + 1.6, y + h * 0.8, cx, cy + 1, { w: 0.2, ...white });
  sk.line(x + 2, y + h - 2.2, x + w - 2, y + h - 2.2, { w: 0.35, ...white });
  for (const tx of [x - 0.6, x + w - 1.4]) {
    const tape = rectPts(tx, y - 0.6, 2, 1.2);
    sk.washPoly(tape, P.cream, { a: 0.9, layers: 1 });
    sk.poly(tape, { w: 0.1, passes: 1, a: 0.5 });
  }
}

/** A chain-link storage cage, padlocked, with boxes behind the mesh. */
function cage(sk, P, x, y, w, h) {
  for (const [bx, by, bw, bh] of [
    [x + 2, y + h - 12, 10, 12],
    [x + 13, y + h - 9, 9, 9],
    [x + 4, y + h - 21, 8, 9],
  ]) {
    const box = rectPts(bx, by, bw, bh);
    sk.cover(box);
    sk.washPoly(box, P.wood, { a: 0.6, bleed: 0.08 });
    sk.poly(box, { w: 0.2, passes: 1 });
    sk.line(bx, by + 2, bx + bw, by + 2, { w: 0.12, passes: 1, a: 0.6 });
  }
  const frame = rectPts(x, y, w, h);
  sk.hatchPoly(frame, { angle: Math.PI / 4, gap: 2.1, a: 0.5, w: 0.12 });
  sk.hatchPoly(frame, { angle: -Math.PI / 4, gap: 2.1, a: 0.5, w: 0.12 });
  sk.rect(x, y, w, h, { w: 0.5 });
  const post = x + w * 0.52;
  const bar = y + h * 0.45;
  sk.line(post, y, post, y + h, { w: 0.4 });
  sk.line(x, bar, x + w, bar, { w: 0.3 });
  const lock = rectPts(post - 1.2, bar + 1.2, 2.4, 2.4);
  sk.cover(lock);
  sk.washPoly(lock, P.yellow, { a: 0.9, layers: 1 });
  sk.poly(lock, { w: 0.2, passes: 1 });
  sk.path(sk.ellipsePts(post, bar + 1.2, 0.8, 1.1, 8, Math.PI, 2 * Math.PI), { w: 0.2, passes: 1 });
}

/* ------------------------------------------------------------------ */
/* Pop-up cards                                                         */
/* ------------------------------------------------------------------ */

function oldCouch(sk, P) {
  const I = Iso.fit(sk, 1.7, 0.75, 0.92);
  legs(I, [[0.04, 0.66], [1.6, 0.66], [1.6, 0.04]], 0.08, P.umber, 0.06);
  I.box(0, 0, 0.08, 1.7, 0.75, 0.27, P.olive);
  I.box(0, 0, 0.35, 1.7, 0.2, 0.52, P.olive);
  I.box(0, 0.2, 0.35, 0.18, 0.55, 0.2, P.olive);
  I.box(0.18, 0.2, 0.35, 0.67, 0.55, 0.09, P.olive);
  I.box(0.85, 0.2, 0.35, 0.67, 0.55, 0.09, P.olive);
  // two mustard cushions
  I.box(0.28, 0.2, 0.44, 0.34, 0.1, 0.3, P.yellow);
  I.box(0.95, 0.2, 0.44, 0.34, 0.1, 0.3, P.yellow);
  I.box(1.52, 0.2, 0.35, 0.18, 0.55, 0.2, P.olive);
}

function planTable(sk, P) {
  const I = Iso.fit(sk, 2.0, 0.7, 1.0);
  legs(I, [[0.06, 0.05], [1.84, 0.05]], 0.66, P.wood, 0.1);
  I.box(0.11, 0.3, 0.2, 1.78, 0.06, 0.06, P.wood);
  legs(I, [[0.06, 0.55], [1.84, 0.55]], 0.66, P.wood, 0.1);
  I.box(0, 0, 0.66, 2.0, 0.7, 0.07, P.wood);
  const z = 0.73;
  // a town map, with a route inked across it
  const f = bilinear(I.face([[0.62, 0.08, z], [1.4, 0.08, z], [1.4, 0.62, z], [0.62, 0.62, z]], P.cream, { a: 0.85, w: 0.22 }));
  for (const t of [0.33, 0.66]) {
    sk.line(...f(0, t), ...f(1, t), { w: 0.1, passes: 1, a: 0.5 });
    sk.line(...f(t, 0), ...f(t, 1), { w: 0.1, passes: 1, a: 0.5 });
  }
  sk.washPath([f(0.1, 0.8), f(0.3, 0.5), f(0.55, 0.6), f(0.8, 0.2)], P.red, { w: 0.5, a: 1 });
  sk.ellipse(...f(0.8, 0.2), 0.9, 0.7, { w: 0.2, passes: 1 });
  I.box(0.16, 0.14, z, 0.32, 0.22, 0.07, P.orange); // an orange box of parts
  I.cyl(0.5, 0.5, z, 0.05, 0.035, P.cream); // a roll of tape
  I.box(1.5, 0.3, z, 0.28, 0.2, 0.07, P.blue); // a blue tray
  // a walkie-talkie, standing by
  I.box(1.78, 0.1, z, 0.09, 0.06, 0.2, P.coal);
  const [ax, ay] = I.p([1.8, 0.11, z + 0.2]);
  sk.maskPath(
    [
      [ax, ay],
      [ax + 0.3, ay - 7],
    ],
    1.2,
  );
  sk.line(ax, ay, ax + 0.3, ay - 7, { w: 0.35 });
}

function cart(sk, P) {
  const I = Iso.fit(sk, 0.65, 0.45, 1.05);
  const posts = [
    [0, 0],
    [0.61, 0],
    [0, 0.41],
    [0.61, 0.41],
  ];
  for (const [x, y] of posts) I.cyl(x + 0.02, y + 0.02, 0, 0.035, 0.05, P.coal);
  for (const [x, y] of posts) I.box(x, y, 0.05, 0.04, 0.04, 0.1, P.ash);
  I.box(0, 0, 0.15, 0.65, 0.45, 0.03, P.ash);
  for (const [x, y] of posts) I.box(x, y, 0.18, 0.04, 0.04, 0.5, P.ash);
  I.box(0, 0, 0.68, 0.65, 0.45, 0.03, P.ash);
  // the boxed-up equipment, banded in blue
  I.box(0.08, 0.06, 0.71, 0.5, 0.32, 0.27, P.paper, { hatch: false });
  for (const z of [0.78, 0.85, 0.92]) {
    sk.washPath([I.p([0.08, 0.38, z]), I.p([0.58, 0.38, z])], P.blue, { w: 0.8, a: 0.95 });
    sk.washPath([I.p([0.58, 0.38, z]), I.p([0.58, 0.06, z])], P.blue, { w: 0.8, a: 0.95 });
  }
}

/** An open steel cabinet full of the things a basement collects. */
function locker(sk, P) {
  const W = 0.85;
  const T = 1.72;
  const I = Iso.fit(sk, W, 0.42, 2.0);
  I.box(0, 0, 0, W, 0.42, T, P.sage);
  const item = (pts, color, a = 0.9) => {
    sk.cover(pts);
    sk.washPoly(pts, color, { a, bleed: 0.05, layers: 2 });
    sk.poly(pts, { w: 0.18, passes: 1 });
  };
  const stock = [
    (x, y, w, h) => {
      item(rectPts(x + w * 0.06, y - h * 0.5, w * 0.4, h * 0.48), P.red); // a toolbox
      sk.path(sk.ellipsePts(x + w * 0.26, y - h * 0.5, w * 0.1, h * 0.14, 8, Math.PI, 2 * Math.PI), { w: 0.2, passes: 1 });
      for (const k of [0.56, 0.76]) {
        item(rectPts(x + w * k, y - h * 0.46, w * 0.16, h * 0.44), P.ash); // paint tins
        sk.line(x + w * k, y - h * 0.36, x + w * (k + 0.16), y - h * 0.36, { w: 0.12, passes: 1 });
      }
    },
    (x, y, w, h) => {
      item(rectPts(x + w * 0.05, y - h * 0.7, w * 0.42, h * 0.68), P.wood); // cardboard boxes
      item(rectPts(x + w * 0.52, y - h * 0.52, w * 0.36, h * 0.5), P.wood);
      sk.line(x + w * 0.05, y - h * 0.5, x + w * 0.47, y - h * 0.5, { w: 0.12, passes: 1, a: 0.6 });
    },
    (x, y, w, h) => {
      item(rectPts(x + w * 0.06, y - h * 0.66, w * 0.56, h * 0.64), P.ash); // an old radio
      sk.ellipse(x + w * 0.2, y - h * 0.34, w * 0.08, w * 0.08, { w: 0.18, passes: 1 });
      for (let i = 0; i < 4; i++) sk.line(x + w * 0.34, y - h * (0.2 + i * 0.11), x + w * 0.56, y - h * (0.2 + i * 0.11), { w: 0.11, passes: 1 });
      for (const r of [0.13, 0.08]) sk.ellipse(x + w * 0.8, y - h * 0.22, w * r, h * r * 1.4, { w: 0.2, passes: 1 }); // a coil of cable
    },
    (x, y, w, h) => {
      for (const [k, c] of [
        [0.08, P.sky],
        [0.24, P.yellow],
        [0.4, P.sky],
      ]) {
        item(rectPts(x + w * k, y - h * 0.5, w * 0.12, h * 0.48), c, 0.6); // jars of screws
      }
      item(rectPts(x + w * 0.6, y - h * 0.22, w * 0.3, h * 0.2), P.coal); // a torch
      item(rectPts(x + w * 0.9, y - h * 0.26, w * 0.05, h * 0.28), P.yellow);
    },
  ];
  const rows = stock.length;
  const x0 = 0.06;
  const x1 = W - 0.06;
  const pitch = (T - 0.12) / rows;
  for (let r = 0; r < rows; r++) {
    const zb = 0.08 + r * pitch;
    const zt = zb + pitch - 0.06;
    const hole = [I.front(x0, zt), I.front(x1, zt), I.front(x1, zb), I.front(x0, zb)];
    sk.cover(hole);
    sk.washPoly(hole, P.coal, { a: 0.55, bleed: 0.05, layers: 2 });
    sk.hatchPoly(hole, { a: 0.25, gap: 1.1 });
    const [bx, by] = I.front(x0, zb);
    stock[r](bx, by, (x1 - x0) * I.s, (zt - zb) * I.s);
    sk.poly(hole, { w: 0.22, passes: 1 });
  }
  // a taped-up box on top
  I.box(0.12, 0.05, T, 0.5, 0.3, 0.26, P.wood);
  sk.line(...I.p([0.37, 0.35, T + 0.26]), ...I.p([0.37, 0.05, T + 0.26]), { w: 0.3, passes: 1, color: P.cream });
}

/** A floor lamp with a pleated shade, left on. */
function shadeLamp(sk, P) {
  const I = Iso.fit(sk, 0.6, 0.6, 1.7);
  I.cyl(0.3, 0.3, 0, 0.2, 0.04, P.umber, { rTop: 0.16 });
  I.box(0.285, 0.285, 0.04, 0.03, 0.03, 1.1, P.umber);
  I.cyl(0.3, 0.3, 1.1, 0.28, 0.42, P.cream, { rTop: 0.16, a: 0.7, top: P.cream, topA: 0.5 });
  I.ribs(0.3, 0.3, 1.1, 0.28, 1.52, 0.16, 14);
  const [gx, gy] = I.p([0.3, 0.3, 1.3]);
  sk.glow(gx, gy, 0.34 * I.s, 0.28 * I.s, P.glowWarm, 0.5);
}

function stool(sk, P) {
  const I = Iso.fit(sk, 0.44, 0.44, 0.62);
  legs(I, [[0.04, 0.04], [0.36, 0.04], [0.04, 0.36], [0.36, 0.36]], 0.52, P.ash, 0.04);
  I.cyl(0.22, 0.22, 0.52, 0.2, 0.06, P.green, { top: P.green, topA: 0.7 });
}

/* ------------------------------------------------------------------ */
/* The room                                                             */
/* ------------------------------------------------------------------ */

export const hideout = {
  title: 'the hideout',
  mood: 'one long table, a wall of fuse boxes and a plan',
  right(sk, P) {
    paintedBlocks(sk, P);
    conduits(sk, P);
    heater(sk, P, 5, 20, 20, 15);
    fuseBox(sk, P, 32, 33, 17, 26);
    pipeV(sk, P, 40, 9.5, 33);
    fuseBox(sk, P, 53, 30, 19, 30);
    pipeV(sk, P, 62, 9.5, 30);
    fuseBox(sk, P, 77, 38, 13, 17, { label: false });
    pipeV(sk, P, 83, 9.5, 38);
    tubeLight(sk, P, 24, 15.5, 52);
    skirting(sk, P.ash);
    edge(sk);
  },
  left(sk, P) {
    paintedBlocks(sk, P);
    conduits(sk, P);
    // a concrete pillar by the corner
    const pillar = rectPts(84, 0.8, 11, FLOOR - 0.8);
    sk.cover(pillar);
    sk.washPoly(pillar, P.ash, { a: 0.5, bleed: 0.1 });
    sk.hatchPoly(rectPts(84, 0.8, 3, FLOOR - 0.8), { a: 0.2, gap: 1.4 });
    sk.line(84, 0.8, 84, FLOOR, { w: 0.3 });
    sk.line(95, 0.8, 95, FLOOR, { w: 0.3 });
    tubeLight(sk, P, 30, 15.5, 44);
    poster(sk, P, 62, 25, 13, 18);
    clock(sk, 38, 36, 5, P);
    cage(sk, P, 3, 22, 24, FLOOR - 22);
    skirting(sk, P.ash);
    edge(sk);
  },
  floor(sk, P) {
    sk.washRect(0, 0, 100, 100, P.ash, { a: 0.45, bleed: 0.3, layers: 3 });
    // damp patches, expansion joints, cracks
    for (let i = 0; i < 5; i++) {
      sk.washEllipse(sk.r(10, 90), sk.r(10, 90), sk.r(5, 11), sk.r(3, 7), P.sage, { a: 0.09, layers: 1 });
    }
    sk.line(0.8, 50, 99.2, 50, { w: 0.22, a: 0.55 });
    sk.line(50, 0.8, 50, 99.2, { w: 0.22, a: 0.55 });
    for (let i = 0; i < 5; i++) {
      sk.path(wander(sk, sk.r(10, 90), sk.r(10, 90), sk.r(0, 6.28), 6, 2.5, 0.7), { w: 0.14, a: 0.55, passes: 1 });
    }
    // a floor drain
    sk.ellipse(76, 24, 2.6, 2.6, { w: 0.3 });
    for (const d of [-1.2, 0, 1.2]) sk.line(76 + d, 22, 76 + d, 26, { w: 0.14, passes: 1 });
    crease(sk);
  },
  items: [
    { draw: oldCouch, wall: 'right', u: 0.35, v: 0.13, k: 0.25 },
    // clear of the couch, whose card stands in front of it
    { draw: cart, wall: 'right', u: 0.79, v: 0.1, k: 0.25 },
    { draw: planTable, wall: 'right', u: 0.5, v: 0.47, k: 0.25 },
    { draw: stool, wall: 'right', u: 0.8, v: 0.62, k: 0.25, small: true },
    { draw: locker, wall: 'left', u: 0.09, v: 0.42, k: 0.25 },
    { draw: shadeLamp, wall: 'left', u: 0.2, v: 0.74, k: 0.25 },
  ],
  glows: [
    { wall: 'right', x: 50, y: 17, w: 64, h: 24, color: 'glowCool', flicker: 'tube' },
    { wall: 'left', x: 52, y: 17, w: 56, h: 24, color: 'glowCool', flicker: 'tube' },
  ],
};
