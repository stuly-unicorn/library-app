// The librarian: an owl with round glasses and a knitted waistcoat.
// This file holds the whole animal and nothing else. To swap it, draw another one that takes the same pose and keeps the same exports.
import { noise } from './pixel.js';
import { M, rampFrom } from './colors.js';
import { Scene, clamp, smooth } from './scene.js';
import { frontCover } from './closeup.js';

export const NAME = 'an owl with round glasses and a knitted waistcoat';
export const AREA = [118, 300, 322, 566]; // everything the librarian ever covers: left, top, right, and the edge of the desk they stand behind
export const HELD = [189, 446, 62, 86]; // where a book is held: left, top, width, height
const CX = 220, CHIN = 446, FEATHER = rampFrom('#8c603c'), DOWN = rampFrom('#c9a67a'), RIM = 25, EYE = 31;
const wrap = (v, n) => ((v % n) + n) % n;

// Small overlapping feathers: brighter at the tip, with a dark curve under each.
function plumage(x, y, w, h) { const row = Math.floor(y / h), u = (wrap(x + (row & 1) * (w / 2), w) / w) * 2 - 1, low = wrap(y, h) / h, tip = 1 - u * u * 0.55; return low > tip ? -1.5 : low > tip - 0.24 ? 0.8 : 0.1 - Math.abs(u) * 0.4 + (Math.abs(u) < 0.13 ? -0.5 : 0); }

function body(sc, d, breath, holding) {
  const wide = 74 + breath * 1.6;
  if (!holding) for (const m of [-1, 1]) sc.thing(() => sc.paint(CX - 100, 440 + d, CX + 100, 700 + d, FEATHER, (x, y) => { // folded wings, behind the waistcoat
    const u = (x - CX) * m, v = y - d, reach = 60 + 27 * Math.sin(clamp((v - 452) / 150) * Math.PI) ** 0.7 + breath; if (u < 34 || u > reach || v < 448 + (Math.max(0, u - 34) / 34) ** 2.4 * 30) return null; const long = v > 512; return -0.5 + (m < 0 ? 0.5 : -0.1) + (long ? (wrap(u + (v - 512) * 0.12, 9) < 1.4 ? -1.7 : wrap(u + (v - 512) * 0.12, 9) < 3 ? 0.9 : 0) : plumage(x * 1, v, 13, 10)) + (reach - u < 3 ? 0.9 : 0) - clamp((54 - u) / 10) * 1.6;
  }));
  sc.thing(() => sc.paint(CX - 90, 420 + d, CX + 90, 700 + d, FEATHER, (x, y) => {
    const v = y - d, u = x - CX, half = wide * Math.sin(clamp((v - 396) / 116) * Math.PI * 0.5) ** 0.75 * (v > 540 ? 1 - ((v - 540) / 240) ** 2 : 1) - 8; if (v < 424 || Math.abs(u) > half) return null;
    const round = -((Math.abs(u) / half) ** 2.6) * 2.2 - u * 0.008, open = 31 - (v - 446) * 0.62; // the V of the waistcoat
    if (Math.abs(u) < open) return [DOWN, 1.2 + plumage(x, v, 9, 8) * 0.8 + (noise(Math.floor((x + (Math.floor(v / 8) & 1) * 4) / 9), Math.floor(v / 8), 512) > 0.62 && wrap(v, 8) > 4 && Math.abs(wrap(x + (Math.floor(v / 8) & 1) * 4.5, 9) - 4.5) < 1.5 ? -2.6 : 0) - clamp((458 - v) / 16) * 2.4]; // pale chest with dark flecks
    if (Math.abs(u) > half - 5 && v < 476) return plumage(x, v, 11, 9) + round;
    const edge = Math.abs(u) - open; if (edge < 5 && v < 502) return [M.mustard, (edge < 1 ? -0.9 : edge > 4 ? -0.6 : wrap(v * 1.2 + edge, 4) < 2 ? 1.5 : 0.5) + round * 0.5]; // ribbed border
    const row = Math.floor(v / 5), s = wrap(x, 7) - 3.5, stitch = Math.abs(Math.abs(s) * 0.8 + wrap(v, 5) - 3.6) < 0.8 ? -1.1 : 0.35, band = wrap(row, 12); if (Math.abs(u) < 5 && v >= 496) { const j = wrap(v - 504, 22); if (Math.hypot(u, j - 6) < 3.4) return [M.brass, Math.hypot(u + 1, j - 5) < 1.2 ? 4 : 1.6 - (j - 6) * 0.4]; return [M.mustard, (Math.abs(u) > 4 ? -0.8 : wrap(v, 4) < 2 ? 1.2 : 0.4) + round]; } // buttons
    const knit = 0.9 + stitch + round + Math.sin(u / 15 + 0.6) * 0.35; return band === 8 || band === 10 ? [M.cream, knit - 1.1] : [M.glaze, knit];
  }));
  if (!holding) { sc.shade(CX - 30, 446 + d, CX + 34, 478 + d, (x, y) => (Math.abs(x - CX - 2) < 27 && Math.abs(y - d - 466) < 8 ? -0.9 : 0)); } // bow tie
  sc.thing(() => sc.paint(CX - 25, 451 + d, CX + 25, 477 + d, M.wine, (x, y) => { const u = Math.abs(x - CX), v = y - d - 463; if (u < 5.4) return Math.abs(v) < 6 ? 2.4 - v * 0.16 - (u > 4 ? 0.8 : 0) : null; const h = 5 + (u - 5) * 0.34; return u > 22.4 - Math.abs(v) * 0.12 || Math.abs(v) > h ? null : 1.7 - v * 0.09 - Math.max(0, 9 - u) * 0.4 + (Math.abs(v - (u - 5) * 0.1) < 0.7 && u < 14 ? -1.3 : 0) + (wrap(x + y, 7) < 1.6 && u > 7 ? 0.9 : 0); }));
}

