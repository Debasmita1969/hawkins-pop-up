// The Byers' living room: the alphabet wall, the crocheted couch, crayon drawings taped everywhere.

import { Iso } from '../iso.js';
import {
  FLOOR,
  rectPts,
  rotRect,
  bilinear,
  resample,
  coil,
  tint,
  edge,
  skirting,
  wainscot,
  roseWallpaper,
  books,
  crease,
  planks,
  legs,
  zigzag,
  plaidOn,
} from '../pieces.js';

const RAIL = 63; // where the wallpaper stops and the wood panelling starts

/* ------------------------------------------------------------------ */
/* The alphabet wall                                                    */
/* ------------------------------------------------------------------ */

/** Where every painted letter and its bulb sit on the right wall, in 0..100 units. */
export const ALPHABET = (() => {
  const rows = [
    ['ABCDEFGH', 16, 76, 20],
    ['IJKLMNOPQ', 10, 79, 33],
    ['RSTUVWXYZ', 12, 80, 46],
  ];
  const out = [];
  rows.forEach(([letters, x0, x1, y0], row) => {
    const n = letters.length;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const x = x0 + (x1 - x0) * t;
      const y = y0 - t * 1.6; // each row climbs a little, as if painted in a hurry
      out.push({ ch: letters[i], row, x, y, bx: x, by: y - 6.4 });
    }
  });
  return out;
})();

function paintedLetters(sk) {
  for (const l of ALPHABET) {
    const rot = sk.j(0.12);
    sk.text(l.ch, l.x, l.y, 7.6, { weight: 700, a: 0.9, rot });
    sk.text(l.ch, l.x + 0.12, l.y + 0.1, 7.6, { weight: 700, a: 0.45, rot });
  }
}

/** One string of lights, looping back and forth above the three rows. */
function lightString(sk) {
  const row = (r) => ALPHABET.filter((l) => l.row === r);
  const along = (letters) => {
    const pts = [];
    letters.forEach((l, i) => {
      if (i) {
        const p = letters[i - 1];
        pts.push([(p.bx + l.bx) / 2, (p.by + l.by) / 2 - 1.7 + sk.j(0.3)]);
      }
      pts.push([l.bx, l.by - 1]);
    });
    return pts;
  };
  const wire = [
    [1, 6.5],
    [7, 10.5],
    ...along(row(0)),
    [82, 11],
    [86.5, 15],
    [86, 21],
    [83, 24.5],
    ...along(row(1).reverse()),
    [6.5, 25.5],
    [3.5, 29],
    [4, 36],
    [7.5, 39],
    ...along(row(2)),
    [84, 37.5],
    [88, 41],
    [89.5, 50],
    [88.5, 61],
  ];
  sk.path(wire, { w: 0.3, a: 0.9, jit: 0.08 });
  for (const l of ALPHABET) {
    sk.line(l.bx, l.by - 1, l.bx, l.by - 0.2, { w: 0.5, passes: 1 });
    sk.ellipse(l.bx, l.by + 0.3, 0.55, 0.8, { w: 0.14, passes: 1, a: 0.7 });
  }
}

