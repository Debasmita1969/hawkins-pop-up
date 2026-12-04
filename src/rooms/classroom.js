// The science classroom: two-tone walls, blinds half open, a board of paper plates,
// the teacher's desk at the front and rows of desks facing it.

import { Iso } from '../iso.js';
import {
  FLOOR,
  rectPts,
  rotRect,
  bilinear,
  tint,
  edge,
  skirting,
  picture,
  shelfBoard,
  tubeLight,
  crease,
  tiles,
  legs,
} from '../pieces.js';

const DADO = 56; // cream above this line, green below

/* ------------------------------------------------------------------ */
/* Walls                                                                */
/* ------------------------------------------------------------------ */

function twoTone(sk, P) {
  tint(sk, P.cream, 0.45, 0, DADO);
  tint(sk, P.sage, 0.7, DADO, FLOOR);
  sk.line(0.8, DADO, 99.2, DADO, { w: 0.25, a: 0.7 });
}

/** One paper plate from the display: a cell, a little further along in dividing. */
function plate(sk, P, cx, cy, r, stage) {
  const rim = sk.ellipsePts(cx, cy, r, r, 18);
  sk.cover(rim);
  sk.washPoly(rim, P.paper, { a: 0.95, bleed: 0.04, layers: 1 });
  sk.ellipse(cx, cy, r, r, { w: 0.2, passes: 1 });
  sk.ellipse(cx, cy, r * 0.72, r * 0.72, { w: 0.1, passes: 1, a: 0.4 });
  const n = [1, 1, 2, 2, 4, 4, 8, 8][stage];
  const ring = stage < 2 ? 0 : stage % 2 ? 0.36 : 0.2;
  const size = r * (n === 1 ? 0.34 - (stage ? 0 : 0.1) : n === 2 ? 0.24 : n === 4 ? 0.18 : 0.12);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2 + 0.4;
    sk.washEllipse(cx + Math.cos(t) * r * ring, cy + Math.sin(t) * r * ring, size, size, P.red, { a: 0.9, layers: 1 });
  }
}

function bulletinBoard(sk, P, x, y, w, h) {
  const frame = rectPts(x, y, w, h);
  sk.cover(frame);
  sk.washPoly(frame, P.wood, { a: 0.8, bleed: 0.1 });
  const cork = rectPts(x + 1.4, y + 1.4, w - 2.8, h - 2.8);
  sk.cover(cork);
  sk.washPoly(cork, P.yellow, { a: 0.8, bleed: 0.1 });
  sk.rect(x, y, w, h, { w: 0.4 });
  sk.rect(x + 1.4, y + 1.4, w - 2.8, h - 2.8, { w: 0.2, passes: 1 });
  // a heading strip
  const head = rectPts(x + w * 0.25, y + 2.6, w * 0.4, 3);
  sk.cover(head);
  sk.washPoly(head, P.paper, { a: 0.95, layers: 1 });
  sk.poly(head, { w: 0.14, passes: 1 });
  sk.line(x + w * 0.29, y + 4.1, x + w * 0.61, y + 4.1, { w: 0.25, passes: 1 });
  // eight plates in two rows, with arrows from one to the next
  const step = w * 0.2;
  for (let i = 0; i < 8; i++) {
    const px = x + w * 0.12 + (i % 4) * step;
    const py = y + h * (i < 4 ? 0.44 : 0.77);
    plate(sk, P, px, py, 3.2, i);
    if (i % 4 < 3) {
      sk.line(px + 3.7, py, px + step - 3.9, py, { w: 0.14, passes: 1, a: 0.6 });
      sk.line(px + step - 4.6, py - 0.6, px + step - 3.9, py, { w: 0.12, passes: 1, a: 0.6 });
    }
  }
  // notes pinned down the right-hand side
  for (let i = 0; i < 3; i++) {
    const nx = x + w * 0.855;
    const ny = y + 6.5 + i * 7.4;
    const note = rectPts(nx, ny, 4.4, 5.6);
    sk.cover(note);
    sk.washPoly(note, [P.paper, P.cream, P.rose][i], { a: 0.92, layers: 1 });
    sk.poly(note, { w: 0.14, passes: 1 });
    for (const dy of [1.6, 2.8, 4]) sk.line(nx + 0.7, ny + dy, nx + 3.6, ny + dy, { w: 0.1, passes: 1, a: 0.6 });
  }
}