// The head as one piece, so it can nod and tilt. u and v are measured from the point between the eyes.
function head(sc, dy, tilt, lids, gaze) {
  const cx = CX, cy = 391 + dy, cos = Math.cos(tilt), sin = Math.sin(tilt), pivot = 40, lid = [0, 0.52, 1][lids];
  sc.thing(() => sc.paint(cx - 100, cy - 92, cx + 100, cy + 74, FEATHER, (px, py) => {
    const a = px - cx, b = py - cy - pivot, u = a * cos + b * sin, v = -a * sin + b * cos + pivot, U = Math.abs(u), side = u < 0 ? 0.35 : -0.25;
    const skull = Math.hypot(u / 73, (v - 1) / (v < 1 ? 55 : 57)), top = -77 + (70 - U) * 0.5, tuft = U > 34 && U < 76 && v > top + Math.max(0, U - 68) * 3.4 && v < -10 && U - 34 > (-42 - v) * 0.92 && U < 73 - Math.max(0, v + 60) * 0.12; if (skull > 1 && !tuft) return null;
    // eyes and glasses
    const e = Math.hypot(U - EYE, v), eu = (U - EYE) * (u < 0 ? -1 : 1), ring = Math.abs(e - RIM); if (ring < 1.9) return [M.brass, 2.2 - ((U - EYE) * (u < 0 ? -0.5 : 0.5) + v) * 0.075 + (ring < 0.7 ? 1.1 : 0)]; if (U < EYE - RIM + 1 && Math.abs(v + 4 + (1 - (U / 7) ** 2) * 2.4) < 1.7) return [M.brass, 2.8]; // the bridge
    if (U > EYE + RIM && Math.abs(v + 3 + (U - 56) * 0.1) < 1.4 && skull < 0.99) return [M.brass, 0.6];
    if (e < 16.6) {
      const cut = -17 + 34 * lid + (lid === 1 ? 0 : (eu / 17) ** 2 * 3), arc = 5 + (1 - (eu / 16) ** 2) * 5; if (lid === 1) return Math.abs(v - arc) < 1.3 ? [FEATHER, -2.4] : v < arc ? [DOWN, 1.5 - v * 0.06 + (wrap(v, 5) < 1 ? -0.7 : 0)] : [DOWN, 0.6]; // asleep
      if (v < cut) return v > cut - 1.8 ? [FEATHER, -2.2] : [DOWN, 1.4 + v * 0.03 + (wrap(v, 5) < 1 ? -0.7 : 0)]; if (e > 15) return [FEATHER, -2.6];
      const p = Math.hypot(eu - gaze * 3.6, v - 0.5), wide = lid ? 7.6 : 9.4; if (Math.hypot(eu + 4 - gaze * 2, v + 4.4) < 2.7) return [M.ice, 5.6]; if (Math.hypot(eu - 4 - gaze * 3, v - 4.6) < 1.5) return [M.ice, 2.6]; if (p < wide) return [M.iron, -3.2]; return [M.mustard, (p < wide + 1.6 ? 0.6 : 2.6) + v * 0.09 + (noise(Math.floor(Math.atan2(v, eu) * 6), 1, 513) - 0.5) * 1.1 - clamp((cut + 5 - v) / 5) * 1.5];
    }
    if (e < RIM && Math.abs(eu * 0.8 + v * 0.6 + 14) < 1.7 && e > 17.5) return [M.ice, 3.4]; // light on the glass
    // beak
    if (v > 6 && v < 31 && U < 7.6 * Math.sin(clamp((31 - v) / 27) * Math.PI * 0.62)) return [M.mustard, 1.7 - u * 0.24 - (v - 12) * 0.06 + (U < 1 && v > 11 ? 0.6 : 0) + (Math.abs(v - 21 - U * 0.2) < 0.7 ? -1.6 : 0)];
    // soft pale brows, arched above the glasses
    const turn = Math.atan2(U - EYE + 3, -v), brow = Math.hypot(U - EYE + 3, v + 2) - RIM - 8.6; if (v < -12 && Math.abs(turn) < 0.98 && Math.abs(brow) < 4.6 * Math.cos(turn * 1.35) + 0.6) return [DOWN, 2.3 - Math.abs(brow) * 0.12 + (wrap(turn * 15 + brow * 0.35, 2) < 0.6 ? -1 : 0) + side];
    // the round face
    const face = Math.hypot((U - 27) / 41, (v - 4) / 42); if (face < 1 && v > -38) return face > 0.92 ? [FEATHER, -1.7 + side] : [DOWN, 1.5 + side - face * 0.7 + (Math.abs(wrap(Math.atan2(v, U - EYE) * 5.2, 1) - 0.5) < 0.17 && face > 0.42 ? -1 : 0) - (v > 30 ? (v - 30) * 0.05 : 0)];
    if (tuft && skull > 0.94) return -0.2 + side + (wrap(U * 0.9 + v * 0.35, 6) < 1.4 ? -1.4 : 0) + (U - 34 - (-42 - v) * 0.92 < 4 ? 1.2 : 0) + (v < top + 6 ? -0.8 : 0);
    return 0.2 + side + plumage(u + 300, v + 300, 11, 9) * 0.9 - clamp((skull - 0.8) / 0.2) * 1.1 + (v < -40 ? 0.5 : 0);
  }));
}

