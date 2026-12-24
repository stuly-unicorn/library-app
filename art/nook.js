// The reading nook: a deep sofa under the shelves, a knitted blanket, a small stove, and the cat asleep in its warmth.
import { noise, hex, mix } from './pixel.js';
import { M } from './colors.js';
import { Scene, WALL, TOP, W, clamp, ease, smooth, grid, grainX, grainY, haze } from './scene.js';
import { plan, drawBook } from './books.js';
import { H, sleepyCat, longBlack, glowFrom } from './places.js';

export const CAT_AT = [44, 726, 1.45], NOTES = [[60, 268], [168, 268], [276, 268]];
export const FIRE = [304, 618, 392, 688], light = glowFrom([[348, 650, 330, 3], [220, 90, 300, 1.4], [220, 380, 300, 0.8]], 2.5);
const TYPES = ['cute', 'said', 'other', 'funny'];

export function nook() {
  const sc = new Scene(W, H, 1), floor = 590;
  sc.rect(0, 0, W, 300, M.walnut, (x, y) => (x % 74 < 1 ? -1.8 : -0.8) + grainY(x, y, 471) * 0.9, WALL);
  for (const y of [94, 186]) { let x = 6, k = y; while (x < 432) { const b = plan({ id: 7000 + k, type: TYPES[Math.floor(noise(k, 1, 472) * 4)], size: noise(k, 2, 472) * 0.8 }); if (noise(k, 3, 472) > 0.1) { sc.shade(x - 3, y - b.h - 3, x + b.w, y, () => -0.8, WALL); drawBook(sc, b, x, y); } x += b.w; k++; } sc.shade(0, y + 9, W, y + 24, (px, py) => -1.6 * (1 - (py - y - 9) / 15), WALL); sc.thing(() => sc.rect(-2, y, W + 4, 9, M.wood, (px, py) => { const j = py - y; return (j < 1.4 ? 2.6 : j < 4 ? 1.1 : j < 7 ? 0.3 : -1.3) + grainX(px, py, 473) * 0.6; })); }
  for (const s of [0, 1]) { // a string of small lights along the upper shelf
    const at = (x) => 103 + Math.sin(((x + s * 0) % 110) / 110 * Math.PI) * 15; if (s) break; sc.path(Array.from({ length: 56 }, (_, i) => [i * 8, at(i * 8)]), M.iron, 0.6); for (let i = 0; i < 17; i++) { const x = 14 + i * 26, y = at(x) + 3; sc.shine(x - 2.5, y - 2, x + 2.5, y + 4, (px, py) => { const d = Math.hypot((px - x) / 2.4, (py - y - 1) / 2.9); return d > 1 ? null : hex(d < 0.5 ? '#fffbe0' : '#ffc869'); }); }
  }
  sc.rect(0, 300, W, floor - 300, M.wall, (x, y) => (smooth(x / 40, y / 34, 474) - 0.5) * 1.1, WALL);
  sc.rect(0, floor, W, H - floor, M.floor, (x, y) => { const k = (y - 420) / 200, at = (x - 220) / k, b = ((at % 50) + 50) % 50, row = Math.floor(at / 50); return -0.6 + (noise(row, 1, 475) - 0.5) * 0.9 + (b < 0.9 ? -1.8 : 0) + grainY(at + row * 13, y, 476, 44, 1.8); }, TOP); rug(sc);
  sofa(sc, floor); basket(sc); stove(sc);
  sc.shade(30, 706, 226, 752, (x, y) => (Math.hypot((x - 128) / 94, (y - 734) / 17) < 1 ? -1.4 : 0)); // the cat's own cushion
  sc.thing(() => sc.paint(38, 700, 214, 750, M.wine, (x, y, ix, iy) => { const d = Math.hypot((x - 126) / 87, (y - 725) / 23), e = Math.hypot((x - 126) / 87, (y - 718) / 19); return d > 1 ? null : e < 1 ? 1.9 - e * 0.5 + (iy % 3 === 0 && (ix + iy) % 4 === 0 ? 0.5 : 0) : 0.8 - (y - 728) * 0.05 + (Math.abs(d - 0.95) < 0.03 ? 1.6 : 0); }, TOP)); sleepyCat(sc, ...CAT_AT);
  const c = sc.develop(light); haze(c, 1, 170, 470, W, 880, hex('#ff9d4d'), (x, y) => clamp(1 - Math.hypot((x - 348) / 160, (y - 662) / 170)) ** 1.5, { steps: 6, most: 0.26 }); return c;
}

