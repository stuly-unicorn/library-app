// The card catalogue: a cabinet of small drawers, and one of them pulled out with its cards.
import { noise } from './pixel.js';
import { M } from './colors.js';
import { Scene, WALL, TOP, W, clamp, ease, smooth, grainX, grainY } from './scene.js';
import { ornament } from './extras.js';
import { H, sleepyCat, glowFrom } from './places.js';

export const CAT_AT = [236, 184, 1.16], INSIDE = [44, 212, 396]; // left, top and right of the space for the drawers
export const light = glowFrom([[220, 60, 420, 1.7], [220, 330, 330, 1.2]], 2.7);
const alone = (w, h) => { const sc = new Scene(w, h, 1); sc.id = sc.last = 1; return sc; };

export function catalogue() {
  const sc = new Scene(W, H, 1), top = 186;
  sc.rect(0, 0, W, 300, M.wall, (x, y) => 0.4 + (smooth(x / 40, y / 34, 431) - 0.5) * 1.1, WALL); sc.shade(10, 110, 440, top, (x, y) => (Math.hypot((x - 296) / 86, (y - 176) / 40) < 1 ? -0.8 : 0), WALL);
  sc.thing(() => sc.rect(26, 200, 388, H, M.wood, (x, y) => { const e = Math.min(x - 26, 414 - x); return (e < 1.4 ? 1.8 : e < 4 ? 0.8 : e < 5.4 ? -1 : e < 14 ? 0.5 : e < 16 ? -1.4 : -9) + grainY(x, y, 432) * 0.8; }, WALL));
  sc.rect(INSIDE[0] - 2, INSIDE[1] - 5, INSIDE[2] - INSIDE[0] + 4, H, M.walnut, (x, y) => -2.4 + grainY(x, y, 433) * 0.4 - 1.2 * clamp(1 - (y - 207) / 10), WALL);
  sc.thing(() => sc.rect(12, top, 416, 22, M.wood, (x, y) => { const j = y - top; return (j < 1.4 ? 3 : j < 5 ? 1.6 : j < 6.4 ? -0.6 : j < 14 ? 0.9 - (j - 6) * 0.1 : j < 15.4 ? 1.7 : j < 20 ? 0 : -1.6) + grainX(x, y, 434) * 0.7; })); sc.shade(26, top + 23, 414, top + 36, (x, y) => -1.3 * (1 - (y - top - 23) / 13));
  sc.stamp((s) => ornament(s, 0, 100, 100), [76, 44, 124, 104], 34, top - 84, 1.5); // a plant, a stack of cards, a brass bell, and the cat
  sc.thing(() => { for (let k = 0; k < 9; k++) sc.rect(118 + noise(k, 1, 435) * 5, top - 4 - k * 2.6, 56, 2.6, k === 4 ? M.wine : M.cream, (x, y) => (Math.floor(y * 10) % 26 < 11 ? 2 : 0.4)); });
  sc.thing(() => { sc.rect(192, top - 5, 34, 5, M.wood, (x, y) => (y < top - 3.6 ? 2.4 : 0.6)); sc.paint(194, top - 22, 224, top - 5, M.brass, (x, y) => { const d = Math.hypot((x - 209) / 14.6, (y - top + 5) / 16); return d > 1 ? null : 2 - (x - 204) * 0.1 - (y - top + 14) * 0.08 + (y > top - 7 ? -1 : 0); }); sc.ball(209, top - 24, 3, 3, M.brass, { v: 2 }); }); sc.rect(201, top - 17, 1.4, 6, M.brass, 5);
  sleepyCat(sc, ...CAT_AT); return sc.develop(light);
}