/** Drawings taped edge to edge: sheets of paper with one blue crayon tunnel running across them. */
function crayonTrail(sk, P, pts, band = 3) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    const sheet = rotRect(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      Math.hypot(x2 - x1, y2 - y1) + 3,
      9,
      Math.atan2(y2 - y1, x2 - x1) + sk.j(0.1),
    );
    sk.cover(sheet);
    sk.washPoly(sheet, P.paper, { a: 0.95, bleed: 0.06, layers: 2 });
    sk.poly(sheet, { w: 0.16, passes: 1, a: 0.65 });
  }
  const path = resample(pts, 1.2).map(([x, y]) => [x + sk.j(0.25), y + sk.j(0.25)]);
  sk.washPath(path, P.blue, { w: band, a: 0.85 });
  sk.washPath(path, P.blue, { w: band * 0.45, a: 0.7 });
  // black crayon scribbled along both banks
  path.forEach(([x, y], i) => {
    const a = path[Math.max(0, i - 1)];
    const b = path[Math.min(path.length - 1, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (const side of [-1, 1]) {
      const r0 = (band / 2) * side;
      const r1 = (band / 2 + sk.r(0.8, 2)) * side;
      sk.line(x + nx * r0, y + ny * r0, x + nx * r1 + sk.j(0.5), y + ny * r1 + sk.j(0.5), {
        w: 0.14,
        a: 0.75,
        passes: 1,
        wob: 0.3,
      });
    }
  });
}

function wallPhone(sk, P, x, y) {
  const body = rectPts(x, y, 6.4, 10.5);
  sk.cover(body);
  sk.washPoly(body, P.mustard, { a: 0.85, bleed: 0.1 });
  sk.rect(x, y, 6.4, 10.5, { w: 0.3 });
  const dial = sk.ellipsePts(x + 3.2, y + 6.4, 2.1, 2.1, 20);
  sk.cover(dial);
  sk.washPoly(dial, P.cream, { a: 0.85, bleed: 0.05 });
  sk.ellipse(x + 3.2, y + 6.4, 2.1, 2.1, { w: 0.22 });
  sk.ellipse(x + 3.2, y + 6.4, 0.8, 0.8, { w: 0.14, passes: 1 });
  for (let i = 0; i < 9; i++) {
    const t = -2.4 + i * 0.6;
    sk.ellipse(x + 3.2 + Math.cos(t) * 1.45, y + 6.4 + Math.sin(t) * 1.45, 0.2, 0.2, { w: 0.1, passes: 1, a: 0.7 });
  }
  // the handset, resting across the top
  const hand = rectPts(x - 1.2, y - 2.4, 8.8, 2);
  sk.cover(hand);
  sk.washPoly(hand, P.mustard, { a: 0.9, bleed: 0.08 });
  sk.rect(x - 1.2, y - 2.4, 8.8, 2, { w: 0.28 });
  for (const ex of [x - 1.2, x + 5.4]) {
    const cup = rectPts(ex, y - 0.6, 2.2, 1.5);
    sk.cover(cup);
    sk.washPoly(cup, P.mustard, { a: 0.9, bleed: 0.05 });
    sk.rect(ex, y - 0.6, 2.2, 1.5, { w: 0.22, passes: 1 });
  }
  // a very long curly cord
  const cord = coil(
    [
      [x - 0.2, y + 0.9],
      [x - 2.2, y + 16],
      [x - 2.8, y + 34],
      [x - 4.6, y + 37.5],
      [x - 6.5, y + 34],
      [x - 6.8, y + 27],
    ],
    0.65,
    1.3,
  );
  sk.path(cord, { w: 0.2, jit: 0.03, passes: 1 });
}

/* ---------- the wardrobe of 1983 clothes ---------- */

function garment(sk, cx, top, w, len, color, { trim, stripes } = {}) {
  sk.line(cx, top - 2.2, cx, top, { w: 0.2, passes: 1 });
  const h = w / 2;
  const pts = [
    [cx - h * 0.3, top],
    [cx + h * 0.3, top],
    [cx + h, top + 1.6],
    [cx + h + 1.3, top + 6],
    [cx + h - 0.2, top + 6.8],
    [cx + h - 0.5, top + len],
    [cx - h + 0.5, top + len],
    [cx - h + 0.2, top + 6.8],
    [cx - h - 1.3, top + 6],
    [cx - h, top + 1.6],
  ];
  sk.cover(pts);
  sk.washPoly(pts, color, { a: 0.85, bleed: 0.12 });
  sk.poly(pts, { w: 0.22, passes: 1 });
  if (trim) {
    sk.washPath(
      [
        [cx - h * 0.3, top + 0.3],
        [cx, top + 1.3],
        [cx + h * 0.3, top + 0.3],
      ],
      trim,
      { w: 0.7, a: 0.95 },
    );
    for (const s of [-1, 1]) {
      sk.washPath(
        [
          [cx + s * (h + 1.1), top + 5.6],
          [cx + s * (h - 0.1), top + 6.5],
        ],
        trim,
        { w: 0.7, a: 0.95 },
      );
    }
  }
  if (stripes) {
    for (const s of [-1, 1]) {
      for (const k of [3.4, 4.5]) {
        sk.washPath(
          [
            [cx + s * (h + 0.9), top + k],
            [cx + s * (h - 0.4), top + k + 0.9],
          ],
          stripes,
          { w: 0.45, a: 0.95 },
        );
      }
    }
  }
}

function cap(sk, cx, base, color) {
  const dome = sk.ellipsePts(cx, base, 2.1, 2.3, 12, Math.PI, 2 * Math.PI);
  sk.cover(dome);
  sk.washPoly(dome, color, { a: 0.85, bleed: 0.06 });
  sk.path(dome, { w: 0.2, passes: 1 });
  sk.line(cx - 2.1, base, cx + 3.6, base - 0.2, { w: 0.3 });
}

function wardrobe(sk, P, x, y, w, h) {
  const outer = rectPts(x, y, w, h);
  sk.cover(outer);
  sk.washPoly(outer, P.umber, { a: 0.85, bleed: 0.12 });
  const ix = x + 1.5;
  const iw = w - 3;
  const iy = y + 1.5;
  const ih = h - 3;
  const inside = rectPts(ix, iy, iw, ih);
  sk.cover(inside);
  sk.washPoly(inside, P.wood, { a: 0.5, bleed: 0.08 });
  sk.hatchPoly(rectPts(ix, iy, iw, 3), { a: 0.25, gap: 1.1 });

  // on the top shelf: two caps and a blonde wig
  const shelf = iy + 12;
  cap(sk, ix + 3.2, shelf, P.cream);
  cap(sk, ix + 8.4, shelf, P.yellow);
  const wig = sk.ellipsePts(ix + iw - 4.6, shelf - 4.2, 3.6, 4.2, 20);
  sk.cover(wig);
  sk.washPoly(wig, P.yellow, { a: 0.8, bleed: 0.25 });
  sk.path(wig, { closed: true, w: 0.2, passes: 1 });
  for (let i = 0; i < 6; i++) {
    const wx = ix + iw - 7.4 + i * 1.15;
    sk.path(
      [
        [wx, shelf - 7],
        [wx + sk.j(0.6), shelf - 4],
        [wx + sk.j(0.8), shelf - 0.6],
      ],
      { w: 0.12, passes: 1, a: 0.6 },
    );
  }
  sk.cover(rectPts(ix, shelf, iw, 1.2));
  sk.washRect(ix, shelf, iw, 1.2, P.umber, { a: 0.85, bleed: 0.04, layers: 1 });
  sk.rect(ix, shelf, iw, 1.2, { w: 0.22, passes: 1 });

  // the rail, and what hangs from it
  const rail = shelf + 4;
  sk.line(ix, rail, ix + iw, rail, { w: 0.4 });
  garment(sk, ix + 3.2, rail + 2, 4.4, 22, P.night, { stripes: P.paper });
  garment(sk, ix + 8, rail + 2, 4.4, 21, P.green, { trim: P.yellow });
  garment(sk, ix + 12.8, rail + 2, 4.4, 24, P.rose);
  garment(sk, ix + 17.4, rail + 2, 4.4, 36, P.purple);

  // a shoebox, and the trainers that came in it
  const by = iy + ih - 6.5;
  const box = rectPts(ix + 1, by, 11, 6.5);
  sk.cover(box);
  sk.washPoly(box, P.red, { a: 0.85, bleed: 0.1 });
  sk.rect(ix + 1, by, 11, 6.5, { w: 0.25 });
  sk.line(ix + 1, by + 1.7, ix + 12, by + 1.7, { w: 0.15, passes: 1 });
  const sx = ix + 2.2;
  const shoe = [
    [sx, by],
    [sx + 7.4, by],
    [sx + 7.6, by - 1.2],
    [sx + 4.8, by - 1.7],
    [sx + 2.8, by - 3.3],
    [sx + 0.3, by - 3.3],
  ];
  sk.cover(shoe);
  sk.washPoly(shoe, P.paper, { a: 0.95, bleed: 0.04, layers: 1 });
  sk.poly(shoe, { w: 0.2, passes: 1 });
  sk.washPath(
    [
      [sx + 1.4, by - 1.3],
      [sx + 3.2, by - 0.8],
      [sx + 5.4, by - 1.9],
    ],
    P.red,
    { w: 0.5, a: 1 },
  );

  sk.rect(x, y, w, h, { w: 0.45 });
  sk.rect(ix, iy, iw, ih, { w: 0.25, passes: 1 });
}

/* ------------------------------------------------------------------ */
/* Pop-up cards                                                         */
/* ------------------------------------------------------------------ */

function crochetCouch(sk, P) {
  const I = Iso.fit(sk, 1.6, 0.85, 1.0);
  legs(I, [[0.03, 0.03], [1.51, 0.03], [0.03, 0.76], [1.51, 0.76]], 0.06, P.umber, 0.06);
  I.box(0, 0, 0.06, 1.6, 0.85, 0.3, P.umber);
  I.box(0, 0, 0.36, 1.6, 0.25, 0.6, P.umber);
  I.box(0, 0.25, 0.36, 0.22, 0.6, 0.24, P.umber);
  I.box(0.22, 0.25, 0.36, 1.16, 0.6, 0.1, P.umber);
  // the crocheted blanket: over the back, across the seat and down the front
  const drape = (corners, rows) => {
    const q = I.quad(corners);
    sk.cover(q);
    sk.maskPoly(q);
    zigzag(sk, q, [P.yellow, P.cream], { rows, teeth: 11 });
    sk.poly(q, { w: 0.25, passes: 1, a: 0.8 });
  };
  drape([[0.26, 0, 0.97], [1.34, 0, 0.97], [1.34, 0.25, 0.97], [0.26, 0.25, 0.97]], 2);
  drape([[0.26, 0.25, 0.97], [1.34, 0.25, 0.97], [1.34, 0.25, 0.47], [0.26, 0.25, 0.47]], 5);
  drape([[0.26, 0.25, 0.47], [1.34, 0.25, 0.47], [1.34, 0.85, 0.47], [0.26, 0.85, 0.47]], 5);
  drape([[0.26, 0.85, 0.47], [1.34, 0.85, 0.47], [1.34, 0.85, 0.1], [0.26, 0.85, 0.1]], 4);
  I.box(1.38, 0.25, 0.36, 0.22, 0.6, 0.24, P.umber);
}

function lampTable(sk, P) {
  const I = Iso.fit(sk, 0.6, 0.45, 1.2);
  I.box(0, 0, 0, 0.6, 0.45, 0.55, P.umber);
  // rattan door panels
  for (const x of [0.05, 0.325]) {
    const q = [I.front(x, 0.47), I.front(x + 0.225, 0.47), I.front(x + 0.225, 0.07), I.front(x, 0.07)];
    sk.cover(q);
    sk.washPoly(q, P.wood, { a: 0.7, bleed: 0.06 });
    sk.hatchPoly(q, { angle: 0.8, gap: 1.2, a: 0.35 });
    sk.hatchPoly(q, { angle: -0.8, gap: 1.2, a: 0.35 });
    sk.poly(q, { w: 0.22, passes: 1 });
  }
  // a glass lamp with a pleated shade, switched on
  I.cyl(0.2, 0.22, 0.55, 0.08, 0.17, P.sky, { rTop: 0.035, a: 0.45, topA: 0.3 });
  I.cyl(0.2, 0.22, 0.7, 0.19, 0.27, P.cream, { rTop: 0.1, a: 0.55, top: P.cream, topA: 0.4 });
  I.ribs(0.2, 0.22, 0.7, 0.19, 0.97, 0.1, 10);
  const [lx, ly] = I.p([0.2, 0.22, 0.83]);
  sk.glow(lx, ly, 0.24 * I.s, 0.2 * I.s, P.glowWarm, 0.55);
  // a little brass alarm clock
  I.box(0.42, 0.24, 0.55, 0.1, 0.05, 0.11, P.mustard);
  const [cx, cy] = I.p([0.47, 0.29, 0.605]);
  sk.ellipse(cx, cy, 1.3, 1.3, { w: 0.15, passes: 1 });
}

function coffeeTable(sk, P) {
  const I = Iso.fit(sk, 1.3, 0.75, 0.66);
  legs(I, [[0.04, 0.04], [1.18, 0.04], [0.04, 0.63], [1.18, 0.63]], 0.32, P.umber, 0.08);
  I.box(0, 0, 0.32, 1.3, 0.75, 0.07, P.wood);
  const z = 0.39;
  const sheet = (cx, cy, w, d, ang) =>
    I.face(
      rotRect(cx, cy, w, d, ang).map(([x, y]) => [x, y, z]),
      P.paper,
      { a: 0.9, w: 0.2 },
    );
  // a missing-person flyer: headline, photo, small print
  const flyer = (cx, cy, ang) => {
    const f = bilinear(sheet(cx, cy, 0.26, 0.34, ang));
    sk.line(...f(0.12, 0.1), ...f(0.88, 0.1), { w: 0.3, passes: 1 });
    const photo = [f(0.2, 0.2), f(0.8, 0.2), f(0.8, 0.55), f(0.2, 0.55)];
    sk.washPoly(photo, P.ash, { a: 0.7, bleed: 0.05, layers: 1 });
    sk.poly(photo, { w: 0.14, passes: 1 });
    for (const t of [0.65, 0.74, 0.83]) sk.line(...f(0.15, t), ...f(0.85, t), { w: 0.1, passes: 1, a: 0.6 });
  };
  // a drawing in blue crayon, black scribbled along its edges
  const drawing = (cx, cy, ang) => {
    const f = bilinear(sheet(cx, cy, 0.34, 0.26, ang));
    sk.washPath([f(0.05, 0.5), f(0.35, 0.4), f(0.65, 0.6), f(0.95, 0.5)], P.blue, { w: 1.6, a: 0.9 });
    for (let i = 0; i < 9; i++) {
      const s = 0.08 + i * 0.1;
      sk.line(...f(s, 0.22), ...f(s + 0.03, 0.38), { w: 0.1, passes: 1, a: 0.7 });
      sk.line(...f(s, 0.64), ...f(s + 0.03, 0.8), { w: 0.1, passes: 1, a: 0.7 });
    }
  };
  flyer(0.62, 0.2, 0.15);
  I.box(0.1, 0.12, z, 0.26, 0.17, 0.1, P.umber); // a carved wooden box
  drawing(0.3, 0.52, -0.2);
  drawing(0.72, 0.55, 0.25);
  flyer(1.08, 0.5, -0.3);
  // loose crayons
  for (const [x, y, ang, color] of [
    [0.5, 0.3, 0.4, P.red],
    [0.56, 0.37, -0.3, P.orange],
    [0.9, 0.33, 1.1, P.blue],
    [0.47, 0.7, 0.1, P.green],
    [1.0, 0.7, -0.6, P.red],
  ]) {
    const a = I.p([x - Math.cos(ang) * 0.05, y - Math.sin(ang) * 0.05, z]);
    const b = I.p([x + Math.cos(ang) * 0.05, y + Math.sin(ang) * 0.05, z]);
    sk.washPath([a, b], color, { w: 0.7, a: 1 });
    sk.line(...a, ...b, { w: 0.1, passes: 1, a: 0.6 });
  }
  // a candle under a glass cloche
  I.cyl(1.1, 0.2, z, 0.11, 0.015, P.wood);
  I.cyl(1.1, 0.2, z + 0.015, 0.045, 0.13, P.cream, { top: P.yellow, topA: 0.95 });
  const [gx, gy] = I.p([1.1, 0.2, z + 0.015]);
  const r = 0.095 * I.s;
  const rise = 0.12 * I.s;
  const dome = [[gx - r, gy], ...sk.ellipsePts(gx, gy - rise, r, rise, 14, Math.PI, 2 * Math.PI), [gx + r, gy]];
  sk.maskPoly(dome, 0.4);
  sk.washPoly(dome, P.sky, { a: 0.18, layers: 1 });
  sk.path(dome, { w: 0.2, passes: 1 });
  sk.ellipse(gx, gy - rise * 2 - 0.5, 0.7, 0.7, { w: 0.18, passes: 1 });
}

function plaidArmchair(sk, P) {
  const I = Iso.fit(sk, 1.0, 0.9, 1.05);
  const box = (x, y, z, w, d, h) => {
    I.box(x, y, z, w, d, h, P.olive, { hatch: false });
    const X = x + w;
    const Y = y + d;
    const Z = z + h;
    plaidOn(sk, I.quad([[x, Y, Z], [X, Y, Z], [X, Y, z], [x, Y, z]]), P);
    plaidOn(sk, I.quad([[X, Y, Z], [X, y, Z], [X, y, z], [X, Y, z]]), P);
    plaidOn(sk, I.quad([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]]), P);
  };
  legs(I, [[0.04, 0.8], [0.9, 0.8], [0.9, 0.04]], 0.1, P.umber, 0.06);
  box(0, 0, 0.1, 1.0, 0.9, 0.3);
  box(0, 0, 0.4, 1.0, 0.24, 0.62);
  box(0, 0.24, 0.4, 0.2, 0.66, 0.22);
  box(0.2, 0.24, 0.4, 0.6, 0.66, 0.1);
  box(0.8, 0.24, 0.4, 0.2, 0.66, 0.22);
}