function rug(sc) {
  sc.paint(14, 640, 426, 840, M.navy, (x, y, ix, iy) => { const d = Math.hypot((x - 220) / 204, (y - 738) / 92); if (d > 1) return null; const weave = (iy & 1 ? 0.2 : -0.2) + (smooth(x / 9, y / 5, 477) - 0.5) * 0.7, a = Math.atan2((y - 738) / 92, (x - 220) / 204); return d > 0.97 ? [M.cream, 0.4] : d > 0.9 ? 0.3 + weave : d > 0.88 ? [M.mustard, 0.8] : d > 0.76 ? (Math.abs(((a * 11.5) % 1 + 1) % 1 - 0.5) + Math.abs(d - 0.82) * 5 < 0.42 ? [M.mustard, 0.9 + weave] : [M.wine, 0.8 + weave]) : d > 0.74 ? [M.cream, 0.3] : 0.6 + weave; }, TOP);
}
function sofa(sc, floor) {
  sc.shade(0, floor - 12, W, floor + 26, (x, y) => -1.9 * (1 - clamp((y - floor) / 26))); const cloth = (x, y) => (noise(Math.floor(x), Math.floor(y), 478) - 0.5) * 0.35 + (smooth(x / 26, y / 20, 479) - 0.5) * 0.7;
  for (const x of [34, 394]) sc.thing(() => sc.rect(x, 574, 12, 20, M.wood, (px) => 1.4 - Math.abs(px - x - 4) * 0.3));
  sc.thing(() => sc.paint(22, 196, 418, 470, M.leaf, (x, y) => { // the back, with deep buttons
    const lift = 16 * Math.abs((x - 220) / 198) ** 3; if (y < 200 + lift) return null; const u = ((x - 220 + 700) % 66) - 33, row = Math.round((y - 262) / 56), by = 262 + row * 56, off = row & 1 ? 33 : 0, bx = ((x - 220 + off + 726) % 66) - 33, d = Math.hypot(bx, y - by); if (d < 3) return 2; const pull = Math.min(Math.abs(Math.abs(bx) * 0.85 - Math.abs(y - by)), 99) / 6;
    return 1.2 + cloth(x, y) - (d < 9 ? 1.6 * (1 - d / 9) : 0) - (pull < 0.35 && d < 40 ? 0.9 : 0) + (pull < 0.8 && pull > 0.4 ? 0.4 : 0) + (y < 206 + lift ? 1.6 : y < 212 + lift ? 0.6 : 0) - 1.4 * clamp((y - 420) / 30) + u * 0;
  }));
  sc.thing(() => sc.poly([[60, 446], [380, 446], [396, 498], [44, 498]], M.leaf, (x, y) => 2 + cloth(x, y) + (y - 470) * 0.012 - (Math.abs(x - 220) < 1.4 ? 2 : Math.abs(x - 220) < 5 ? 0.5 : 0), TOP)); // seat
  sc.thing(() => sc.rect(44, 498, 352, 44, M.leaf, (x, y) => { const j = y - 498, s = Math.abs(x - 220); return (j < 1.6 ? 2.8 : j < 4 ? 1.7 : j > 40 ? -1 : 0.9 - j * 0.015) + cloth(x, y) - (s < 1.4 ? 2.2 : 0); })); sc.thing(() => sc.rect(40, 542, 360, 36, M.leaf, (x, y) => (y < 545 ? -1.4 : y > 575 ? -1.2 : 0.2) + cloth(x, y)));
  for (const m of [0, 1]) sc.thing(() => sc.paint(m ? 372 : 4, 330, m ? 436 : 68, 580, M.leaf, (x, y) => { const u = (x - (m ? 404 : 36)) / 31, d = Math.hypot(u, (y - 362) / 31); if (y < 362 ? d > 1 : Math.abs(u) > 0.88) return null; if (d < 0.98 && y < 393) { const ring = d > 0.86 ? 2.6 : d > 0.8 ? -0.8 : d < 0.16 ? 2.4 : 1.4 - u * 0.4 - (y - 362) * 0.02 + Math.abs(((Math.atan2(y - 362, x - (m ? 404 : 36)) * 14 / 6.283) % 1 + 1) % 1 - 0.5) * 1.2; return ring + cloth(x, y); } return 0.8 - Math.abs(u + 0.3) * 1.1 + cloth(x, y) - (y > 575 ? 1.2 : 0) - 1.1 * clamp(1 - (y - 392) / 16); })); // arms
}
function basket(sc) { // firewood, and a stool with a cold drink
  sc.shade(222, 690, 296, 712, (x, y) => (Math.hypot((x - 258) / 36, (y - 702) / 8) < 1 ? -1.6 : 0));
  sc.thing(() => { for (const x of [234, 274]) sc.rect(x, 664, 6, 38, M.wood, (px) => 1.6 - (px - x) * 0.4); sc.rect(230, 656, 54, 9, M.wood, (x, y) => (y < 657.6 ? 2.2 : 0.7) + grainX(x, y, 480) * 0.6); sc.paint(228, 644, 286, 658, M.wood, (x, y) => { const d = Math.hypot((x - 257) / 28, (y - 650) / 7); return d > 1 ? null : 2.4 + grainX(x, y, 481) * 0.8 - (d > 0.9 ? 0.6 : 0); }, TOP); }); longBlack(sc, 257, 651, 0.95);
}
function stove(sc) {
  const x0 = 288, x1 = 408, y0 = 588, y1 = 722; sc.shade(270, 700, 430, 742, (x, y) => (Math.hypot((x - 348) / 78, (y - 724) / 14) < 1 ? -1.8 : 0));
  sc.thing(() => sc.rect(338, 540, 20, 54, M.iron, (x) => 0.2 - Math.abs(x - 344) * 0.2)); sc.thing(() => { sc.rect(338, 536, 110, 20, M.iron, (x, y) => 0.4 - Math.abs(y - 542) * 0.2 + (Math.abs(x - 400) < 1.6 ? 1.4 : 0)); }); sc.thing(() => sc.rect(332, 582, 32, 7, M.iron, (x, y) => (y < 583.6 ? 1.2 : -0.8)));
  for (const x of [296, 390]) sc.thing(() => sc.poly([[x, y1 - 2], [x + 11, y1 - 2], [x + 8, y1 + 13], [x + 3, y1 + 13]], M.iron, -0.4));
  sc.thing(() => sc.paint(x0, y0, x1, y1, M.iron, (x, y) => { const e = Math.min(x - x0, x1 - x, y - y0, y1 - y), corner = Math.hypot(Math.max(0, 9 - (x - x0), 9 - (x1 - x)), Math.max(0, 9 - (y - y0))); return corner > 9 ? null : (e < 1.6 ? 1 : e < 5 ? -1 : e < 6.6 ? -2.4 : -1.7) + (noise(Math.floor(x), Math.floor(y), 482) - 0.5) * 0.6; })); sc.thing(() => sc.rect(x0 - 7, y0 - 4, x1 - x0 + 14, 8, M.iron, (x, y) => (y < y0 - 2.4 ? 2 : y < y0 + 1 ? -0.4 : -2)));
  const [a, b, c, d] = FIRE; sc.thing(() => sc.paint(a - 6, b - 6, c + 6, d + 6, M.iron, (x, y) => (inFire(x, y, 6) ? (inFire(x, y, 4.4) ? -1.6 : 0.8) : null))); sc.shine(a, b, c, d, (x, y) => (inFire(x, y) ? hex('#1a0a06') : null)); sc.thing(() => { sc.rect(c + 9, 648, 4, 18, M.brass, (x) => 2.6 - (x - c - 9) * 0.4); });
  for (let k = 0; k < 6; k++) sc.rect(a + 8 + k * 13, 702, 8, 3, M.iron, -2.2); sc.rect(x0 + 6, 711, x1 - x0 - 12, 5, M.iron, (x, y) => (y < 712.4 ? 2 : 0.2));
}
export const inFire = (x, y, grow = 0) => { const [a, b, c, d] = FIRE, r = 26; if (x < a - grow || x > c + grow || y < b - grow || y > d + grow) return false; const dx = Math.max(0, a + r - x, x - c + r), dy = Math.max(0, b + r - y); return Math.hypot(dx, dy) <= r + grow; };

