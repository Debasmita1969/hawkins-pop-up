// The rainbow room: grey panels, one bright stripe round the walls, a rainbow on the floor
// and a pair of steel doors that stay shut.

import { Iso } from '../iso.js';
import { FLOOR, rectPts, rotRect, roundRect, bilinear, tint, edge, skirting, crease, legs, speckle } from '../pieces.js';

const BAND = [22, 60]; // top and bottom of the stripe on the walls
const rainbow = (P) => [P.maroon, P.orange, P.yellow, P.green, P.blue, P.purple];

/* ------------------------------------------------------------------ */
/* Walls                                                                */
/* ------------------------------------------------------------------ */

function wallPanels(sk, P) {
  tint(sk, P.fog, 0.45);
  for (let x = 12.5; x < 100; x += 12.5) sk.line(x, 0.8, x, FLOOR, { w: 0.14, a: 0.4, passes: 1 });
  for (const y of [10, 78]) sk.line(0.8, y, 99.2, y, { w: 0.14, a: 0.4, passes: 1 });
}

function stripes(sk, P, x0, x1) {
  const colors = rainbow(P);
  const h = (BAND[1] - BAND[0]) / colors.length;
  colors.forEach((color, i) => {
    const y = BAND[0] + i * h;
    const band = rectPts(x0, y, x1 - x0, h);
    sk.cover(band);
    sk.washPoly(band, color, { a: 0.88, bleed: 0.06, layers: 2 });
    if (i) sk.line(x0, y, x1, y, { w: 0.12, a: 0.3, passes: 1 });
  });
  sk.line(x0, BAND[0], x1, BAND[0], { w: 0.22, a: 0.7 });
  sk.line(x0, BAND[1], x1, BAND[1], { w: 0.22, a: 0.7 });
}

/** The double doors in their white-tiled surround, a vent above. */
function labDoors(sk, P) {
  const sx = 35;
  const sw = 30;
  const sy = 24;
  const surround = rectPts(sx, sy, sw, FLOOR - sy);
  sk.cover(surround);
  sk.washPoly(surround, P.paper, { a: 0.95, bleed: 0.04, layers: 1 });
  for (let x = sx + 3.75; x < sx + sw - 0.1; x += 3.75) sk.line(x, sy, x, FLOOR, { w: 0.11, a: 0.4, passes: 1 });
  for (let y = sy + 3.75; y < FLOOR; y += 3.75) sk.line(sx, y, sx + sw, y, { w: 0.11, a: 0.4, passes: 1 });
  sk.rect(sx, sy, sw, FLOOR - sy, { w: 0.35 });

  const dx = 40;
  const dw = 20;
  const dy = 36;
  const doors = rectPts(dx, dy, dw, FLOOR - dy);
  sk.cover(doors);
  sk.washPoly(doors, P.ash, { a: 0.7, bleed: 0.08 });
  sk.hatchPoly(rectPts(dx, dy, dw, 4), { a: 0.2, gap: 1.2 });
  sk.rect(dx, dy, dw, FLOOR - dy, { w: 0.4 });
  sk.line(dx + dw / 2, dy, dx + dw / 2, FLOOR, { w: 0.35 });
  for (const px of [dx + dw / 2 - 3.8, dx + dw / 2 + 0.8]) {
    const plate = rectPts(px, 60, 3, 8.5);
    sk.cover(plate);
    sk.washPoly(plate, P.coal, { a: 0.55, bleed: 0.04 });
    sk.poly(plate, { w: 0.2, passes: 1 });
    sk.line(px + 1.5, 62, px + 1.5, 66.5, { w: 0.4 });
  }
  for (const bx of [dx + dw / 2 - 1.2, dx + dw / 2 + 1.2]) sk.line(bx, FLOOR - 4, bx, FLOOR - 0.6, { w: 0.25, passes: 1 });

  // the vent
  const vx = 47;
  const vy = 26.5;
  const vent = rectPts(vx, vy, 6, 6);
  sk.cover(vent);
  sk.washPoly(vent, P.fog, { a: 0.6, bleed: 0.04, layers: 1 });
  sk.rect(vx, vy, 6, 6, { w: 0.25 });
  for (const r of [2.3, 1.6, 0.9]) sk.ellipse(vx + 3, vy + 3, r, r, { w: 0.13, passes: 1 });
}

