// The gift drawer: the desk from close by, its drawer with the key in the lock, and a small wrapped box.
import { noise, hex } from './pixel.js';
import { M, LAMP } from './colors.js';
import { Scene, WALL, TOP, W, clamp, ease, smooth, haze, pick, grainX, grainY } from './scene.js';
import { H, sleepyCat, longBlack, glowFrom } from './places.js';

export const CAT_AT = [26, 578, 1.24];
const EDGE = 590, FACE = [62, 618, 378, 728]; // front edge of the desk, and the closed drawer
export const light = glowFrom([[356, 420, 330, 2.6], [220, 640, 280, 1.3]], 2.7);

export function desk() {
  const sc = new Scene(W, H, 1);
  sc.rect(0, 0, W, 510, M.wall, (x, y) => 0.5 + (smooth(x / 40, y / 34, 451) - 0.5) * 1.1 + (y < 380 && Math.floor(x / 27) & 1 ? 0.18 : 0), WALL);
  sc.thing(() => sc.rect(-2, 380, W + 4, 9, M.wood, (x, y) => (y < 382 ? 2 : y < 386 ? 0.6 : -1) + grainX(x, y, 452) * 0.6)); sc.rect(0, 389, W, 121, M.wood, (x, y) => { const u = (x + 20) % 88, e = Math.min(u, 88 - u); return (e < 6 ? 0.4 : e < 7.4 ? -1.6 : -0.3) + grainY(x, y, 453) * 0.9 - 1 * clamp(1 - (y - 389) / 12); }, WALL);
  rolls(sc);
  // The top of the desk, with everything for wrapping.
  sc.rect(0, 506, W, EDGE - 506, M.wood, (x, y) => { const t = (y - 506) / (EDGE - 506), seam = [0.3, 0.64].some((f) => Math.abs(t - f) < 0.012); return seam ? -0.8 : 1 + t * 0.6 + grainX(x, y * (1.4 - t * 0.4), 454, 40, 1.8) * 1.3 - 1.4 * clamp(1 - t * 9); }, TOP);
  sleepyCat(sc, ...CAT_AT); longBlack(sc, 214, 566, 1.35); spool(sc, 270, 574, M.wine, 13); spool(sc, 302, 566, M.mustard, 11); lamp(sc);
  sc.thing(() => sc.rect(-2, EDGE, W + 4, 14, M.wood, (x, y) => { const j = y - EDGE; return (j < 1.6 ? 3 : j < 5 ? 1.7 : j < 10 ? 0.7 : -1.2) + grainX(x, y, 455) * 0.7; }));
  sc.rect(0, EDGE + 14, W, 142, M.wood, (x, y) => (y > 742 ? (y > 744 ? 0.8 : -1) : 0) + grainX(x, y, 456, 40, 2.2) - 1.9 * clamp(1 - (y - EDGE - 14) / 12), WALL); sc.rect(0, 746, W, H - 746, M.floor, (x, y) => { const k = (y - 700) / 120, at = (x - 220) / k, b = ((at % 46) + 46) % 46; return -1.4 + (b < 0.9 ? -1.4 : 0) + grainY(at, y, 457) * 0.7 + clamp((y - 760) / 200) * 1.2; }, TOP);
  for (const x of [8, 402]) sc.thing(() => sc.rect(x, 604, 30, H - 604, M.wood, (px, y) => { const u = px - x; return (u < 1.6 ? 2 : u < 4 ? 0.6 : u > 27 ? -1.4 : 0.5) + grainY(px, y, 458) * 0.9; }));
  sc.rect(FACE[0] - 2, FACE[1] - 2, FACE[2] - FACE[0] + 4, FACE[3] - FACE[1] + 4, M.walnut, -3, WALL); // the hole the drawer slides out of
  const picture = sc.develop(light); haze(picture, 1, 220, 250, W, 620, hex('#ffc67a'), (x, y) => clamp(1 - Math.hypot((x - 366) / 130, (y - 440) / 150)) ** 1.4, { steps: 6, most: 0.3 }); return picture;
}
function rolls(sc) { // a rack with rolls of wrapping paper
  const PAPER = [[M.wine, M.cream], [M.navy, M.mustard], [M.leaf, M.cream], [M.mustard, M.wine], [M.clay, M.cream]];
  sc.shade(46, 176, 330, 372, () => -0.7, WALL); sc.thing(() => { for (const x of [40, 316]) sc.rect(x, 160, 9, 208, M.wood, (px, y) => 1.6 - (px - x) * 0.3 + grainY(px, y, 459) * 0.6); });
  PAPER.forEach(([a, b], k) => { const y = 180 + k * 37; sc.thing(() => sc.rect(34, y, 298, 24, a, (x, yy) => { const v = (yy - y - 12) / 12, lit = 2 - Math.abs(v + 0.35) * 2.4, u = (x + k * 9) % 22, w = (yy - y) * 1.1; if (x < 39 || x > 327) return [M.cream, lit - 0.4]; const spot = k % 3 === 0 ? Math.hypot(u - 11, (yy - y) % 24 - 12) < 3.4 : k % 3 === 1 ? Math.abs((x + w) % 22 - 11) < 2.4 : u < 3; return spot ? [b, lit + 0.4] : lit; })); });
}
function spool(sc, x, y, color, r) { sc.shade(x - r - 2, y - 4, x + r + 8, y + 5, (px, py) => (Math.hypot((px - x - 3) / (r + 3), (py - y) / 4) < 1 ? -1.5 : 0)); sc.thing(() => { sc.paint(x - r, y - r * 1.9, x + r, y + 3, color, (px, py) => { const u = (px - x) / r, c = Math.sqrt(1 - u * u) * 3.4, j = py - y + r * 1.6; return j < -c || py > y + c - 1 ? null : j < c ? [M.wood, Math.hypot(u, j / 3.4) < 0.3 ? -2 : 2.4] : 1.6 - Math.abs(u + 0.35) * 2 + (Math.floor(py) % 3 ? 0 : -0.7); }); }); sc.thing(() => sc.stroke([[x + r - 2, y - 6], [x + r + 6, y - 1], [x + r + 3, y + 5], [x + r + 12, y + 7]], 1.8, color, (d, t) => 2.4 - d - Math.sin(t * 9) * 0.8)); }
function lamp(sc) { // a small desk lamp at the right edge
  const x = 366, base = 572; sc.thing(() => { sc.ball(x, base, 26, 7.4, M.brass, { v: 1.2, amp: 2.2 }); sc.rect(x - 2.6, 450, 5.2, base - 452, M.brass, (px) => 2.4 - Math.abs(px - x + 1) * 1.1); sc.ball(x, 530, 5.4, 6, M.brass, { v: 1.6, amp: 2.6 }); });
  sc.shine(x - 60, 386, x + 60, 470, (px, y, ix, iy) => { const half = 26 + 30 * clamp((y - 392) / 66) ** 1.2, u = (px - x) / half; if (Math.abs(u) > 1) return null; const c = Math.sqrt(1 - u * u); if (y < 392 - 5 * c || y > 458 + 8 * c) return null; if (y > 456.6 + 8 * c) return hex('#6d3c1c'); return pick(LAMP, 7 - Math.abs(u) ** 1.8 * 4 - Math.abs((y - 392) / 66 - 0.6) * 2.8 + Math.sin(Math.asin(clamp(u, -1, 1)) * 19) * 0.5 - (y > 452 + 8 * c ? 2.4 : 0), ix, iy, 0.5); });
}