function pumpkin(sk, P, cx, cy, r) {
  const body = sk.ellipsePts(cx, cy, r, r * 0.82, 22);
  sk.cover(body);
  sk.maskPoly(body);
  sk.washPoly(body, P.orange, { a: 0.95, bleed: 0.08 });
  sk.path(body, { closed: true, w: 0.25 });
  sk.ellipse(cx, cy, r * 0.55, r * 0.8, { w: 0.12, passes: 1, a: 0.5 });
  const stem = rectPts(cx - r * 0.12, cy - r * 1.05, r * 0.24, r * 0.3);
  sk.maskPoly(stem, 0.3);
  sk.washPoly(stem, P.moss, { a: 0.9, bleed: 0.03 });
  sk.poly(stem, { w: 0.15, passes: 1 });
  for (const s of [-1, 1]) {
    sk.fill([
      [cx + s * r * 0.5, cy - r * 0.12],
      [cx + s * r * 0.18, cy - r * 0.12],
      [cx + s * r * 0.34, cy - r * 0.45],
    ]);
  }
  sk.fill([
    [cx - r * 0.55, cy + r * 0.2],
    [cx - r * 0.25, cy + r * 0.32],
    [cx, cy + r * 0.22],
    [cx + r * 0.25, cy + r * 0.32],
    [cx + r * 0.55, cy + r * 0.2],
    [cx + r * 0.3, cy + r * 0.55],
    [cx - r * 0.3, cy + r * 0.55],
  ]);
}