// The fire at one moment, as a small see-through picture over FIRE: put(x, y, colour).
const HEAT = ['#7a1f0c', '#b83a12', '#e2641c', '#f7962c', '#ffc552', '#ffeea6', '#fffbe0'].map(hex);
export function fire(t, put) {
  const [a, b, c, d] = FIRE, mid = (a + c) / 2;
  for (let y = b; y < d; y++) for (let x = a; x < c; x++) {
    if (!inFire(x + 0.5, y + 0.5)) continue; const up = (d - 9 - y) / (d - b), side = Math.abs(x - mid) / ((c - a) / 2), log = Math.abs(y - d + 9 - Math.sin(x / 9) * 1.6) < 4 && side < 0.82;
    if (y > d - 13 && (log || Math.abs(y - d + 4 + (x - mid) * 0.07) < 3.4)) { const ember = smooth(x / 5, y / 3 + t * 0.5, 483); put(x, y, ember > 0.62 ? HEAT[3] : ember > 0.5 ? HEAT[1] : noise(x >> 1, y, 484) > 0.5 ? 0x2c1710 : 0x3f2215); continue; }
    if (up < 0) { if (smooth(x / 4, y / 2 - t * 0.4, 485) > 0.5) put(x, y, HEAT[1]); continue; }
    const tongues = smooth(x / 9 + Math.sin(y / 11 + t * 2) * 0.35, y / 24 + t * 2.3, 486) * 0.9 + smooth(x / 4.4, y / 12 + t * 3.4, 487) * 0.42, v = tongues * 1.35 - up * 1.15 - side ** 2.4 * 0.75 + 0.16, s = Math.floor(v * 8 + grid(x, y) * 0.8); if (s > 0) put(x, y, HEAT[Math.min(6, s - 1)]);
  }
}