/** A camera watching from up near the ceiling. `dir` is 1 to look right, -1 to look left. */
function camera(sk, P, x, y, dir) {
  sk.line(x, y - 4, x, y, { w: 0.3, passes: 1 });
  sk.line(x - 1.2, y - 4, x + 1.2, y - 4, { w: 0.3, passes: 1 });
  const body = [
    [x - 1 * dir, y - 0.4],
    [x + 4.6 * dir, y + 0.8],
    [x + 4.2 * dir, y + 3.1],
    [x - 1.4 * dir, y + 1.9],
  ];
  sk.cover(body);
  sk.washPoly(body, P.coal, { a: 0.75, bleed: 0.04 });
  sk.poly(body, { w: 0.22, passes: 1 });
  sk.dot(x + 3.6 * dir, y + 1.9, 0.4, P.red, 1);
}

/** A set of nested, round-cornered panels in the rainbow's colours. */
function nestedPanel(sk, P, x, y, w, h) {
  [...rainbow(P)].reverse().forEach((color, i) => {
    const d = i * 1.45;
    const pts = roundRect(x + d, y + d, w - 2 * d, h - 2 * d, Math.max(0.6, 3 - i * 0.45));
    sk.cover(pts);
    sk.washPoly(pts, color, { a: 0.88, bleed: 0.05, layers: 2 });
    sk.path(pts, { closed: true, w: 0.14, a: 0.5, passes: 1, jit: 0.03 });
  });
}

/* ------------------------------------------------------------------ */
/* Floor                                                                */
/* ------------------------------------------------------------------ */

/** The rainbow on the floor: a horseshoe opening towards the doors. */
function horseshoe(sk, P) {
  const cx = 54;
  const cy = 58;
  const foot = 80;
  const R = 28;
  const band = 3;
  rainbow(P).forEach((color, i) => {
    const r1 = R - i * band;
    const r0 = r1 - band;
    const pts = [
      [cx - r1, foot],
      ...sk.ellipsePts(cx, cy, r1, r1, 28, Math.PI, 2 * Math.PI),
      [cx + r1, foot],
      [cx + r0, foot],
      ...sk.ellipsePts(cx, cy, r0, r0, 28, 2 * Math.PI, Math.PI),
      [cx - r0, foot],
    ];
    sk.cover(pts);
    sk.washPoly(pts, color, { a: 0.82, bleed: 0.1, layers: 2 });
    sk.path(pts, { closed: true, w: 0.16, a: 0.45, passes: 1, jit: 0.04 });
  });
}

/* ------------------------------------------------------------------ */
/* Pop-up cards                                                         */
/* ------------------------------------------------------------------ */

/** A block upholstered in grey carpet. */
function carpetBox(I, P, x, y, z, w, d, h) {
  I.box(x, y, z, w, d, h, P.ash);
  const X = x + w;
  const Y = y + d;
  const Z = z + h;
  speckle(I.sk, I.quad([[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]]), Math.round(w * h * 420));
  speckle(I.sk, I.quad([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]]), Math.round(w * d * 420));
}

function stepBlocks(sk, P) {
  const I = Iso.fit(sk, 1.5, 0.9, 0.6);
  carpetBox(I, P, 0, 0, 0, 1.5, 0.9, 0.26);
  carpetBox(I, P, 0, 0, 0.26, 0.85, 0.55, 0.3);
  I.box(1.02, 0.34, 0.26, 0.3, 0.2, 0.1, P.yellow); // a case someone left out
}

function bench(sk, P) {
  const I = Iso.fit(sk, 0.8, 0.42, 0.62);
  carpetBox(I, P, 0, 0, 0, 0.8, 0.42, 0.26);
  carpetBox(I, P, 0, 0, 0.26, 0.8, 0.1, 0.32);
}