function darkBookshelf(sk, P) {
  const W = 0.95;
  const T = 2.05;
  const I = Iso.fit(sk, W, 0.3, 2.4);
  I.box(0, 0, 0, W, 0.3, T, P.coal);

  const item = (pts, color, a = 0.9) => {
    sk.cover(pts);
    sk.washPoly(pts, color, { a, bleed: 0.05, layers: 2 });
    sk.poly(pts, { w: 0.18, passes: 1 });
  };
  const candle = (x, base, h) => {
    item(rectPts(x, base - h, 1.5, h), P.cream);
    sk.glow(x + 0.75, base - h - 0.8, 3, 3, P.glowWarm, 0.9);
    sk.washEllipse(x + 0.75, base - h - 0.7, 0.35, 0.6, P.yellow, { a: 1, layers: 1 });
  };
  // what is on each shelf, bottom to top; x, y is the shelf's bottom-left corner on the card
  const stock = [
    (x, y, w, h) => {
      books(sk, x + 0.8, x + w * 0.56, y - 0.2, h * 0.5, h * 0.8, [P.rust, P.cream, P.sage, P.mustard]);
      item(sk.ellipsePts(x + w * 0.78, y - h * 0.31, h * 0.26, h * 0.3, 14), P.ash);
    },
    (x, y, w, h) => {
      candle(x + w * 0.12, y - 0.2, h * 0.55);
      candle(x + w * 0.3, y - 0.2, h * 0.42);
      item(rectPts(x + w * 0.52, y - h * 0.4, 1.6, h * 0.38), P.red);
      item(rectPts(x + w * 0.64, y - 1.4, w * 0.3, 1.2), P.rust);
    },
    (x, y, w, h) => {
      for (const k of [0.08, 0.6]) {
        item(rectPts(x + w * k, y - h * 0.86, w * 0.3, h * 0.84), P.umber);
        sk.ellipse(x + w * (k + 0.15), y - h * 0.45, w * 0.09, w * 0.09, { w: 0.15, passes: 1 });
      }
    },
    (x, y, w, h) => {
      item(rectPts(x + w * 0.1, y - h * 0.42, w * 0.3, h * 0.4), P.ash);
      sk.ellipse(x + w * 0.25, y - h * 0.22, 1, 1, { w: 0.14, passes: 1 });
      candle(x + w * 0.7, y - 0.2, h * 0.5);
    },
    (x, y, w, h) => {
      item(rectPts(x + w * 0.08, y - h * 0.9, w * 0.5, h * 0.84), P.cream);
      sk.path(
        [
          [x + w * 0.14, y - h * 0.2],
          [x + w * 0.26, y - h * 0.6],
          [x + w * 0.36, y - h * 0.35],
          [x + w * 0.5, y - h * 0.7],
        ],
        { w: 0.16, passes: 1 },
      );
      const vx = x + w * 0.8;
      item(
        [
          [vx - 1, y - 0.2],
          [vx + 1, y - 0.2],
          [vx + 1.5, y - h * 0.4],
          [vx + 0.5, y - h * 0.7],
          [vx - 0.5, y - h * 0.7],
          [vx - 1.5, y - h * 0.4],
        ],
        P.red,
      );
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
    sk.washPoly(hole, P.coal, { a: 1, bleed: 0.05, layers: 3 });
    sk.hatchPoly(hole, { a: 0.3, gap: 1 });
    const [bx, by] = I.front(x0, zb);
    stock[r](bx, by, (x1 - x0) * I.s, (zt - zb) * I.s);
    sk.poly(hole, { w: 0.22, passes: 1 });
  }

  // on top: a black hat and a jack-o'-lantern
  const [hx, hy] = I.p([0.26, 0.15, T]);
  const crown = [
    [hx - 0.09 * I.s, hy],
    ...sk.ellipsePts(hx, hy - 0.1 * I.s, 0.09 * I.s, 0.05 * I.s, 10, Math.PI, 2 * Math.PI),
    [hx + 0.09 * I.s, hy],
  ];
  const brim = sk.ellipsePts(hx, hy, 0.16 * I.s, 0.04 * I.s, 18);
  for (const part of [brim, crown]) {
    sk.cover(part);
    sk.maskPoly(part, 0.4);
    sk.washPoly(part, P.coal, { a: 1, bleed: 0.04 });
    sk.path(part, { closed: true, w: 0.2, passes: 1 });
  }
  const [px, py] = I.p([0.68, 0.15, T]);
  pumpkin(sk, P, px, py - 0.1 * I.s, 0.12 * I.s);
}

/* ------------------------------------------------------------------ */
/* The room                                                             */
/* ------------------------------------------------------------------ */

export const byers = {
  title: "the Byers' living room",
  mood: 'a wall of letters, and someone trying to talk',
  lights: true,
  right(sk, P) {
    tint(sk, P.cream, 0.28);
    roseWallpaper(sk, P, RAIL);
    wainscot(sk, P.wood, RAIL);
    crayonTrail(
      sk,
      P,
      [
        [95, 14],
        [89, 22],
        [93, 32],
        [88, 41],
        [93, 50],
        [89, 58],
      ],
      2.6,
    );
    paintedLetters(sk);
    lightString(sk);
    skirting(sk, P.umber);
    edge(sk);
  },
  left(sk, P) {
    tint(sk, P.cream, 0.28);
    roseWallpaper(sk, P, RAIL);
    wainscot(sk, P.wood, RAIL);
    wardrobe(sk, P, 3, 12, 24, FLOOR - 12);
    // the tunnel map, taped up above the bookshelf
    crayonTrail(
      sk,
      P,
      [
        [86, 9],
        [76, 13],
        [66, 9],
        [56, 15],
        [46, 12],
        [38, 20],
        [33, 31],
      ],
      3.2,
    );
    crayonTrail(
      sk,
      P,
      [
        [56, 16],
        [51, 26],
        [43, 31],
      ],
      2.4,
    );
    wallPhone(sk, P, 87, 38);
    skirting(sk, P.umber);
    edge(sk);
  },
  floor(sk, P) {
    planks(sk, P.umber, 0.6);
    crease(sk);
  },
  items: [
    { draw: crochetCouch, wall: 'right', u: 0.3, v: 0.135, k: 0.25 },
    // back against the wall, and far enough along that the couch's card, standing in front, misses it
    { draw: lampTable, wall: 'right', u: 0.7, v: 0.06, k: 0.25 },
    { draw: coffeeTable, wall: 'right', u: 0.52, v: 0.47, k: 0.25 },
    { draw: darkBookshelf, wall: 'left', u: 0.05, v: 0.33, k: 0.26 },
    { draw: plaidArmchair, wall: 'left', u: 0.26, v: 0.6, k: 0.25 },
  ],
};