// The drawer: `out` is how far it is pulled (0 to 1), `turn` how far the key has turned. See-through around it.
export const DRAWER = [24, 596, 416, 838], KEY = [220, 676];
export function drawer(out = 0, turn = 0) {
  const sc = new Scene(W, H, 1, DRAWER); sc.id = sc.last = 1; const [l0, t0, r0, b0] = FACE, l = l0 - 16 * out, r = r0 + 16 * out, t = t0 + 72 * out, b = b0 + 84 * out;
  if (out > 0) { // inside: velvet, tissue paper and a coil of ribbon
    sc.poly([[l0 + 2, t0], [r0 - 2, t0], [r, t + 2], [l, t + 2]], M.wine, (x, y) => 0.6 + (smooth(x / 9, y / 5, 461) - 0.5) * 1.4 - 1.8 * clamp(1 - (y - t0) / (16 * out + 1)) - 1.4 * clamp(1 - (Math.min(x - l, r - x) - 8) / 14), TOP);
    for (const m of [0, 1]) sc.thing(() => sc.poly([[l0, t0 - 1], [l0 + 8, t0 - 1], [l + 14, t + 2], [l, t + 2]].map(([x, y]) => [m ? 440 - x : x, y]), M.wood, () => (m ? 0.8 : 1.8), TOP));
    if (out > 0.6) { for (let k = 0; k < 7; k++) sc.thing(() => sc.poly([[106 + k * 34, t - 6 - noise(k, 1, 462) * 20], [124 + k * 34, t - 16 - noise(k, 2, 462) * 16], [146 + k * 34, t - 3], [98 + k * 34, t + 2]], M.cream, (x, y) => 1.6 + noise(k, 3, 462) - (y - t + 16) * 0.05, TOP), -1); }
  }
  sc.thing(() => sc.rect(l, t, r - l, b - t, M.wood, (x, y) => { const L = x - l, R = r - x, T = y - t, B = b - y, e = Math.min(L, R, T, B), first = e === T || e === L; return e < 1.6 ? (first ? 3 : -1) : e < 7 ? 1.2 : e < 8.8 ? (first ? -1.2 : 2) : 0.8 + grainX(x, y - t, 463, 46, 2.4) * 1.3; }, WALL));
  const cy = (t + b) / 2 - 2; for (const m of [-1, 1]) { const x = 220 + m * 98 * (1 + out * 0.08); sc.shade(x - 26, cy - 2, x + 30, cy + 22, (px, y) => (Math.abs(Math.hypot((px - x - 3) / 22, (y - cy) / 15) - 1) < 0.18 && y > cy + 2 ? -1.6 : 0)); sc.thing(() => sc.stroke([[x - 20, cy - 3], [x - 17, cy + 7], [x - 8, cy + 12], [x + 8, cy + 12], [x + 17, cy + 7], [x + 20, cy - 3]], 2.2, M.brass, (d, k) => 2.4 - d * 1.4 - Math.abs(k - 0.4) * 1.4)); for (const i of [-20, 20]) { sc.thing(() => sc.ball(x + i, cy - 4, 5, 5, M.brass, { v: 1.5, amp: 2.6 })); sc.dot(x + i - 1.6, cy - 6, M.brass, 6); } }
  // The lock plate and the key.
  sc.shade(204, cy - 18, 242, cy + 24, (x, y) => (Math.hypot((x - 223) / 15, (y - cy - 2) / 20) < 1 ? -1.2 : 0)); sc.thing(() => sc.paint(204, cy - 21, 236, cy + 21, M.brass, (x, y) => { const d = Math.hypot((x - 220) / 14, (y - cy) / 19); return d > 1 ? null : d > 0.86 ? 2.4 : 0.9 - (y - cy) * 0.05; }));
  sc.rect(217.6, cy - 9, 5, 14, M.iron, -2.6); const a = (turn * Math.PI) / 2, at = (u, v) => [220 + u * Math.cos(a) - v * Math.sin(a), cy - 2 + u * Math.sin(a) + v * Math.cos(a)];
  sc.shade(200, cy - 18, 250, cy + 40, (x, y) => { const [kx, ky] = at(0, 17); return Math.abs(Math.hypot(x - kx - 4, y - ky - 4) - 8) < 2.4 ? -1.4 : 0; });
  sc.thing(() => { sc.stroke([at(0, 0), at(0, 11)], 2.4, M.brass, (d) => 3 - d); const [kx, ky] = at(0, 18); sc.paint(kx - 10, ky - 10, kx + 10, ky + 10, M.brass, (x, y) => { const d = Math.hypot(x - kx, y - ky); return d < 9 && d > 4.4 ? 3 - (y - ky) * 0.13 - (x - kx) * 0.06 : null; }); }); return sc.develop((x, y) => light(x, y) + 0.3, { bare: true });
}
export const ringOfKey = (out, turn) => { const cy = (FACE[1] + 72 * out + FACE[3] + 84 * out) / 2 - 2, a = (turn * Math.PI) / 2; return [220 - 18 * Math.sin(a), cy - 2 + 18 * Math.cos(a) + 7]; };