/** A window with its venetian blind down, daylight coming through in bars. */
function blindWindow(sk, P, x, y, w, h) {
  const frame = rectPts(x - 1.6, y - 1.6, w + 3.2, h + 3.2);
  sk.cover(frame);
  sk.washPoly(frame, P.cream, { a: 0.9, bleed: 0.06 });
  const pane = rectPts(x, y, w, h);
  sk.cover(pane);
  sk.washPoly(pane, P.star, { a: 0.9, bleed: 0.04 });
  for (let yy = y + 1.6; yy < y + h - 0.4; yy += 1.55) {
    sk.washRect(x + 0.2, yy - 0.55, w - 0.4, 0.6, P.cream, { a: 0.6, bleed: 0.02, layers: 1 });
    sk.line(x + 0.3, yy, x + w - 0.3, yy, { w: 0.14, a: 0.5, passes: 1, wob: 0.3 });
  }
  for (const k of [0.22, 0.78]) sk.line(x + w * k, y, x + w * k, y + h, { w: 0.12, a: 0.45, passes: 1 });
  // head rail, pull cord, sill
  sk.washRect(x, y, w, 1.5, P.cream, { a: 0.9, layers: 1 });
  sk.rect(x, y, w, 1.5, { w: 0.2, passes: 1 });
  sk.line(x + w - 2, y + 1.5, x + w - 2, y + h * 0.6, { w: 0.12, passes: 1 });
  sk.ellipse(x + w - 2, y + h * 0.6 + 0.6, 0.35, 0.6, { w: 0.14, passes: 1 });
  sk.rect(x - 1.6, y - 1.6, w + 3.2, h + 3.2, { w: 0.4 });
  sk.rect(x, y, w, h, { w: 0.25 });
  const sill = rectPts(x - 3, y + h + 1.6, w + 6, 2);
  sk.cover(sill);
  sk.washPoly(sill, P.cream, { a: 0.9, layers: 1 });
  sk.poly(sill, { w: 0.3 });
}

function jarShelf(sk, P, x, y, w) {
  shelfBoard(sk, x, y, w, P);
  for (const [dx, jw, jh, color] of [
    [1.5, 3, 5.4, P.sky],
    [5.4, 2.6, 4.2, P.green],
    [8.8, 3.2, 6, P.yellow],
    [12.8, 2.4, 3.8, P.rose],
  ]) {
    const body = rectPts(x + dx, y - jh, jw, jh);
    sk.cover(body);
    sk.washPoly(body, color, { a: 0.55, bleed: 0.05 });
    sk.poly(body, { w: 0.2, passes: 1 });
    sk.rect(x + dx + 0.3, y - jh - 0.7, jw - 0.6, 0.7, { w: 0.16, passes: 1 });
    sk.line(x + dx + 0.4, y - jh * 0.45, x + dx + jw - 0.4, y - jh * 0.45, { w: 0.1, passes: 1, a: 0.5 });
  }
}

/** A basket of trailing leaves and yellow flowers, hung from the ceiling. */
function hangingPlant(sk, P, x, y) {
  for (const dx of [-3, 0, 3]) sk.line(x, 0.8, x + dx, y + 8, { w: 0.12, passes: 1 });
  for (let i = 0; i < 7; i++) {
    const sx = x - 3.5 + i * 1.2;
    const len = sk.r(5, 14);
    const tip = [sx + sk.j(2.5), y + 9 + len];
    sk.path(
      [
        [sx, y + 8.5],
        [(sx + tip[0]) / 2 + sk.j(1), y + 8.5 + len * 0.5],
        tip,
      ],
      { w: 0.14, passes: 1, color: P.moss },
    );
    for (let k = 1; k <= 3; k++) {
      sk.washEllipse(sx + ((tip[0] - sx) * k) / 3.2 + sk.j(0.6), y + 8.5 + (len * k) / 3.2, 1, 0.6, P.leaf, { a: 0.8, layers: 1 });
    }
    sk.dot(tip[0], tip[1], 0.6, P.yellow, 1);
  }
  const pot = [
    [x - 4, y + 8],
    [x + 4, y + 8],
    [x + 2.8, y + 13],
    [x - 2.8, y + 13],
  ];
  sk.cover(pot);
  sk.washPoly(pot, P.wood, { a: 0.8, bleed: 0.06 });
  sk.hatchPoly(pot, { angle: 0.6, gap: 0.9, a: 0.3 });
  sk.poly(pot, { w: 0.25 });
}

/* ------------------------------------------------------------------ */
/* Pop-up cards                                                         */
/* ------------------------------------------------------------------ */

