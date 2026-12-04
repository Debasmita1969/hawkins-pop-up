// The book's contents: five places in Hawkins, in page order, plus the covers.
//
// Each room lives in its own file under rooms/ and provides:
//   title, mood      the caption
//   right, left      wall drawings (sk, P)
//   floor            floor drawing (sk, P)
//   items            pop-up cards: { draw, wall, u, v, k } (see pieces.js and iso.js)
//   glows            optional lights on the walls: { wall, x, y, w, h, color, flicker }
//   lights / upside  flags for the alphabet bulbs and the floating spores

import { byers, ALPHABET } from './rooms/byers.js';
import { hideout } from './rooms/hideout.js';
import { rainbowRoom } from './rooms/rainbow.js';
import { classroom } from './rooms/classroom.js';
import { upsideDown } from './rooms/upside.js';
import { edge } from './pieces.js';

export { ALPHABET };

export const SCENES = [byers, hideout, rainbowRoom, classroom, upsideDown];

/* ------------------------------------------------------------------ */
/* Covers                                                               */
/* ------------------------------------------------------------------ */

function stars(sk, x, y, w, h, n, P) {
  for (let i = 0; i < n; i++) sk.dot(x + sk.r(0, w), y + sk.r(0, h), sk.r(0.2, 0.55), P.star, sk.r(0.6, 1));
}

function moon(sk, cx, cy, r, P) {
  sk.cover(sk.ellipsePts(cx, cy, r, r, 28));
  sk.washEllipse(cx, cy, r, r, P.star, { a: 0.95 });
  sk.ellipse(cx, cy, r, r, { w: 0.3 });
  sk.ellipse(cx - r * 0.3, cy + r * 0.2, r * 0.18, r * 0.15, { w: 0.15, passes: 1, a: 0.6 });
  sk.ellipse(cx + r * 0.25, cy - r * 0.3, r * 0.12, r * 0.1, { w: 0.15, passes: 1, a: 0.6 });
}

export function drawCover(sk, P) {
  sk.washRect(0, 0, 100, 100, P.night, { a: 0.9, bleed: 0.3, layers: 3 });
  stars(sk, 8, 8, 84, 40, 30, P);
  // spine band
  sk.washRect(0, 0, 7, 100, P.maroon, { a: 0.85 });
  sk.line(7, 0.8, 7, 99.2, { w: 0.3 });
  sk.rect(11, 5, 84, 90, { w: 0.3, color: P.paper, a: 0.7 });
  // a string of bulbs across the top
  const wire = [];
  for (let i = 0; i <= 10; i++) {
    const x = 14 + i * 7.8;
    const y = 16 + Math.sin((i / 10) * Math.PI) * 4;
    wire.push([x, y]);
  }
  sk.path(wire, { w: 0.3, color: P.paper, a: 0.8 });
  const bulbs = [P.bulbRed, P.bulbCyan, P.bulbOrange, P.bulbBlue, P.bulbWhite];
  wire.forEach(([x, y], i) => {
    sk.washEllipse(x, y + 2.2, 1.1, 1.6, bulbs[i % bulbs.length], { a: 0.95 });
    sk.glow(x, y + 2.2, 4, 4, bulbs[i % bulbs.length], 0.5);
  });
  sk.text('Hawkins, 1983', 53, 36, 12, { color: P.paper });
  sk.text('a pop-up book', 53, 45, 6, { color: P.paper, a: 0.85 });
  // a kid on a bike under the moon
  moon(sk, 70, 66, 11, P);
  sk.path(
    [
      [20, 84],
      [48, 80],
      [90, 84],
    ],
    { w: 0.4, color: P.paper, a: 0.8 },
  );
  const bx = 38;
  const by = 78.6;
  const chalk = { color: P.paper, a: 0.85 };
  sk.ellipse(bx - 6, by, 3.4, 3.4, { w: 0.35, ...chalk });
  sk.ellipse(bx + 6, by, 3.4, 3.4, { w: 0.35, ...chalk });
  sk.path(
    [
      [bx - 6, by],
      [bx - 1, by - 5],
      [bx + 4, by - 5],
      [bx + 6, by],
    ],
    { w: 0.4, ...chalk },
  );
  sk.ellipse(bx, by - 11, 1.6, 1.6, { w: 0.4, ...chalk });
  sk.path(
    [
      [bx, by - 9.5],
      [bx - 1, by - 5],
    ],
    { w: 0.45, ...chalk },
  );
  sk.line(bx - 0.2, by - 8.2, bx + 4.6, by - 6.2, { w: 0.35, ...chalk });
  sk.text('tap to unfold', 53, 90, 5, { color: P.paper, a: 0.75 });
  edge(sk);
}

export function drawBackCover(sk, P) {
  sk.washRect(0, 0, 100, 100, P.night, { a: 0.9, bleed: 0.3, layers: 3 });
  stars(sk, 8, 8, 84, 84, 24, P);
  sk.washRect(93, 0, 7, 100, P.maroon, { a: 0.85 });
  sk.line(93, 0.8, 93, 99.2, { w: 0.3 });
  sk.text('the end, for now', 48, 48, 8, { color: P.paper });
  sk.text('paper, ink and three.js', 48, 56, 4.5, { color: P.paper, a: 0.7 });
  edge(sk);
}