// A book held up in both wings. Its cover is exactly the one that opens afterwards.
function held(sc, d, { color, type }) {
  const [x, y, w, h] = HELD, c = frontCover(w, h, color, type); for (const m of [-1, 1]) sc.thing(() => sc.stroke([[CX + m * 54, 466 + d], [CX + m * 68, 494 + d], [CX + m * 60, 520 + d], [CX + m * 45, 527 + d]], [15, 13], FEATHER, (k, t) => 0.4 - k * m * 0.9 + plumage(t * 60, k * 20 + 40, 12, 9) * 0.8));
  sc.thing(() => sc.rect(x + w - 2, y + 3 + d, 5, h - 4, M.cream, (px, py) => (Math.floor(px) & 1 ? 0.4 : 1.8) - (py - y - d) * 0.006)); sc.thing(() => sc.shine(x, y + d, x + w, y + d + h, (px, py) => { const v = c.get(Math.floor(px - x), Math.floor(py - y - d)); return v < 0 ? null : v; }), -2);
  for (const m of [-1, 1]) for (let k = 3; k >= 0; k--) sc.thing(() => sc.stroke([[CX + m * 50, 512 + k * 7 + d], [CX + m * (34 - k), 507 + k * 8 + d], [CX + m * (19 + k * 2.4), 505 + k * 8.6 + d]], [6.4, 2.6], FEATHER, (q, s) => 1.5 - q * 0.7 - (Math.abs(q) < 0.16 ? 1.2 : 0) + (s > 0.86 ? -1 : 0)), -2); // long feathers around the edges
}

/**
 * One pose, see-through around it.
 * lids 0 awake, 1 sleepy, 2 closed; nod 0 to 12: how far the head has sunk; tilt: the head to one side; gaze -1 to 1;
 * breath 0 to 1; duck 0 to 1: gone behind the desk; book { color, type }: held up in both wings.
 */
export function librarian({ lids = 0, nod = 0, tilt = 0, gaze = 0, breath = 0, duck = 0, book = null } = {}, light = () => 3.6) {
  const sc = new Scene(440, 956, 1, AREA), d = Math.round(duck * 190); body(sc, d, breath, Boolean(book)); sc.shade(CX - 60, CHIN - 14 + d, CX + 60, CHIN + 22 + d + nod, (x, y) => -1.5 * clamp(1 - Math.hypot((x - CX) / 58, (y - CHIN + 6 - d - nod) / 24) ** 2)); head(sc, d + nod - Math.round(breath * 1.4), tilt, lids, gaze); if (book) held(sc, d, book); return sc.develop(light, { bare: true });
}

// How the librarian passes the time, 8 steps a second. One round takes half a minute: awake, a slow blink, a look at the cat,
// then the eyes grow heavy, the head sinks, and they doze until they wake up again.
const BREATH = [...Array(9).fill(0), 0.5, 0.5, 0.5, ...Array(8).fill(1), 0.5, 0.5, 0.5], BLINK = [1, 2, 2, 2, 1];
export function mood(n) {
  const k = wrap(n, 264), pose = { lids: 0, nod: 0, tilt: 0, gaze: 0, breath: BREATH[n % BREATH.length] }; for (const at of [18, 70, 248]) if (k >= at && k < at + BLINK.length) pose.lids = BLINK[k - at];
  if (k >= 36 && k < 62) { const far = Math.min(3, k - 35, 62 - k); pose.gaze = far / 3; pose.tilt = far * 0.04; }
  if (k >= 86 && k < 224) { pose.lids = k < 100 || k >= 216 ? 1 : 2; pose.nod = k < 216 ? Math.min(9, Math.floor((k - 86) / 4)) : Math.max(0, 8 - (k - 215)); } return pose;
}
// A friendly tilt of the head, for when they are tapped and have nothing to hand over. Lasts 24 steps, then null.
export function nodBack(k) { if (k >= 24) return null; const far = Math.min(4, k + 1, 24 - k); return { lids: k >= 12 && k < 17 ? BLINK[k - 12] : 0, nod: 0, tilt: -far * 0.04, gaze: 0, breath: 0 }; }