// The front of one drawer. An unused one has an empty label frame.
export function drawerFace(w, h, n, used = true) {
  const sc = alone(w, h), tone = (noise(n, 3, 436) - 0.5) * 0.6, mid = w / 2, fw = w - 26;
  sc.rect(0, 0, w, h, M.wood, (x, y) => { const l = x, r = w - x, t = y, b = h - y, e = Math.min(l, r, t, b), first = e === t || e === l; return e < 1.2 ? -2.4 : e < 2.6 ? (first ? 2.2 : -0.6) : e < 5 ? 0.9 : e < 6.2 ? (first ? -1 : 1.7) : 0.6 + tone + grainX(x + n * 31, y, 437 + (n % 5), 34, 2) * 1.2; }, WALL);
  sc.shade(12, 10, w - 10, 50, (x, y) => (x > 15 && y > 13 ? -1 : 0)); brassFrame(sc, 13, 9, fw, 36, used, n); knob(sc, mid, h - 17, 6.4); return sc.develop(() => 3.5);
}
function brassFrame(sc, x0, y0, w, h, card, n) {
  sc.thing(() => sc.rect(x0, y0, w, h, M.brass, (x, y) => { const e = Math.min(x - x0, x0 + w - x, y - y0, y0 + h - y); return e < 1 ? 2.4 : e < 3 ? 0.9 : e < 4 ? -0.8 : card ? [M.cream, 2.8 + (smooth(x / 14, y / 9, 440 + n) - 0.5) * 0.7 - (y < y0 + 6 ? 1.2 : 0)] : [M.walnut, -1.4]; }));
  for (const x of [x0 + 4.4, x0 + w - 4.4]) sc.dot(x, y0 + 1.6, M.brass, 5);
}
function knob(sc, x, y, r) { sc.shade(x - r - 2, y - 2, x + r + 5, y + r + 5, (px, py) => (Math.hypot(px - x - 2, py - y - 3) < r + 1 ? -1.4 : 0)); sc.thing(() => sc.ball(x, y, r, r * 0.94, M.brass, { v: 1.4, amp: 2.8 })); sc.dot(x - r * 0.4, y - r * 0.45, M.brass, 6); sc.dot(x - r * 0.4 + 1, y - r * 0.45, M.brass, 6); }

// One drawer pulled out towards us, see-through around it. `flicked` is how many of its cards have fallen forward.
export const CARDS_IN = 14, OPEN = [36, 556, 404, 800];
export function openDrawer(flicked = 0) {
  const sc = new Scene(W, H, 1, OPEN); sc.id = sc.last = 1; const back = 584, front = 664, TABS = [M.mustard, M.wine, M.navy, M.leaf, M.clay];
  sc.poly([[74, back - 4], [366, back - 4], [392, front], [48, front]], M.walnut, (x, y) => -1.6 + (y - back) / 60, TOP);
  for (let k = 0; k < CARDS_IN; k++) { // from the back to the front
    const t = k / (CARDS_IN - 1), foot = back + 8 + (front - back - 4) * t, half = 138 + 24 * t, down = clamp(flicked - (CARDS_IN - 1 - k)), tall = (34 + 8 * t) * (1 - down * 0.86), y0 = foot - tall, tab = 220 + ((k * 5) % 7 - 3) * (half / 4.2);
    sc.thing(() => { if (down < 0.5) sc.paint(tab - 21, y0 - 8, tab + 21, y0 + 1, TABS[k % 5], (x, y) => (Math.abs(x - tab) > 20 - Math.max(0, y0 - 5 - y) ? null : 1.6 + (y < y0 - 6 ? 1 : 0))); sc.paint(220 - half, y0, 220 + half, foot, M.cream, (x, y) => (y < y0 + 1.4 ? 3.2 : 1.3 + (noise(k, 1, 441) - 0.5) * 0.7 - (y - y0) * 0.03 - down * 1.2)); }, -1.7);
  }
  for (const m of [0, 1]) sc.thing(() => sc.poly([[74, back - 6], [82, back - 6], [60, front + 2], [46, front + 2]].map(([x, y]) => [m ? 440 - x : x, y]), M.wood, (x, y) => 1.4 + grainY(x, y, 442) * 0.6 - (m ? 0.6 : 0), TOP)); // sides
  sc.thing(() => sc.rect(42, front, 356, 124, M.wood, (x, y) => { const l = x - 42, r = 398 - x, t = y - front, b = front + 124 - y, e = Math.min(l, r, t, b), first = e === t || e === l; return e < 1.4 ? (first ? 3 : -1.2) : e < 6 ? 1.3 : e < 7.6 ? (first ? -1 : 2) : 0.9 + grainX(x, y, 443, 44, 2.4) * 1.3; }, WALL));
  sc.shade(118, front + 14, 330, front + 66, (x, y) => (x > 126 && y > front + 19 ? -1.1 : 0)); brassFrame(sc, 120, front + 14, 200, 46, true, 9); knob(sc, 220, front + 90, 12);
  sc.line(150, front + 37, 290, front + 37, M.cream, (t) => (Math.sin(t * 60) > -0.6 ? -0.6 : 1.6)); return sc.develop((x, y) => 3.3 + 0.9 * clamp(1 - Math.hypot((x - 220) / 240, (y - 640) / 170)), { bare: true });
}