/** The lab counter along the wall: cupboards below, specimens and a microscope on top. */
function labCounter(sk, P) {
  const W = 1.7;
  const T = 0.72;
  const I = Iso.fit(sk, W, 0.36, 1.2);
  I.box(0.04, 0.02, 0, W - 0.08, 0.3, 0.06, P.umber);
  I.box(0, 0, 0.06, W, 0.36, T - 0.06, P.wood);
  for (let i = 0; i < 4; i++) {
    const x = 0.05 + i * 0.41;
    sk.poly([I.front(x, 0.68), I.front(x + 0.36, 0.68), I.front(x + 0.36, 0.58), I.front(x, 0.58)], { w: 0.18, passes: 1 });
    sk.poly([I.front(x, 0.54), I.front(x + 0.36, 0.54), I.front(x + 0.36, 0.1), I.front(x, 0.1)], { w: 0.18, passes: 1 });
    sk.line(...I.front(x + 0.18, 0.1), ...I.front(x + 0.18, 0.54), { w: 0.14, passes: 1, a: 0.7 });
    sk.ellipse(...I.front(x + 0.18, 0.63), 0.5, 0.5, { w: 0.18, passes: 1 });
  }
  I.box(-0.02, 0, T, W + 0.04, 0.38, 0.04, P.coal);
  const z = T + 0.04;
  // specimen jars
  I.cyl(0.14, 0.16, z, 0.06, 0.17, P.sky, { a: 0.5 });
  I.cyl(0.3, 0.2, z, 0.05, 0.12, P.green, { a: 0.5 });
  I.cyl(0.44, 0.15, z, 0.055, 0.2, P.yellow, { a: 0.5 });
  // a microscope
  I.box(0.66, 0.12, z, 0.18, 0.14, 0.03, P.coal);
  I.box(0.8, 0.17, z + 0.03, 0.035, 0.04, 0.24, P.coal);
  I.box(0.68, 0.14, z + 0.11, 0.12, 0.1, 0.015, P.ash);
  const tube = [I.p([0.82, 0.19, z + 0.27]), I.p([0.72, 0.19, z + 0.15])];
  sk.maskPath(tube, 2.4);
  sk.washPath(tube, P.coal, { w: 1.8, a: 1 });
  sk.path(tube, { w: 1.9, passes: 1, a: 0.9 });
  // textbooks
  I.box(1.0, 0.1, z, 0.3, 0.2, 0.05, P.rust);
  I.box(1.02, 0.11, z + 0.05, 0.28, 0.19, 0.045, P.blue);
  I.box(1.01, 0.1, z + 0.095, 0.26, 0.2, 0.04, P.mustard);
  // a globe
  I.cyl(1.5, 0.18, z, 0.07, 0.02, P.umber);
  I.box(1.49, 0.17, z + 0.02, 0.02, 0.02, 0.06, P.umber);
  const [gx, gy] = I.p([1.5, 0.18, z + 0.2]);
  const r = 0.13 * I.s;
  const ball = sk.ellipsePts(gx, gy, r, r, 22);
  sk.cover(ball);
  sk.maskPoly(ball);
  sk.washPoly(ball, P.sky, { a: 0.8, bleed: 0.06 });
  sk.washEllipse(gx - r * 0.3, gy - r * 0.2, r * 0.35, r * 0.45, P.moss, { a: 0.8, layers: 1 });
  sk.washEllipse(gx + r * 0.4, gy + r * 0.25, r * 0.28, r * 0.3, P.moss, { a: 0.8, layers: 1 });
  sk.path(ball, { closed: true, w: 0.25 });
  sk.ellipse(gx, gy, r, r * 0.3, { w: 0.12, passes: 1, a: 0.6 });
}