function toyShelf(sk, P) {
  const W = 1.0;
  const T = 0.8;
  const I = Iso.fit(sk, W, 0.32, 1.0);
  I.box(0, 0, 0, W, 0.32, T, P.olive);
  const item = (pts, color) => {
    sk.cover(pts);
    sk.washPoly(pts, color, { a: 0.9, bleed: 0.05, layers: 2 });
    sk.poly(pts, { w: 0.18, passes: 1 });
  };
  const toys = [
    (x, y, w, h) => {
      item(rectPts(x + w * 0.08, y - h * 0.42, w * 0.3, h * 0.4), P.red);
      item(rectPts(x + w * 0.42, y - h * 0.3, w * 0.24, h * 0.28), P.blue);
      item(sk.ellipsePts(x + w * 0.82, y - h * 0.2, h * 0.19, h * 0.19, 14), P.yellow);
    },
    (x, y, w, h) => {
      for (let i = 0; i < 4; i++) item(rectPts(x + w * 0.1, y - h * (0.14 + i * 0.13), w * 0.5, h * 0.11), P.cream); // trays
      item(rectPts(x + w * 0.68, y - h * 0.5, w * 0.2, h * 0.48), P.green);
    },
    (x, y, w, h) => {
      // a stack of rings
      for (let i = 0; i < 4; i++) item(sk.ellipsePts(x + w * 0.26, y - h * (0.1 + i * 0.14), w * (0.2 - i * 0.035), h * 0.08, 14), rainbow(P)[i + 1]);
      item(rectPts(x + w * 0.56, y - h * 0.34, w * 0.34, h * 0.32), P.orange);
    },
    (x, y, w, h) => {
      item(rectPts(x + w * 0.08, y - h * 0.6, w * 0.36, h * 0.58), P.yellow); // a case
      sk.line(x + w * 0.2, y - h * 0.6, x + w * 0.32, y - h * 0.6, { w: 0.4 });
      item(rectPts(x + w * 0.54, y - h * 0.26, w * 0.16, h * 0.24), P.purple);
      item(rectPts(x + w * 0.72, y - h * 0.4, w * 0.16, h * 0.38), P.maroon);
    },
  ];
  const cubbies = [
    [0.05, 0.06],
    [0.525, 0.06],
    [0.05, 0.43],
    [0.525, 0.43],
  ];
  cubbies.forEach(([cx, cz], i) => {
    const hole = [I.front(cx, cz + 0.32), I.front(cx + 0.425, cz + 0.32), I.front(cx + 0.425, cz), I.front(cx, cz)];
    sk.cover(hole);
    sk.washPoly(hole, P.paper, { a: 0.95, bleed: 0.04, layers: 1 });
    sk.hatchPoly([hole[0], hole[1], I.front(cx + 0.425, cz + 0.26), I.front(cx, cz + 0.26)], { a: 0.22, gap: 1.1 });
    const [bx, by] = I.front(cx, cz);
    toys[i](bx, by, 0.425 * I.s, 0.32 * I.s);
    sk.poly(hole, { w: 0.2, passes: 1 });
  });
  // on top: a yellow case and a pair of trays
  I.box(0.1, 0.06, T, 0.34, 0.2, 0.1, P.yellow);
  I.box(0.58, 0.06, T, 0.3, 0.2, 0.04, P.cream);
  I.box(0.6, 0.07, T + 0.04, 0.3, 0.2, 0.04, P.cream);
}

/** The round table with a white chair either side, a drawing left half finished. */
function tableSet(sk, P) {
  const I = Iso.fit(sk, 1.5, 0.7, 0.9);
  // a white chair on chrome legs; its back is at the far end or the near end
  const chair = (x, backNear) => {
    legs(I, [[x + 0.04, 0.17], [x + 0.33, 0.17], [x + 0.04, 0.5], [x + 0.33, 0.5]], 0.42, P.ash, 0.03);
    I.box(x + 0.02, 0.15, 0.42, 0.36, 0.4, 0.04, P.fog);
    I.box(backNear ? x + 0.35 : x + 0.02, 0.15, 0.46, 0.03, 0.4, 0.4, P.fog);
  };
  chair(0, false);
  legs(I, [[0.56, 0.16], [0.91, 0.16], [0.56, 0.51], [0.91, 0.51]], 0.68, P.ash, 0.03);
  I.cyl(0.75, 0.35, 0.68, 0.34, 0.04, P.sage, { top: P.sage, topA: 0.75 });
  const z = 0.72;
  const f = bilinear(
    I.face(
      rotRect(0.73, 0.38, 0.3, 0.22, 0.3).map(([x, y]) => [x, y, z]),
      P.paper,
      { a: 0.95, w: 0.18 },
    ),
  );
  sk.washPath([f(0.15, 0.7), f(0.35, 0.3), f(0.6, 0.6), f(0.85, 0.25)], P.red, { w: 0.5, a: 1 });
  for (const [x, y, ang, color] of [
    [0.95, 0.3, 0.5, P.blue],
    [0.96, 0.4, -0.2, P.green],
    [0.55, 0.26, 1.2, P.orange],
  ]) {
    const a = I.p([x - Math.cos(ang) * 0.05, y - Math.sin(ang) * 0.05, z]);
    const b = I.p([x + Math.cos(ang) * 0.05, y + Math.sin(ang) * 0.05, z]);
    sk.washPath([a, b], color, { w: 0.7, a: 1 });
    sk.line(...a, ...b, { w: 0.1, passes: 1, a: 0.6 });
  }
  chair(1.1, true);
}