// A tassel on a short ribbon, hanging from (x, y). `sway` is -1 to 1.
export function tassel(sway = 0) {
  const sc = new Scene(44, 52, 1); sc.id = sc.last = 1; const end = (k) => [22 + sway * k * 0.36, k];
  sc.thing(() => { sc.stroke([[22, 1], [21 + sway * 2, 10], end(20)], 1.7, M.wine, (d) => 2.8 - d); }); const [x, y] = end(20);
  sc.thing(() => { sc.ball(x, y + 2, 4.6, 4.2, M.wine, { v: 2.2, amp: 2.4 }); sc.paint(x - 12, y + 5, x + 12, y + 26, M.wine, (px, py) => { const t = (py - y - 5) / 20, c = x + sway * t * 6, half = 3.6 + t * 3.4; return Math.abs(px - c) > half || py > y + 23 + (Math.floor(px) & 1) * 2 ? null : 2.4 + (Math.floor(px) & 1 ? 0.7 : -0.6) - t * 0.7; }); }); sc.rect(x - 4, y + 5, 8, 1.6, M.mustard, 3); return sc.develop(() => 3.8, { bare: true });
}

// The small box. `lid` 0 is closed, 1 is off to the side.
export const BOX = [150, 132];
export function giftBox(lid = 0) {
  const [w, h] = BOX, sc = new Scene(w, h, 1); sc.id = sc.last = 1; const cx = 75, top = 62, half = 45, dots = (x, y, v) => { const u = ((x + 400) % 13) - 6.5, q = ((y + (Math.floor((x + 400) / 13) & 1) * 6) % 12) - 6; return Math.hypot(u, q) < 1.9 ? [M.cream, v + 1.4] : v; };
  if (lid > 0) sc.thing(() => sc.poly([[cx - half, top + 1], [cx - half + 9, top - 11], [cx + half - 9, top - 11], [cx + half, top + 1]], M.navy, (x, y) => -1.6 - (top - y) * 0.04)); // looking inside
  sc.thing(() => sc.rect(cx - half, top, half * 2, 64, M.navy, (x, y) => { const e = Math.min(x - cx + half, cx + half - x); return Math.abs(x - cx) < 7 ? [M.mustard, 2.2 - Math.abs(x - cx + 2) * 0.16] : dots(x, y, 1.9 - (x - cx) * 0.012 - (e < 1.6 ? 0.8 : 0) - 0.9 * clamp(1 - (y - top - (lid ? 0 : 12)) / 9)); }));
  const a = -lid * 0.42, ox = lid * 34, oy = -lid * 6, put = (x, y) => [cx + ox + (x - cx) * Math.cos(a) * (1 - lid * 0.2) - (y - top) * Math.sin(a), top + oy + (x - cx) * Math.sin(a) + (y - top) * Math.cos(a)]; if (lid > 0.99) return sc.develop(() => 3.6, { bare: true });
  sc.thing(() => sc.poly([put(cx - half - 5, top - 13), put(cx + half + 5, top - 13), put(cx + half + 5, top + 9), put(cx - half - 5, top + 9)], M.navy, (x, y) => { const u = x - cx - ox; return Math.abs(u - (y - top) * a) < 7.4 ? [M.mustard, 2.8] : dots(x, y, 2.6 - u * 0.012 + (y < top - 10 ? 0.8 : y > top + 6 ? -1.2 : 0)); }));
  for (const m of [-1, 1]) sc.thing(() => { const p = [[0, -14], [m * 14, -36], [m * 31, -33], [m * 30, -18], [0, -13]].map(([x, y]) => put(cx + x, top + y)); sc.poly(p, M.mustard, (x, y) => 2.4 - m * (x - cx - ox) * 0.03 + Math.sin((x + y) / 3) * 0.6); }); sc.thing(() => { const [x, y] = put(cx, top - 17); sc.ball(x, y, 6.4, 5.8, M.mustard, { v: 2.4, amp: 2.4 }); }); return sc.develop(() => 3.6, { bare: true });
}