function teacherDesk(sk, P) {
  const I = Iso.fit(sk, 1.2, 0.6, 1.2);
  I.box(0.03, 0.04, 0, 0.32, 0.52, 0.7, P.wood);
  I.box(0.35, 0.5, 0.18, 0.5, 0.03, 0.52, P.wood); // the modesty panel
  I.box(0.85, 0.04, 0, 0.32, 0.52, 0.7, P.wood);
  for (const x of [0.06, 0.88]) {
    sk.poly(I.quad([[x, 0.56, 0.62], [x + 0.26, 0.56, 0.62], [x + 0.26, 0.56, 0.08], [x, 0.56, 0.08]]), { w: 0.16, passes: 1, a: 0.7 });
  }
  I.box(0, 0, 0.7, 1.2, 0.6, 0.05, P.wood);
  const z = 0.75;
  // blotter, and a sheet being marked
  I.face([[0.4, 0.14, z], [0.8, 0.14, z], [0.8, 0.46, z], [0.4, 0.46, z]], P.sage, { a: 0.8, w: 0.2 });
  const f = bilinear(
    I.face(
      rotRect(0.6, 0.3, 0.2, 0.26, 0.12).map(([x, y]) => [x, y, z]),
      P.paper,
      { a: 0.95, w: 0.16 },
    ),
  );
  for (const t of [0.25, 0.42, 0.59, 0.76]) sk.line(...f(0.15, t), ...f(0.85, t), { w: 0.1, passes: 1, a: 0.6 });
  // two books and an apple for the teacher
  I.box(0.06, 0.12, z, 0.26, 0.2, 0.05, P.rust);
  I.box(0.08, 0.13, z + 0.05, 0.24, 0.19, 0.045, P.green);
  const [ax, ay] = I.p([0.2, 0.22, z + 0.095]);
  const apple = sk.ellipsePts(ax, ay - 0.045 * I.s, 0.045 * I.s, 0.045 * I.s, 14);
  sk.cover(apple);
  sk.maskPoly(apple, 0.3);
  sk.washPoly(apple, P.red, { a: 0.95, bleed: 0.04 });
  sk.path(apple, { closed: true, w: 0.2, passes: 1 });
  sk.line(ax, ay - 0.09 * I.s, ax + 0.4, ay - 0.11 * I.s, { w: 0.2, passes: 1 });
  // a desk lamp, bent over the work
  I.cyl(1.04, 0.16, z, 0.07, 0.02, P.coal);
  const arm = [I.p([1.04, 0.16, z + 0.02]), I.p([1.06, 0.16, z + 0.3]), I.p([0.92, 0.2, z + 0.38])];
  sk.maskPath(arm, 1.4);
  sk.path(arm, { w: 0.5 });
  I.cyl(0.9, 0.22, z + 0.27, 0.1, 0.1, P.cream, { rTop: 0.04, a: 0.8 });
  // a mug of pencils
  I.cyl(1.04, 0.44, z, 0.04, 0.09, P.blue, { top: P.coal, topA: 0.8 });
  const [mx, my] = I.p([1.04, 0.44, z + 0.09]);
  for (const [dx, color] of [
    [-0.7, P.yellow],
    [0.1, P.red],
    [0.8, P.yellow],
  ]) {
    const pencil = [
      [mx + dx * 0.4, my],
      [mx + dx, my - 4.2],
    ];
    sk.maskPath(pencil, 0.9);
    sk.washPath(pencil, color, { w: 0.5, a: 1 });
    sk.line(...pencil[0], ...pencil[1], { w: 0.12, passes: 1 });
  }
}

/** The teacher's chair, facing out into the room. */
function teacherChair(sk, P) {
  const I = Iso.fit(sk, 0.5, 0.5, 0.95);
  legs(I, [[0.04, 0.04], [0.42, 0.04], [0.04, 0.42], [0.42, 0.42]], 0.42, P.umber, 0.04);
  I.box(0.02, 0.02, 0.42, 0.46, 0.46, 0.06, P.mustard);
  I.box(0.04, 0.02, 0.48, 0.05, 0.05, 0.42, P.umber);
  I.box(0.41, 0.02, 0.48, 0.05, 0.05, 0.42, P.umber);
  I.box(0.02, 0.01, 0.72, 0.46, 0.06, 0.18, P.mustard);
}

/** A chair with a writing arm, seen from behind: it faces the spine end of its wall. */
function studentDesk(sk, P) {
  const I = Iso.fit(sk, 0.75, 0.5, 0.92);
  const tube = (x, y, z0, z1) => I.box(x, y, z0, 0.03, 0.03, z1 - z0, P.sage, { hatch: false });
  tube(0.08, 0.05, 0, 0.66);
  tube(0.64, 0.05, 0, 0.44);
  I.box(0.34, 0.07, 0.2, 0.3, 0.36, 0.015, P.sage); // the book rack under the seat
  tube(0.08, 0.42, 0, 0.66);
  tube(0.64, 0.42, 0, 0.44);
  I.box(0.3, 0.04, 0.44, 0.4, 0.42, 0.04, P.wood); // seat
  I.box(0, 0.02, 0.66, 0.42, 0.46, 0.04, P.wood); // writing arm
  I.face(
    rotRect(0.2, 0.25, 0.2, 0.26, 0.2).map(([x, y]) => [x, y, 0.7]),
    P.paper,
    { a: 0.95, w: 0.18 },
  );
  I.box(0.66, 0.04, 0.5, 0.035, 0.42, 0.36, P.wood); // back rest
}

