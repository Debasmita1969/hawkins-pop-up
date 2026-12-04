// Drawing solid-looking objects on flat pop-up cards.
//
// A card stands parallel to one wall of its room, like a layer in a real carousel book.
// The object is drawn in the camera's own projection onto that card: every point is slid
// along the line of sight until it hits the card. From the reading position the flat
// drawing therefore lines up exactly with where the solid object would be.
//
// Object axes: x runs along the wall (away from the spine), y runs out from the wall
// into the room, z is up. The card sits on the object's front face (y = D), so anything
// further back lands higher and further along on the card.
// Draw back to front: each face covers what is behind it.

import { CAMERA_ELEVATION } from './fold.js';

// Sliding one unit back towards the wall also moves a point this far up the card.
const RISE = Math.SQRT2 * Math.tan(CAMERA_ELEVATION);

function lowerArc(ring) {
  let iMin = 0;
  let iMax = 0;
  ring.forEach((p, i) => {
    if (p[0] < ring[iMin][0]) iMin = i;
    if (p[0] > ring[iMax][0]) iMax = i;
  });
  const n = ring.length;
  const fwd = [];
  const back = [];
  for (let i = iMin; ; i = (i + 1) % n) {
    fwd.push(ring[i]);
    if (i === iMax) break;
  }
  for (let i = iMin; ; i = (i - 1 + n) % n) {
    back.push(ring[i]);
    if (i === iMax) break;
  }
  const meanY = (a) => a.reduce((s, p) => s + p[1], 0) / a.length;
  return meanY(fwd) > meanY(back) ? fwd : back;
}

export class Iso {
  constructor(sk, ox, oy, s, D) {
    this.sk = sk;
    this.ox = ox;
    this.oy = oy;
    this.s = s;
    this.D = D;
  }

  /** Fit a W (along the wall) × D (deep) footprint, Ht tall, into the card, standing on its bottom edge. */
  static fit(sk, W, D, Ht, m = 4) {
    const s = Math.min((100 - 2 * m) / (W + D), (99 - m) / (Ht + RISE * D));
    const ox = (100 - (W + D) * s) / 2;
    // main.js reads this to place the card so the footprint lands where the room asks for it.
    sk.anchor = { ox, s, W, D };
    // s card units draw one object unit, which is sk.unit of a room: a wall draws a whole room in 100.
    if (sk.unit) sk.zoom = s / (100 * sk.unit);
    return new Iso(sk, ox, 99, s, D);
  }

  p([x, y, z]) {
    const back = this.D - y;
    return [this.ox + (x + back) * this.s, this.oy - (z + RISE * back) * this.s];
  }

  /** A point on the card's own plane (the object's front face): x along the wall, z up. */
  front(x, z) {
    return this.p([x, this.D, z]);
  }

  quad(pts3) {
    return pts3.map((q) => this.p(q));
  }

  face(pts3, color, { a = 0.6, hatch = false, w = 0.35 } = {}) {
    const sk = this.sk;
    const pts = pts3.map((q) => this.p(q));
    sk.cover(pts);
    sk.maskPoly(pts);
    if (color) sk.washPoly(pts, color, { a, bleed: 0.25 });
    if (hatch) sk.hatchPoly(pts, { a: 0.22 });
    sk.poly(pts, { w });
    return pts;
  }

  box(x, y, z, w, d, h, color, o = {}) {
    const X = x + w;
    const Y = y + d;
    const Z = z + h;
    this.face([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], color, { a: 0.75, hatch: true, ...o });
    this.face([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], color, { a: 0.6, ...o });
    this.face([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], color, { a: 0.4, ...o });
  }

  line(a, b, o) {
    const [x1, y1] = this.p(a);
    const [x2, y2] = this.p(b);
    this.sk.line(x1, y1, x2, y2, o);
  }

  /** A level circle of radius r around x, y at height z, as card points. */
  ring(x, y, z, r, n = 32) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2;
      pts.push(this.p([x + r * Math.cos(t), y + r * Math.sin(t), z]));
    }
    return pts;
  }

  /** Lines down the side of a cylinder or cone that faces the room: pleats, staves, ribs. */
  ribs(x, y, z0, r0, z1, r1, n = 9, o = { w: 0.13, a: 0.5, passes: 1 }) {
    for (let i = 0; i <= n; i++) {
      const t = -Math.PI / 4 + (Math.PI * i) / n;
      this.line([x + r0 * Math.cos(t), y + r0 * Math.sin(t), z0], [x + r1 * Math.cos(t), y + r1 * Math.sin(t), z1], o);
    }
  }

  /** An upright cylinder (or cone, with rTop) standing at x, y. */
  cyl(x, y, z, r, h, color, { rTop = r, a = 0.65, top = color, topA = 0.45, hatch = 0 } = {}) {
    const sk = this.sk;
    const bottom = this.ring(x, y, z, r);
    const topRing = this.ring(x, y, z + h, rTop);
    const lo = lowerArc(bottom);
    const hi = lowerArc(topRing);
    const body = [...lo, ...hi.slice().reverse()];
    sk.cover(body);
    sk.maskPoly(body);
    sk.washPoly(body, color, { a, bleed: 0.2 });
    if (hatch) {
      sk.hatchPoly(body, { a: 0.3, gap: hatch, angle: 0.9 });
      sk.hatchPoly(body, { a: 0.3, gap: hatch, angle: -0.9 });
    } else {
      const third = Math.max(1, Math.floor(lo.length / 3));
      sk.hatchPoly([hi[0], hi[Math.min(third, hi.length - 1)], lo[third], lo[0]], { a: 0.2 });
    }
    sk.line(hi[0][0], hi[0][1], lo[0][0], lo[0][1], { w: 0.35 });
    const hiEnd = hi[hi.length - 1];
    const loEnd = lo[lo.length - 1];
    sk.line(hiEnd[0], hiEnd[1], loEnd[0], loEnd[1], { w: 0.35 });
    sk.path(lo, { w: 0.35 });
    sk.cover(topRing);
    sk.maskPoly(topRing);
    sk.washPoly(topRing, top, { a: topA, bleed: 0.12 });
    sk.path(topRing, { closed: true, w: 0.35 });
  }
}