// The blanket over the back of the sofa. `lift` 0 covers the notes, 1 leaves it folded along the top.
export const BLANKET = [34, 178, 406, 516];
export function blanket(lift = 0) {
  const sc = new Scene(W, H, 1, BLANKET); sc.id = sc.last = 1; const top = 190, low = 490 - 246 * lift, wave = Math.sin(lift * Math.PI), side = (y) => 6 * Math.sin(y / 27) + 9 * wave * Math.sin(y / 38 + lift * 5);
  const hem = (x) => low + Math.sin(x / 34 + lift * 6) * (4 + 14 * wave) + Math.sin(x / 13) * 1.4, real = (y) => (y - top) * (1 + lift * 0.15) + (490 - low) * 0.5;
  const knit = (x, y, fold) => { const row = Math.floor(real(y) / 5), u = (((x + 400) % 8) - 4), stitch = Math.abs(Math.abs(u) * 0.8 + ((real(y) % 5) + 5) % 5 - 4) < 0.8 ? -1 : 0.3, band = ((row % 30) + 30) % 30; const v = 1.7 + stitch + fold; return band < 3 || (band > 5 && band < 8) ? [M.wine, v] : band > 14 && band < 22 && Math.abs(((x + 400) % 24) - 12) / 3 + Math.abs(band - 18) < 3.4 ? [M.mustard, v] : [M.cream, v - 0.7]; };
  sc.thing(() => sc.paint(40, top - 8, 400, 510, M.cream, (x, y) => {
    const l = 52 + side(y), r = 388 + side(y + 40), h = hem(x); if (x < l || x > r || y > h + 11) return null; const crest = top + 14 * Math.abs((x - 220) / 198) ** 3 - 4; if (y < crest) return null;
    if (y > h) return Math.floor((x + 400) / 3) % 2 && y < h + 7 + (Math.floor(x / 3) % 3) * 2 ? [M.cream, 1.6 - (y - h) * 0.1] : null; // fringe
    const fold = Math.sin(x / 21 + y / 90 + lift * 3) * (0.5 + wave * 0.9) + (y < crest + 5 ? 1.2 : 0) + (y > h - 4 ? -0.7 : 0) - (lift > 0.5 ? 1.5 * clamp((y - h + 16) / 16) : 0) - 0.9 * clamp((y - 440) / 30) * (1 - clamp((y - 456) / 20)); return knit(x, y, fold);
  }));
  return sc.develop((x, y) => light(x, y) + 0.4, { bare: true });
}