/** A tall glass-fronted cabinet of things worth looking at. */
function displayCabinet(sk, P) {
  const W = 0.85;
  const T = 1.85;
  const I = Iso.fit(sk, W, 0.3, 2.0);
  I.box(0, 0, 0, W, 0.3, T, P.wood);
  // the glazed upper half
  const zb = 0.64;
  const zt = T - 0.08;
  const glass = [I.front(0.06, zt), I.front(W - 0.06, zt), I.front(W - 0.06, zb), I.front(0.06, zb)];
  sk.cover(glass);
  sk.washPoly(glass, P.sky, { a: 0.35, bleed: 0.05 });
  const [bx, by] = I.front(0.06, zb);
  const w = (W - 0.12) * I.s;
  const h = (zt - zb) * I.s;
  const item = (pts, color, a = 0.9) => {
    sk.cover(pts);
    sk.washPoly(pts, color, { a, bleed: 0.05, layers: 2 });
    sk.poly(pts, { w: 0.18, passes: 1 });
  };
  const shelf = (k) => by - h * k;
  // bottom shelf: a globe and a row of books
  const gr = h * 0.13;
  item(sk.ellipsePts(bx + w * 0.2, shelf(0) - gr - 0.6, gr, gr, 16), P.sky);
  sk.washEllipse(bx + w * 0.17, shelf(0) - gr - 1, gr * 0.4, gr * 0.5, P.moss, { a: 0.8, layers: 1 });
  for (let i = 0; i < 5; i++) item(rectPts(bx + w * (0.5 + i * 0.085), shelf(0) - h * 0.24, w * 0.07, h * 0.24), [P.rust, P.green, P.mustard, P.blue, P.rust][i]);
  // middle shelf: flasks
  for (const [k, color] of [
    [0.16, P.green],
    [0.4, P.rose],
    [0.66, P.yellow],
  ]) {
    const fx = bx + w * k;
    const fy = shelf(0.36);
    const flask = [
      [fx - 2.2, fy],
      [fx + 2.2, fy],
      [fx + 0.6, fy - 4],
      [fx + 0.6, fy - 6],
      [fx - 0.6, fy - 6],
      [fx - 0.6, fy - 4],
    ];
    item(flask, color, 0.6);
  }
  // top shelf: a model of the planets
  for (const [k, r, color] of [
    [0.2, 1.8, P.orange],
    [0.42, 1.1, P.blue],
    [0.6, 2.3, P.yellow],
    [0.8, 0.9, P.red],
  ]) {
    item(sk.ellipsePts(bx + w * k, shelf(0.72) - r - 0.4, r, r, 14), color);
  }
  for (const k of [0.36, 0.72]) sk.line(bx, shelf(k), bx + w, shelf(k), { w: 0.3 });
  sk.line(bx + w / 2, by, bx + w / 2, by - h, { w: 0.3 });
  sk.poly(glass, { w: 0.3 });
  // cupboard doors below
  for (const x of [0.06, W / 2 + 0.01]) {
    sk.poly([I.front(x, 0.56), I.front(x + W / 2 - 0.07, 0.56), I.front(x + W / 2 - 0.07, 0.08), I.front(x, 0.08)], { w: 0.2, passes: 1 });
  }
  for (const x of [W / 2 - 0.05, W / 2 + 0.05]) sk.ellipse(...I.front(x, 0.34), 0.5, 0.5, { w: 0.18, passes: 1 });
  // rolled-up charts on top
  I.box(0.1, 0.08, T, 0.62, 0.07, 0.07, P.cream);
  I.box(0.16, 0.16, T, 0.5, 0.07, 0.07, P.cream);
}

function wasteBin(sk, P) {
  const I = Iso.fit(sk, 0.34, 0.34, 0.4);
  I.cyl(0.17, 0.17, 0, 0.12, 0.34, P.coal, { rTop: 0.15, top: P.coal, topA: 0.9, a: 0.85 });
}

/* ------------------------------------------------------------------ */
/* The room                                                             */
/* ------------------------------------------------------------------ */