/** A shelf unit holding yellow carry cases. */
function caseShelf(sk, P) {
  const W = 0.8;
  const T = 0.95;
  const I = Iso.fit(sk, W, 0.4, 1.0);
  I.box(0, 0, 0, W, 0.4, T, P.ash);
  speckle(sk, I.quad([[W, 0.4, T], [W, 0, T], [W, 0, 0], [W, 0.4, 0]]), 120);
  for (let r = 0; r < 3; r++) {
    const zb = 0.06 + r * 0.3;
    const hole = [I.front(0.07, zb + 0.24), I.front(W - 0.07, zb + 0.24), I.front(W - 0.07, zb), I.front(0.07, zb)];
    sk.cover(hole);
    sk.washPoly(hole, P.paper, { a: 0.95, bleed: 0.04, layers: 1 });
    const [bx, by] = I.front(0.07, zb);
    const w = (W - 0.14) * I.s;
    const h = 0.24 * I.s;
    const x = bx + w * (r === 1 ? 0.34 : 0.1);
    const box = rectPts(x, by - h * 0.62, w * 0.56, h * 0.6);
    sk.cover(box);
    sk.washPoly(box, P.yellow, { a: 0.92, bleed: 0.05, layers: 2 });
    sk.poly(box, { w: 0.2, passes: 1 });
    sk.line(x + w * 0.2, by - h * 0.62, x + w * 0.36, by - h * 0.62, { w: 0.4 });
    sk.poly(hole, { w: 0.2, passes: 1 });
  }
}

/** Wooden building blocks, stacked into a little house. */
function blockTower(sk, P) {
  const I = Iso.fit(sk, 0.5, 0.4, 0.62);
  I.box(0.02, 0.1, 0, 0.12, 0.12, 0.24, P.wood);
  I.box(0.32, 0.1, 0, 0.12, 0.12, 0.24, P.wood);
  I.box(0, 0.08, 0.24, 0.46, 0.16, 0.08, P.wood);
  I.box(0.16, 0.1, 0.32, 0.14, 0.12, 0.14, P.green);
  I.face([[0.3, 0.22, 0.46], [0.3, 0.1, 0.46], [0.23, 0.1, 0.56], [0.23, 0.22, 0.56]], P.red, { a: 0.8 });
  I.face([[0.16, 0.22, 0.46], [0.3, 0.22, 0.46], [0.23, 0.22, 0.56]], P.red, { a: 0.9 });
}

/* ------------------------------------------------------------------ */
/* The room                                                             */
/* ------------------------------------------------------------------ */

export const rainbowRoom = {
  title: 'the rainbow room',
  mood: 'soft blocks, bright stripes and a door that stays shut',
  right(sk, P) {
    wallPanels(sk, P);
    stripes(sk, P, 0.8, 99.2);
    labDoors(sk, P);
    camera(sk, P, 8, 14, 1);
    skirting(sk, P.ash);
    edge(sk);
  },
  left(sk, P) {
    wallPanels(sk, P);
    stripes(sk, P, 28, 99.2);
    sk.line(28, BAND[0], 28, BAND[1], { w: 0.22, a: 0.7 });
    nestedPanel(sk, P, 4, 17, 20, 48);
    camera(sk, P, 92, 14, -1);
    skirting(sk, P.ash);
    edge(sk);
  },
  floor(sk, P) {
    sk.washRect(0, 0, 100, 100, P.fog, { a: 0.28, bleed: 0.2, layers: 2 });
    for (let i = 10; i < 100; i += 10) {
      sk.line(i, 0.8, i, 99.2, { w: 0.13, a: 0.3, passes: 1 });
      sk.line(0.8, i, 99.2, i, { w: 0.13, a: 0.3, passes: 1 });
    }
    horseshoe(sk, P);
    // floor cushions, by the bench
    for (const [u, v, ang] of [
      [0.91, 0.27, 0.2],
      [0.92, 0.46, -0.3],
    ]) {
      const pad = rotRect(u * 100, 100 - v * 100, 8.5, 8.5, ang);
      sk.cover(pad);
      sk.washPoly(pad, P.ash, { a: 0.9, bleed: 0.1 });
      sk.poly(pad, { w: 0.28 });
      sk.poly(rotRect(u * 100, 100 - v * 100, 6.6, 6.6, ang), { w: 0.12, a: 0.5, passes: 1 });
    }
    crease(sk);
  },
  items: [
    { draw: toyShelf, wall: 'right', u: 0.18, v: 0.06, k: 0.25 },
    { draw: bench, wall: 'right', u: 0.78, v: 0.07, k: 0.25 },
    { draw: blockTower, wall: 'right', u: 0.84, v: 0.62, k: 0.22, small: true },
    { draw: stepBlocks, wall: 'left', u: 0.125, v: 0.3, k: 0.23 },
    { draw: tableSet, wall: 'left', u: 0.3, v: 0.63, k: 0.25 },
    { draw: caseShelf, wall: 'left', u: 0.09, v: 0.79, k: 0.25 },
  ],
};
