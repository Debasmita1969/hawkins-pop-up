// Geometry of the pop-up book.
//
// Pages hinge on one vertical spine at the origin. Page i sits at angle phi[i],
// measured from +x towards +z. Room p is the wedge between page p and page p+1:
// the two pages are its walls, and its floor is a square creased on the diagonal
// that lies flat at 90° and rises like a tent as the walls close.
//
// The spine-and-fan geometry, focusAngle and floorApex are adapted from lib/fold.ts
// in unfold (https://github.com/Dksie09/unfold), which comes with this licence:
//
//   MIT License
//
//   Copyright (c) 2026 Dakshi
//
//   Permission is hereby granted, free of charge, to any person obtaining a copy
//   of this software and associated documentation files (the "Software"), to deal
//   in the Software without restriction, including without limitation the rights
//   to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
//   copies of the Software, and to permit persons to whom the Software is
//   furnished to do so, subject to the following conditions:
//
//   The above copyright notice and this permission notice shall be included in all
//   copies or substantial portions of the Software.
//
//   THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
//   IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
//   FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
//   AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
//   LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
//   OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
//   SOFTWARE.

export const N = 5; // rooms
export const L = 1; // page width, spine to outer edge
export const H = 1; // page height
// How high the camera sits when it looks into an open room (radians above the table).
// The pop-up cards are drawn for exactly this view, so they share the constant.
export const CAMERA_ELEVATION = 0.5;
export const RIGHT = Math.PI / 2;
const SHUT = 0.02; // a shut room's pages stand this far apart (radians): the thickness of its pop-ups

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
export const lerp = (a, b, t) => a + (b - a) * t;

export const dirOf = (a) => [Math.cos(a), 0, Math.sin(a)];

/**
 * Page angles for a focus position f (0..N-1, continuous) and openness (0..1).
 * Only the focused room stands open, at a right angle (any wider and its floor would
 * tear); every other room stays shut in the stacks either side of it, so nothing of
 * theirs shows. Between two rooms one shuts as the other opens: turning to the next
 * room is turning one page.
 */
export function pageAngles(f, open) {
  const phi = [0];
  for (let i = 0; i < N; i++) {
    phi.push(phi[i] + lerp(SHUT, RIGHT, smooth(1 - Math.abs(i - f))) * open);
  }
  // A closed book still has thickness: fan the stack very slightly.
  for (let i = 0; i <= N; i++) phi[i] += i * 0.012 * (1 - open);
  return phi;
}

/** The angle to look along: the bisector of the focused room, blended between rooms. */
export function focusAngle(phi, f) {
  const i0 = Math.max(0, Math.min(N - 2, Math.floor(f)));
  const t = clamp01(f - i0);
  const a = (phi[i0] + phi[i0 + 1]) / 2;
  const b = (phi[i0 + 1] + phi[i0 + 2]) / 2;
  return lerp(a, b, t);
}

/**
 * Tip of the creased floor between walls at angles a and b.
 * It is the point L√2 from the spine and L from each wall's outer corner,
 * so with walls θ apart it sits L / cos(θ/2) out and √(2L² − that²) up.
 */
export function floorApex(a, b) {
  const th = Math.min(b - a, RIGHT);
  const u = dirOf((a + b) / 2);
  const out = L / Math.cos(th / 2);
  const up = Math.sqrt(Math.max(0, 2 * L * L - out * out));
  return [u[0] * out, up, u[2] * out];
}