export const classroom = {
  title: 'the science classroom',
  mood: 'desks in rows, paper plates on the board, the bell about to ring',
  right(sk, P) {
    twoTone(sk, P);
    tubeLight(sk, P, 22, 5, 56);
    bulletinBoard(sk, P, 28, 16, 46, 30);
    jarShelf(sk, P, 5, 34, 18);
    picture(sk, 80, 20, 14, 17, P, P.orange, (x, y, w, h) => {
      // an erupting volcano
      const cone = [
        [x + w * 0.08, y + h],
        [x + w * 0.4, y + h * 0.42],
        [x + w * 0.6, y + h * 0.42],
        [x + w * 0.92, y + h],
      ];
      sk.washPoly(cone, P.umber, { a: 0.85, bleed: 0.1, layers: 1 });
      sk.poly(cone, { w: 0.18, passes: 1, closed: false });
      sk.washEllipse(x + w * 0.5, y + h * 0.3, w * 0.2, h * 0.14, P.red, { a: 0.85, layers: 1 });
    });
    skirting(sk, P.umber);
    edge(sk);
  },
  left(sk, P) {
    twoTone(sk, P);
    blindWindow(sk, P, 10, 12, 28, 40);
    blindWindow(sk, P, 46, 12, 28, 40);
    hangingPlant(sk, P, 42, 0);
    picture(sk, 82, 15, 12, 25, P, P.cream, (x, y, w, h) => {
      // an anatomy chart
      const cx = x + w / 2;
      sk.ellipse(cx, y + h * 0.13, w * 0.16, h * 0.07, { w: 0.18, passes: 1 });
      sk.line(cx, y + h * 0.2, cx, y + h * 0.58, { w: 0.2, passes: 1 });
      for (let i = 0; i < 4; i++) {
        const ry = y + h * (0.27 + i * 0.06);
        sk.path(
          [
            [cx - w * 0.22, ry + 1],
            [cx, ry],
            [cx + w * 0.22, ry + 1],
          ],
          { w: 0.12, passes: 1 },
        );
      }
      sk.line(cx - w * 0.2, y + h * 0.6, cx + w * 0.2, y + h * 0.6, { w: 0.2, passes: 1 });
      for (const s of [-1, 1]) {
        sk.line(cx + s * w * 0.16, y + h * 0.6, cx + s * w * 0.2, y + h * 0.93, { w: 0.16, passes: 1 });
        sk.line(cx + s * w * 0.24, y + h * 0.25, cx + s * w * 0.34, y + h * 0.56, { w: 0.14, passes: 1 });
      }
    });
    skirting(sk, P.umber);
    edge(sk);
  },
  floor(sk, P) {
    tiles(sk, 8, P.cream, P.paper, 0.4);
    // speckled lino
    for (let i = 0; i < 260; i++) {
      const x = sk.r(1, 99);
      const y = sk.r(1, 99);
      sk.line(x, y, x + 0.25, y + 0.1, { w: 0.12, a: 0.3, passes: 1, wob: 0 });
    }
    // daylight through the blinds, falling across the floor in bars
    for (const y0 of [12, 48]) {
      for (let k = 0; k < 5; k++) {
        const y = y0 + k * 5.6;
        sk.washPoly(
          [
            [1, y],
            [1, y + 3.2],
            [40, y + 15],
            [40, y + 11.8],
          ],
          P.star,
          { a: 0.45, bleed: 0.3, layers: 1 },
        );
      }
    }
    crease(sk);
  },
  items: [
    { draw: labCounter, wall: 'right', u: 0.46, v: 0.05, k: 0.25 },
    { draw: teacherChair, wall: 'right', u: 0.62, v: 0.165, k: 0.24, small: true },
    { draw: teacherDesk, wall: 'right', u: 0.64, v: 0.33, k: 0.26 },
    { draw: wasteBin, wall: 'right', u: 0.85, v: 0.5, k: 0.26, small: true },
    { draw: displayCabinet, wall: 'left', u: 0.05, v: 0.2, k: 0.26 },
    {
      draw: studentDesk,
      wall: 'left',
      k: 0.25,
      at: [
        [0.16, 0.44],
        [0.16, 0.7],
        [0.38, 0.46],
        [0.38, 0.72],
      ],
    },
  ],
  glows: [
    { wall: 'left', x: 24, y: 32, w: 46, h: 62, color: 'star', strength: 0.45 },
    { wall: 'left', x: 60, y: 32, w: 46, h: 62, color: 'star', strength: 0.45 },
    { wall: 'right', x: 50, y: 6.5, w: 70, h: 20, color: 'glowCool', flicker: 'tube', strength: 0.6 },
  ],
};
